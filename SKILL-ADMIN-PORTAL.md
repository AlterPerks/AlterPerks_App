# AlterPerks · Admin Portal Skill

## How to run this skill

In a new Claude Code session say:

> `Run @SKILL-ADMIN-PORTAL.md`

Claude must build the admin portal end-to-end: SQL migrations, admin-scoped RLS
policies, a web-only admin section inside the existing Expo app, drill-down
navigation, and ensure that `alterperkslimited@gmail.com` (and only that email)
sees it after a successful login.

Do this **before** UI/UX polish and speed optimization — those skills touch the
admin portal too.

---

## Goals

1. Email-gated admin portal accessible at `/admin/*` on **web only** (Expo Router
   web output). Never expose admin routes on native builds.
2. All consumer app data (users, journeys, points, redemptions, partners,
   rewards, badges, challenges, notifications, push tokens, stations) is visible
   and filterable.
3. Every aggregate is **drill-down traceable**:
   - Click a user's total points → full points_transactions ledger
   - Click a transaction → the originating journey or redemption
   - Click a journey → committed/actual times, stations, crowding level, verification log
   - Click a redemption → the reward, the user, the points ledger row
   - Click a station → all journeys involving it (origin or destination)
4. No new backend server. All admin queries go through Supabase via RLS-elevated
   policies gated on `auth.jwt() ->> 'email' = 'alterperkslimited@gmail.com'`.
5. Admin email is configurable via DB (not hardcoded in client), so ownership
   can change without a redeploy.

---

## Architecture (one-line summary)

**Expo Router web output + RLS-gated Supabase queries + `is_admin()` SQL function
referenced in every admin policy.**

```
Consumer app (native + web)       Admin portal (web only)
 └── (tabs), (stack)               └── app/(admin)/*
       │                                    │
       └──────────── Supabase ───────────────┘
              (RLS: user OR admin)
```

---

## Phase 1 · SQL foundation

Create migration `supabase/migrations/0003_admin.sql`:

```sql
-- 1. Admin allow-list table (editable, audit-able)
CREATE TABLE IF NOT EXISTS admin_users (
  email TEXT PRIMARY KEY,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  granted_by TEXT,
  notes TEXT
);

-- Seed the initial admin.
INSERT INTO admin_users (email, granted_by, notes)
VALUES ('alterperkslimited@gmail.com', 'system', 'Initial admin — AlterPerks owner')
ON CONFLICT (email) DO NOTHING;

-- 2. is_admin() — called from RLS USING / WITH CHECK clauses.
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM admin_users
    WHERE email = NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'email', '')
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION is_admin() TO anon, authenticated;

-- 3. Admin-only table for admin_users (RLS guards reads/writes).
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "admin_read_allowlist" ON admin_users;
DROP POLICY IF EXISTS "admin_modify_allowlist" ON admin_users;
CREATE POLICY "admin_read_allowlist"   ON admin_users FOR SELECT USING (is_admin());
CREATE POLICY "admin_modify_allowlist" ON admin_users FOR ALL
  USING (is_admin()) WITH CHECK (is_admin());

-- 4. Extend every existing user-scoped RLS policy so admins see everything.
-- Pattern: USING (auth.uid() = user_id OR is_admin())

DROP POLICY IF EXISTS "own_profile_select"      ON profiles;
DROP POLICY IF EXISTS "own_profile_update"      ON profiles;
CREATE POLICY "own_profile_select" ON profiles
  FOR SELECT USING (auth.uid() = id OR is_admin());
CREATE POLICY "own_profile_update" ON profiles
  FOR UPDATE USING (auth.uid() = id OR is_admin())
             WITH CHECK (auth.uid() = id OR is_admin());

DROP POLICY IF EXISTS "own_journeys_select"     ON journeys;
DROP POLICY IF EXISTS "own_journeys_insert"     ON journeys;
DROP POLICY IF EXISTS "own_journeys_update"     ON journeys;
CREATE POLICY "own_journeys_select" ON journeys
  FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "own_journeys_insert" ON journeys
  FOR INSERT WITH CHECK (auth.uid() = user_id OR is_admin());
CREATE POLICY "own_journeys_update" ON journeys
  FOR UPDATE USING (auth.uid() = user_id OR is_admin())
             WITH CHECK (auth.uid() = user_id OR is_admin());

-- Repeat the pattern for: redemptions, points_transactions, user_badges,
-- user_challenges, push_tokens, notifications. For each read-only public table
-- (partners, rewards, badges, challenges, stations), add a separate admin-write
-- policy so admins can CRUD catalogue rows:

CREATE POLICY "admin_rewards_write"   ON rewards
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admin_partners_write"  ON partners
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admin_badges_write"    ON badges
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admin_challenges_write" ON challenges
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admin_stations_write"  ON stations
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- 5. Aggregation views for the dashboard. These are REFRESH-free — regular views
-- so they always reflect live data. For heavy dashboards later, swap to
-- materialized views + a cron refresh.

CREATE OR REPLACE VIEW admin_daily_metrics AS
SELECT
  date_trunc('day', j.created_at)::date         AS day,
  COUNT(DISTINCT j.user_id)                      AS active_users,
  COUNT(*) FILTER (WHERE j.status = 'committed') AS committed_journeys,
  COUNT(*) FILTER (WHERE j.status = 'completed') AS completed_journeys,
  COALESCE(SUM(j.points_earned), 0)              AS points_earned,
  COALESCE(SUM(j.co2_saved), 0)                  AS co2_saved_kg
FROM journeys j
GROUP BY 1
ORDER BY 1 DESC;

CREATE OR REPLACE VIEW admin_user_summary AS
SELECT
  p.id,
  p.name,
  p.email,
  p.total_points,
  p.current_streak,
  p.longest_streak,
  p.total_co2_saved,
  p.created_at,
  COUNT(DISTINCT j.id)                                                    AS total_journeys,
  COUNT(DISTINCT j.id) FILTER (WHERE j.status = 'completed')              AS completed_journeys,
  COUNT(DISTINCT r.id)                                                    AS total_redemptions,
  COUNT(DISTINCT ub.badge_id)                                             AS badges_earned,
  MAX(j.actual_arrival_time)                                              AS last_journey_at
FROM profiles p
LEFT JOIN journeys j     ON j.user_id   = p.id
LEFT JOIN redemptions r  ON r.user_id   = p.id
LEFT JOIN user_badges ub ON ub.user_id  = p.id
GROUP BY p.id;

-- Views inherit RLS from their base tables, so admins see all rows, users see only their own.
```

