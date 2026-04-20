# AlterPerks · Supabase Health-Check Skill

## How to run this skill

Open a new Claude Code session in this repo and say:

> `Run @SKILL-SUPABASE-HEALTHCHECK.md`

Claude must execute every check below, report results, and fix any failures. Do not
stop at the first failure — complete every check, then emit a final report with
PASS / FAIL / FIXED counts.

---

## Project context

- **Supabase project ref**: `uckraonkskrycjrassfg`
- **Project URL**: `https://uckraonkskrycjrassfg.supabase.co`
- **Admin email**: `alterperkslimited@gmail.com`
- **Management API PAT**: read from `.env.local` → `SUPABASE_ACCESS_TOKEN`
- **Migration script**: `scripts/apply-migrations.mjs` (re-usable for corrective DDL)
- **Management API query endpoint**:
  `POST https://api.supabase.com/v1/projects/{ref}/database/query`
  with header `Authorization: Bearer <PAT>` and body `{"query": "<SQL>"}`

Every check below is a SQL query against that endpoint. Do **not** require the
supabase CLI to be installed.

---

## Required state

### Tables (must exist)

| Table                  | Purpose                              |
| ---------------------- | ------------------------------------ |
| `profiles`             | extends `auth.users`, holds points   |
| `stations`             | TfL station catalogue                |
| `journeys`             | user-committed commute records       |
| `partners`             | reward partners (Costa, Pret, etc.)  |
| `rewards`              | catalogue of redeemable perks        |
| `redemptions`          | user redemption records              |
| `points_transactions`  | append-only ledger of point changes  |
| `badges`               | badge catalogue                      |
| `user_badges`          | join table (user ⇄ badge)            |
| `challenges`           | daily/weekly/monthly challenges      |
| `user_challenges`      | join table (user ⇄ challenge)        |
| `push_tokens`          | Expo push tokens per device          |
| `notifications`        | in-app notification feed             |

Check with:
```sql
SELECT table_name FROM information_schema.tables
 WHERE table_schema = 'public'
   AND table_type = 'BASE TABLE'
 ORDER BY table_name;
```

### RLS must be enabled on

`profiles`, `journeys`, `redemptions`, `points_transactions`, `user_badges`,
`user_challenges`, `push_tokens`, `notifications`, `stations`, `partners`,
`rewards`, `badges`, `challenges`.

Check with:
```sql
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE n.nspname = 'public'
   AND c.relkind = 'r'
 ORDER BY c.relname;
```
All rows must have `rls_enabled = true`.

### Required policies

User-scoped tables must have `auth.uid() = user_id` (or `= id` for `profiles`)
policies for SELECT, INSERT (where writable), UPDATE.

Public-read tables (`stations`, `partners`, `rewards`, `badges`, `challenges`)
must have a `public_*` SELECT policy using either `true` or `is_active = true`.

Inspect with:
```sql
SELECT schemaname, tablename, policyname, cmd, qual, with_check
  FROM pg_policies
 WHERE schemaname = 'public'
 ORDER BY tablename, policyname;
```

Minimum policy set (by table):

- `profiles` → `own_profile_select` (SELECT), `own_profile_update` (UPDATE)
- `journeys` → `own_journeys_select`, `own_journeys_insert`, `own_journeys_update`
- `redemptions` → `own_redemptions_select`, `own_redemptions_insert`, `own_redemptions_update`
- `points_transactions` → `own_points_tx_select`
- `user_badges` → `own_user_badges_select`
- `user_challenges` → `own_user_challenges_select`, `own_user_challenges_insert`, `own_user_challenges_update`
- `push_tokens` → `own_push_tokens_all`
- `notifications` → `own_notifications_select`, `own_notifications_update`
- `stations` / `partners` / `rewards` / `badges` / `challenges` → `public_<table>`

### Functions (must exist)

```sql
SELECT p.proname, pg_get_function_arguments(p.oid) AS args
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
 WHERE n.nspname = 'public'
   AND p.proname IN ('handle_new_user', 'update_user_streak', 'set_updated_at')
 ORDER BY p.proname;
```
Must return 3 rows. `update_user_streak` arg list must be `p_user_id uuid`.

### Triggers (must exist)

```sql
SELECT event_object_table, trigger_name, action_timing, event_manipulation
  FROM information_schema.triggers
 WHERE trigger_schema IN ('public', 'auth')
 ORDER BY event_object_table, trigger_name;
```
Must include:
- `auth.users` · `on_auth_user_created` (AFTER INSERT)
- `public.profiles` · `trg_profiles_updated_at` (BEFORE UPDATE)
- `public.journeys` · `trg_journeys_updated_at` (BEFORE UPDATE)

