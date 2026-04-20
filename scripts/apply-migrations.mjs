#!/usr/bin/env node
// Applies every .sql file in supabase/migrations/ (sorted) to a Supabase project
// via the Management API's POST /v1/projects/{ref}/database/query endpoint.
//
// Required env (loaded from .env.local automatically):
//   SUPABASE_ACCESS_TOKEN   — Personal Access Token (sbp_...)
//   SUPABASE_PROJECT_REF    — project ref, e.g. uckraonkskrycjrassfg

import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');

// Tiny .env.local loader — avoids pulling in dotenv.
try {
  const raw = readFileSync(join(repoRoot, '.env.local'), 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;

if (!token || !ref) {
  console.error('Missing SUPABASE_ACCESS_TOKEN or SUPABASE_PROJECT_REF');
  process.exit(1);
}

const migrationsDir = join(repoRoot, 'supabase', 'migrations');
const endpoint = `https://api.supabase.com/v1/projects/${ref}/database/query`;

// Track which migrations have been applied so we don't re-run destructive DDL.
async function runSql(sql) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}\n${text}`);
  try { return JSON.parse(text); } catch { return text; }
}

await runSql(`
  CREATE TABLE IF NOT EXISTS _schema_migrations (
    filename TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`);
const applied = await runSql('SELECT filename FROM _schema_migrations;');
const appliedSet = new Set((applied ?? []).map((r) => r.filename));

const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
if (files.length === 0) { console.log('No migrations found.'); process.exit(0); }

// Auto-mark the two baseline migrations as applied if seed counts prove it.
// This prevents re-running 0001 (destructive) + 0002 when picking up an existing DB.
if (!appliedSet.has('0001_initial_schema.sql') || !appliedSet.has('0002_seed_data.sql')) {
  const check = await runSql(`SELECT COUNT(*)::int AS p FROM partners;`).catch(() => null);
  const partnersCount = Array.isArray(check) && check[0] ? Number(check[0].p) : 0;
  if (partnersCount >= 6) {
    if (!appliedSet.has('0001_initial_schema.sql')) {
      await runSql(`INSERT INTO _schema_migrations (filename) VALUES ('0001_initial_schema.sql') ON CONFLICT DO NOTHING;`);
      appliedSet.add('0001_initial_schema.sql');
    }
    if (!appliedSet.has('0002_seed_data.sql')) {
      await runSql(`INSERT INTO _schema_migrations (filename) VALUES ('0002_seed_data.sql') ON CONFLICT DO NOTHING;`);
      appliedSet.add('0002_seed_data.sql');
    }
  }
}

for (const file of files) {
  if (appliedSet.has(file)) { console.log(`Skipping ${file} (already applied)`); continue; }
  const sql = readFileSync(join(migrationsDir, file), 'utf8');
  process.stdout.write(`Applying ${file} ... `);
  try {
    await runSql(sql);
    await runSql(`INSERT INTO _schema_migrations (filename) VALUES ('${file}') ON CONFLICT DO NOTHING;`);
    console.log('OK');
  } catch (err) {
    console.log('FAIL');
    console.error(`\n${err.message}\n`);
    process.exit(1);
  }
}

console.log('\nAll pending migrations applied.');