Apply with `node scripts/apply-migrations.mjs` (already handles `.sql` files in
sort order).

---

## Phase 2 · Expo Router admin section

### Directory structure

```
app/
  (admin)/
    _layout.tsx             # web-only guard + sidebar shell
    index.tsx               # dashboard (metrics cards + charts)
    users/
      index.tsx             # searchable user list (admin_user_summary)
      [id].tsx              # user detail with 4 drill-down tabs
    journeys/
      index.tsx             # filterable journey log
      [id].tsx              # journey detail
    redemptions/
      index.tsx             # redemption log
      [id].tsx
    rewards/
      index.tsx             # CRUD reward catalogue
      [id].tsx              # edit form
      new.tsx
    partners/
      index.tsx
      [id].tsx
      new.tsx
    challenges/
      index.tsx
      [id].tsx
    badges/
      index.tsx
    stations/
      index.tsx             # read-only unless admin edits
    notifications/
      index.tsx             # broadcast composer
    audit/
      index.tsx             # admin_users allow-list CRUD
```

### `app/(admin)/_layout.tsx` — guard + shell

```tsx
import { Platform } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { useIsAdmin } from '@/hooks/useIsAdmin';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { View, ActivityIndicator, Text } from 'react-native';

export default function AdminLayout() {
  // Block on native — admin is web-only.
  if (Platform.OS !== 'web') {
    return <Redirect href="/(tabs)" />;
  }

  const { session, loading } = useAuth();
  const { data: isAdmin, isLoading: checkingAdmin } = useIsAdmin();

  if (loading || checkingAdmin) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color="#00A54F" />
      </View>
    );
  }

  if (!session) return <Redirect href="/login" />;
  if (!isAdmin) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold' }}>Admin access required</Text>
        <Text style={{ marginTop: 8, color: '#6B7280' }}>
          This area is restricted to AlterPerks administrators.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#F6F7F5' }}>
      <AdminSidebar />
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </View>
  );
}
```

### `src/hooks/useIsAdmin.ts`

```ts
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/providers/AuthProvider';

export function useIsAdmin() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['is-admin', user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase.rpc('is_admin');
      if (error) return false;
      return Boolean(data);
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 5,
  });
}
```

### `src/components/admin/AdminSidebar.tsx`

Links: Dashboard, Users, Journeys, Redemptions, Rewards, Partners, Challenges,
Badges, Stations, Notifications, Audit. 240px wide, sticky, dark theme, matches
AlterPerks green accent for active item.

---

## Phase 3 · Dashboard & drill-down pages

### Dashboard (`(admin)/index.tsx`)

Six metric cards + 1 chart:

| Card                | Query                                                           |
| ------------------- | --------------------------------------------------------------- |
| Active users (7d)   | `SELECT COUNT(DISTINCT user_id) FROM journeys WHERE created_at > now() - interval '7 days'` |
| Committed journeys today | `... WHERE status='committed' AND created_at::date = CURRENT_DATE` |
| Completed journeys today | same, status='completed'                                  |
| Points issued today | `SELECT COALESCE(SUM(points_earned),0) FROM journeys WHERE created_at::date = CURRENT_DATE` |
| Points redeemed today | `SELECT COALESCE(SUM(points_spent),0) FROM redemptions WHERE created_at::date = CURRENT_DATE` |
| CO2 saved (30d)     | `SELECT COALESCE(SUM(co2_saved),0) FROM journeys WHERE created_at > now() - interval '30 days'` |

Chart: `admin_daily_metrics` last 30 days, stacked bars committed vs completed.
Use `victory-native` or `react-native-svg-charts` (choose whichever lands with
fewer native deps — on web, `recharts` is the best choice; use `Platform.OS === 'web'`
to swap).