### Indexes (must exist for hot paths)

```sql
SELECT tablename, indexname FROM pg_indexes
 WHERE schemaname = 'public'
   AND indexname LIKE 'idx_%'
 ORDER BY tablename, indexname;
```
Must include:
- `idx_journeys_user_arrival`
- `idx_journeys_user_status`
- `idx_points_tx_user_created`
- `idx_redemptions_user_status`
- `idx_rewards_partner_active`
- `idx_notifications_user_unread`

### Seed data (minimum counts)

```sql
SELECT
  (SELECT COUNT(*) FROM partners)    AS partners,
  (SELECT COUNT(*) FROM rewards)     AS rewards,
  (SELECT COUNT(*) FROM badges)      AS badges,
  (SELECT COUNT(*) FROM challenges)  AS challenges,
  (SELECT COUNT(*) FROM stations)    AS stations;
```
Required minimums: partners ≥ 6, rewards ≥ 10, badges ≥ 10, challenges ≥ 3,
stations ≥ 260.

### Auth config (Google provider)

```bash
curl -sS \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  "https://api.supabase.com/v1/projects/$SUPABASE_PROJECT_REF/config/auth"
```
Must satisfy:
- `external_google_enabled` = `true`
- `external_google_skip_nonce_check` = `true`
- `external_google_client_id` contains all 4 client IDs (comma-separated)
- `external_email_enabled` = `true`

### Email templates

For each of `confirmation`, `invite`, `magic_link`, `recovery`,
`email_change_new`, `reauthentication`, verify that the subject and body
contain the AlterPerks wordmark (`AlterPerks`) and the primary green hex
(`#00A54F`). If any template still contains the default Supabase copy
(`Confirm your signup` with no branding), fix it using
`SKILL-EMAIL-TEMPLATES.md` (if present) or flag it as FAIL.

---

## Orphan / drift detection

Run these queries and fail if any return > 0 rows.

```sql
-- Profiles without a matching auth.users row (drift)
SELECT count(*) FROM profiles p
 LEFT JOIN auth.users u ON u.id = p.id
 WHERE u.id IS NULL;

-- Journeys with non-existent stations
SELECT count(*) FROM journeys j
 LEFT JOIN stations s1 ON s1.id = j.origin_station_id
 LEFT JOIN stations s2 ON s2.id = j.destination_station_id
 WHERE s1.id IS NULL OR s2.id IS NULL;

-- Points transactions where balance_after doesn't match reconstructed balance
WITH recon AS (
  SELECT user_id,
         SUM(amount) OVER (PARTITION BY user_id ORDER BY created_at) AS cum_amount,
         balance_after,
         id
  FROM points_transactions
)
SELECT count(*) FROM recon WHERE cum_amount <> balance_after;

-- Duplicate redemption codes
SELECT redemption_code, count(*) FROM redemptions
 GROUP BY redemption_code HAVING count(*) > 1;
```

---

## Auto-fix playbook

When a check FAILS, attempt the listed fix. Never drop user data.

| Failure                                    | Fix                                                                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------------- |
| Missing table                              | Re-run `supabase/migrations/0001_initial_schema.sql` via `scripts/apply-migrations.mjs` |
| RLS disabled on expected table             | `ALTER TABLE <t> ENABLE ROW LEVEL SECURITY;`                                            |
| Missing policy                             | Re-apply the relevant CREATE POLICY block from `0001_initial_schema.sql`                |
| Missing function                           | Re-apply function block from `0001_initial_schema.sql`                                  |
| Missing index                              | Re-apply CREATE INDEX block                                                             |
| Seed count low                             | Re-run `supabase/migrations/0002_seed_data.sql`                                         |
| Orphan rows detected                       | Flag only — do NOT auto-delete. Report to user.                                         |
| `external_google_client_id` missing an ID  | PATCH `/v1/projects/{ref}/config/auth` with the union of required + existing IDs        |
| Email template unbranded                   | Invoke `SKILL-EMAIL-TEMPLATES.md` (if present) or manually set via `config/auth` PATCH  |

---

## Final report format

After all checks, emit a Markdown table:

```
| Check                        | Status     | Fix applied? |
|------------------------------|------------|--------------|
| Tables present               | PASS       | —            |
| RLS enabled                  | PASS       | —            |
| Required policies            | FAIL→FIXED | yes          |
| ...                          |            |              |

Summary: 23 checks · 22 PASS · 1 FIXED · 0 remaining failures
```

If any check ends in `FAIL` (not `FIXED`), list the remediation steps the user
must take manually.
