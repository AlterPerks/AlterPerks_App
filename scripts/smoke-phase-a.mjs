#!/usr/bin/env node
// Acceptance smoke tests for Phase A foundation.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
try {
  const raw = readFileSync(join(__dirname, '..', '.env.local'), 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch {}

const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;
const endpoint = `https://api.supabase.com/v1/projects/${ref}/database/query`;

async function q(sql) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}\n${text}`);
  return JSON.parse(text);
}

function check(label, cond, details = '') {
  const tag = cond ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${label}${details ? ' — ' + details : ''}`);
  return cond;
}

const results = [];

// 1. Admin email has 'admin' role
const admin = await q(`
  SELECT has_role(u.id, 'admin'::app_role) AS is_admin
    FROM auth.users u WHERE u.email = 'alterperkslimited@gmail.com' LIMIT 1;
`);
results.push(check('admin email has admin role', admin[0]?.is_admin === true));

// 2. New signups default tier = bronze
const tierDefault = await q(`
  SELECT column_default FROM information_schema.columns
   WHERE table_name='profiles' AND column_name='tier';
`);
results.push(check("profiles.tier default is 'bronze'", /bronze/.test(tierDefault[0]?.column_default ?? '')));

// 3. Tier thresholds populated
const thresholds = await q(`SELECT tier, min_points FROM tier_thresholds ORDER BY min_points;`);
results.push(check('tier_thresholds has 5 rows', thresholds.length === 5,
  thresholds.map((t) => `${t.tier}@${t.min_points}`).join(', ')));

// 4. Leaderboard view exists and is queryable
const lb = await q(`SELECT COUNT(*)::int AS n FROM leaderboard_profiles;`);
results.push(check('leaderboard_profiles is queryable', typeof lb[0]?.n === 'number',
  `${lb[0]?.n} rows`));

// 5. complete_onboarding function exists
const fns = await q(`
  SELECT proname FROM pg_proc
   WHERE proname IN ('complete_onboarding','evaluate_user_badges','recompute_tier','has_role');
`);
const names = new Set(fns.map((r) => r.proname));
results.push(check('has_role() exists', names.has('has_role')));
results.push(check('complete_onboarding() exists', names.has('complete_onboarding')));
results.push(check('evaluate_user_badges() exists', names.has('evaluate_user_badges')));
results.push(check('recompute_tier() exists', names.has('recompute_tier')));

// 6. Triggers wired
const triggers = await q(`
  SELECT tgname FROM pg_trigger
   WHERE tgname IN ('trg_points_tx_recompute_tier','trg_journeys_on_complete','trg_audit_role_change');
`);
const tnames = new Set(triggers.map((r) => r.tgname));
results.push(check('tier recompute trigger wired', tnames.has('trg_points_tx_recompute_tier')));
results.push(check('journey completion trigger wired', tnames.has('trg_journeys_on_complete')));
results.push(check('role audit trigger wired', tnames.has('trg_audit_role_change')));

// 7. onboarding_completed_at column exists
const col = await q(`
  SELECT 1 FROM information_schema.columns
   WHERE table_name='profiles' AND column_name='onboarding_completed_at';
`);
results.push(check('profiles.onboarding_completed_at exists', col.length === 1));

console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