### User detail (`(admin)/users/[id].tsx`)

Header: avatar, name, email, total points, streak, CO2.
Tabs: **Journeys**, **Points ledger**, **Redemptions**, **Badges**.

Each tab is a `FlashList` with row-level navigation:
- Journey row → `/(admin)/journeys/[id]`
- Points row → if `journey_id` → `/(admin)/journeys/[id]`, if `redemption_id` → `/(admin)/redemptions/[id]`
- Redemption row → `/(admin)/redemptions/[id]`

### Journey detail (`(admin)/journeys/[id].tsx`)

Four sections:
1. Metadata: status, committed/actual times, time × streak multipliers, points earned, CO2 saved, verification method
2. Origin → destination with stations clickable to `/(admin)/stations/[id]`
3. Points ledger for this journey (`SELECT * FROM points_transactions WHERE journey_id = :id`)
4. JSON dump of the raw row (collapsible) for absolute transparency

### Redemption detail (`(admin)/redemptions/[id].tsx`)

- Redemption code, status, points spent, created/used/expired timestamps
- Reward + partner (clickable)
- User (clickable)
- Originating points transaction (clickable)
- Manual action buttons: **Mark used**, **Mark expired**, **Issue refund**
  (refund is an `INSERT INTO points_transactions (..., type='adjustment')` +
  `UPDATE profiles SET total_points = total_points + X`).

### Rewards / Partners / Challenges / Badges CRUD

Use `react-hook-form` + `zod` schemas matching the DB columns. Reuse the
`Input`, `Button`, `Card` components from `src/components/ui/`.

---

## Phase 4 · Broadcast notifications

`(admin)/notifications/index.tsx`:

- Title + body + optional target (all / station zone / streak band / specific user)
- Preview pane showing how the notification will render
- "Send" button → inserts N rows into `notifications` (one per targeted user)
  AND invokes an Edge Function `send-push-batch` that reads `push_tokens` and
  fans out via Expo Push API.

Edge Function to create:
```
supabase/functions/send-push-batch/index.ts
```

Template:
```ts
import { serve } from 'https://deno.land/std/http/server.ts';
serve(async (req) => {
  const { title, body, userIds } = await req.json();
  // Fetch push tokens, batch to Expo Push API in chunks of 100.
  // Return summary { sent, failed, errors }.
});
```

Deploy with `supabase functions deploy send-push-batch` (requires CLI for now;
or POST to `/v1/projects/{ref}/functions` via Management API).

---

## Phase 5 · Export & audit

- Every admin page has an **Export CSV** button: runs the current query with a
  higher LIMIT (10k), serializes to CSV client-side, triggers a blob download
  (web only, already scoped to web).
- Every admin write (CRUD on rewards/partners/challenges/badges, refund, manual
  adjustment) inserts a row into a new table `admin_audit_log (id, actor_email,
  action, entity_table, entity_id, before_jsonb, after_jsonb, created_at)`. Page
  `(admin)/audit/index.tsx` shows these.

SQL for audit table:
```sql
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_table TEXT NOT NULL,
  entity_id UUID,
  before JSONB,
  after JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_read_audit" ON admin_audit_log FOR SELECT USING (is_admin());
CREATE POLICY "admin_write_audit" ON admin_audit_log FOR INSERT WITH CHECK (is_admin());
```

Client writes are best-effort; for bulletproof auditing wrap writes in a
PostgreSQL function that both mutates the target table AND inserts to the log
in a single transaction.

---

## Phase 6 · Running the admin portal

- Dev: `npx expo start --web` then open `http://localhost:19006/admin`
- Production: `npx expo export --platform web` → deploy the `dist/` directory
  to Vercel/Netlify with a single env var `EXPO_PUBLIC_SUPABASE_URL` and
  `EXPO_PUBLIC_SUPABASE_ANON_KEY` set. Route `/*` → `index.html` (SPA fallback).

When a user with `alterperkslimited@gmail.com` signs in on web, the existing
AuthGate in `app/_layout.tsx` routes them to `/(tabs)` by default — add a
conditional in the gate:

```ts
if (session && inAuthGroup) {
  router.replace(isAdmin ? '/(admin)' : '/(tabs)');
}
```

This requires wiring `useIsAdmin()` into the AuthGate; keep the check cheap
(the `is_admin()` RPC is one index lookup).

---

## Acceptance criteria

- [ ] Migration 0003 applied; `is_admin()` returns `true` when called as
      `alterperkslimited@gmail.com` and `false` otherwise
- [ ] Native app still works — admin routes only mount on web
- [ ] Non-admin emails hitting `/admin/*` on web see "Admin access required"
- [ ] Admin sees every user, journey, redemption, transaction in the dashboard
- [ ] Every row is clickable and leads to its most granular underlying record
- [ ] Admins can CRUD rewards/partners/badges/challenges live
- [ ] Refund action correctly inserts a `points_transactions` row AND bumps
      `profiles.total_points`
- [ ] CSV export works on every list view
- [ ] Broadcast push notification reaches a test device
- [ ] Admin audit log captures at least one row per admin write
