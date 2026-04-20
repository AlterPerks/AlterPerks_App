#!/usr/bin/env node
// Fetches every tube station from TfL's StopPoint API and upserts them into
// the `stations` table via the Supabase Management API.
//
// Re-runnable: uses ON CONFLICT (tfl_id) DO UPDATE, so changes in TfL (zone
// reassignments, step-free access updates) propagate on re-run.
//
// Env (loaded from .env.local and .env):
//   SUPABASE_ACCESS_TOKEN   — Personal Access Token (sbp_...)
//   SUPABASE_PROJECT_REF    — e.g. uckraonkskrycjrassfg
//   EXPO_PUBLIC_TFL_API_KEY — optional but recommended (higher rate limits)

import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');

for (const file of ['.env.local', '.env']) {
  try {
    const raw = readFileSync(join(repoRoot, file), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch {}
}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;
const tflKey = process.env.EXPO_PUBLIC_TFL_API_KEY;

if (!token || !ref) {
  console.error('Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF');
  process.exit(1);
}

const tflUrl = new URL('https://api.tfl.gov.uk/StopPoint/Mode/tube');
if (tflKey) tflUrl.searchParams.set('app_key', tflKey);

console.log('Fetching TfL stations...');
const res = await fetch(tflUrl);
if (!res.ok) {
  console.error(`TfL error: ${res.status} ${res.statusText}`);
  process.exit(1);
}
const data = await res.json();

const raw = Array.isArray(data?.stopPoints) ? data.stopPoints : [];
console.log(`  TfL returned ${raw.length} stop points`);

// Filter: only actual tube stations (NaptanMetroStation), skip platforms & entrances.
// Keep at most one entry per TfL id in case the response has duplicates.
const byId = new Map();
for (const s of raw) {
  if (s.stopType !== 'NaptanMetroStation') continue;
  if (!s.id || !s.commonName) continue;
  if (byId.has(s.id)) continue;
  byId.set(s.id, s);
}

const stations = [...byId.values()];
console.log(`  Filtered to ${stations.length} metro stations`);

function extractZone(stopPoint) {
  const props = stopPoint.additionalProperties ?? [];
  const z = props.find((p) => (p.key ?? p.name ?? '').toLowerCase() === 'zone');
  const n = z ? Number(String(z.value ?? '').split('+')[0].trim()) : NaN;
  return Number.isFinite(n) ? n : null;
}

function extractLines(stopPoint) {
  const lines = stopPoint.lines ?? [];
  const ids = lines.map((l) => l.id).filter(Boolean);
  // Deduplicate.
  return [...new Set(ids)];
}

function extractStepFree(stopPoint) {
  const props = stopPoint.additionalProperties ?? [];
  const k = props.find((p) => (p.key ?? p.name ?? '').toLowerCase() === 'accessibility');
  return k?.value ?? null;
}

const sqlEscape = (s) => s.replace(/'/g, "''");
const toSqlValue = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return `'${sqlEscape(String(v))}'`;
};
const toLinesArray = (ids) =>
  ids.length ? `ARRAY[${ids.map((i) => `'${sqlEscape(i)}'`).join(',')}]::text[]` : 'NULL';

const values = stations
  .map((s) => {
    const lines = extractLines(s);
    const zone = extractZone(s);
    const stepFree = extractStepFree(s);
    return `(
      ${toSqlValue(s.commonName.replace(/\s+Underground Station$/i, ''))},
      ${toSqlValue(s.id)},
      ${toSqlValue(s.lat ?? null)},
      ${toSqlValue(s.lon ?? null)},
      ${toLinesArray(lines)},
      ${toSqlValue(zone)},
      ${toSqlValue(stepFree)}
    )`;
  })
  .join(',\n');

const sql = `
INSERT INTO stations (name, tfl_id, latitude, longitude, lines, zone, step_free_access)
VALUES
${values}
ON CONFLICT (tfl_id) DO UPDATE SET
  name             = EXCLUDED.name,
  latitude         = EXCLUDED.latitude,
  longitude        = EXCLUDED.longitude,
  lines            = EXCLUDED.lines,
  zone             = EXCLUDED.zone,
  step_free_access = EXCLUDED.step_free_access;
`;

console.log(`Upserting ${stations.length} stations via Supabase Management API...`);

const upsert = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ query: sql }),
});

const text = await upsert.text();
if (!upsert.ok) {
  console.error(`\nHTTP ${upsert.status}\n${text}`);
  process.exit(1);
}
console.log('  OK');

const count = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: 'SELECT COUNT(*) AS n FROM stations;' }),
}).then((r) => r.json());

console.log(`\nDone. stations table now holds ${count[0]?.n ?? '?'} rows.`);
