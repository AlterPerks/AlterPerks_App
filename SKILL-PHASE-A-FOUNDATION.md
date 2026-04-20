# AlterPerks · Phase A — Foundation Skill

## How to run

> `Run @SKILL-PHASE-A-FOUNDATION.md`

Executes the five foundational additions from the gap analysis. **Run first** —
everything in Phase B/C/D/UI/Speed assumes these primitives exist.

Projects ref: `uckraonkskrycjrassfg`. Admin email: `alterperkslimited@gmail.com`.

---

## 1. Role system (`user_roles` + `has_role()`)

Create migration `supabase/migrations/0004_roles.sql`:

```sql
-- 1. app_role enum
DO $$ BEGIN
  CREATE TYPE app_role AS ENUM ('user', 'moderator', 'admin', 'super_admin', 'employer_admin', 'employer_analyst', 'employer_viewer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. user_roles table (roles NEVER on profiles — privilege-escalation risk)
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id UUID,
  role app_role NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  granted_by UUID,
  UNIQUE (user_id, role, organisation_id)
);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles (user_id);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- 3. has_role() — THE canonical role check. Every RLS policy must use this.
CREATE OR REPLACE FUNCTION has_role(_user_id UUID, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

GRANT EXECUTE ON FUNCTION has_role(UUID, app_role) TO anon, authenticated;

-- 4. Migrate the existing admin_users seed → user_roles
-- If admin_users exists from Phase 0 admin skill, convert; otherwise insert directly.
INSERT INTO user_roles (user_id, role, granted_by)
SELECT u.id, 'admin'::app_role, u.id
  FROM auth.users u
 WHERE u.email = 'alterperkslimited@gmail.com'
 ON CONFLICT DO NOTHING;

-- 5. Backwards-compat: keep is_admin() but route it through has_role()
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'super_admin'::app_role);
$$;

-- 6. Role-table policies: admins manage, users read their own
DROP POLICY IF EXISTS "own_roles_read" ON user_roles;
DROP POLICY IF EXISTS "admin_roles_all" ON user_roles;
CREATE POLICY "own_roles_read" ON user_roles
  FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "admin_roles_all" ON user_roles
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- 7. Audit role changes
CREATE TABLE IF NOT EXISTS role_change_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID,
  target_user_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('grant', 'revoke')),
  role app_role NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE OR REPLACE FUNCTION audit_role_change()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO role_change_log (actor_id, target_user_id, action, role)
    VALUES (auth.uid(), NEW.user_id, 'grant', NEW.role);
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO role_change_log (actor_id, target_user_id, action, role)
    VALUES (auth.uid(), OLD.user_id, 'revoke', OLD.role);
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;
DROP TRIGGER IF EXISTS trg_audit_role_change ON user_roles;
CREATE TRIGGER trg_audit_role_change
  AFTER INSERT OR DELETE ON user_roles
  FOR EACH ROW EXECUTE FUNCTION audit_role_change();
```

Apply with `node scripts/apply-migrations.mjs`.

Client integration: replace `useIsAdmin` RPC call target if it was `is_admin` —
already compatible since we kept the shim. No code change needed.

---

## 2. Tier system (bronze → diamond)

Migration `0005_tiers.sql`:

```sql
DO $$ BEGIN
  CREATE TYPE tier AS ENUM ('bronze', 'silver', 'gold', 'platinum', 'diamond');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS tier tier NOT NULL DEFAULT 'bronze',
  ADD COLUMN IF NOT EXISTS tier_progress_points INTEGER NOT NULL DEFAULT 0;

-- Tier thresholds (lifetime points earned)
CREATE TABLE IF NOT EXISTS tier_thresholds (
  tier tier PRIMARY KEY,
  min_points INTEGER NOT NULL,
  label TEXT NOT NULL,
  color_hex TEXT NOT NULL
);
INSERT INTO tier_thresholds (tier, min_points, label, color_hex) VALUES
  ('bronze',   0,     'Bronze',   '#CD7F32'),
  ('silver',   500,   'Silver',   '#C0C0C0'),
  ('gold',     2000,  'Gold',     '#FFD700'),
  ('platinum', 5000,  'Platinum', '#B4D0DD'),
  ('diamond',  10000, 'Diamond',  '#73E0FF')
ON CONFLICT (tier) DO UPDATE SET
  min_points = EXCLUDED.min_points,
  label      = EXCLUDED.label,
  color_hex  = EXCLUDED.color_hex;

ALTER TABLE tier_thresholds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "public_tier_thresholds" ON tier_thresholds;
CREATE POLICY "public_tier_thresholds" ON tier_thresholds FOR SELECT USING (true);

-- Recompute tier from lifetime_points
CREATE OR REPLACE FUNCTION recompute_tier(p_user_id UUID)
RETURNS tier LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  lifetime INTEGER;
  new_tier tier;
BEGIN
  SELECT COALESCE(SUM(amount) FILTER (WHERE amount > 0), 0)
    INTO lifetime
    FROM points_transactions WHERE user_id = p_user_id;

  SELECT tier INTO new_tier
    FROM tier_thresholds
   WHERE min_points <= lifetime
   ORDER BY min_points DESC LIMIT 1;

  UPDATE profiles
     SET tier = new_tier,
         tier_progress_points = lifetime
   WHERE id = p_user_id;

  RETURN new_tier;
END; $$;

-- Auto-recompute when a points_transactions row lands
CREATE OR REPLACE FUNCTION trg_recompute_tier()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM recompute_tier(NEW.user_id);
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_points_tx_recompute_tier ON points_transactions;
CREATE TRIGGER trg_points_tx_recompute_tier
  AFTER INSERT ON points_transactions
  FOR EACH ROW EXECUTE FUNCTION trg_recompute_tier();
```

Client: add `tier` + `tier_progress_points` to the `Profile` TypeScript type
in [src/types/database.ts](src/types/database.ts). Add a `<TierBadge>` component
that renders the tier color + label. Show on dashboard, profile, reward-detail
screens.

---

## 3. Onboarding schema

Migration `0006_onboarding.sql`:

```sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;

-- complete_onboarding: atomic profile update + default-commute set + welcome bonus
CREATE OR REPLACE FUNCTION complete_onboarding(
  p_origin_station_id UUID,
  p_destination_station_id UUID,
  p_notification_preferences JSONB DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_new_balance INTEGER;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE profiles
     SET default_origin_station_id      = p_origin_station_id,
         default_destination_station_id = p_destination_station_id,
         notification_preferences       = COALESCE(p_notification_preferences, notification_preferences),
         onboarding_completed_at        = NOW(),
         total_points                   = total_points + 100
   WHERE id = v_user_id
   RETURNING total_points INTO v_new_balance;

  INSERT INTO points_transactions (user_id, amount, type, description, balance_after)
  VALUES (v_user_id, 100, 'bonus', 'Welcome bonus for completing onboarding', v_new_balance);

  RETURN jsonb_build_object('success', true, 'bonus_points', 100, 'new_balance', v_new_balance);
END; $$;

GRANT EXECUTE ON FUNCTION complete_onboarding(UUID, UUID, JSONB) TO authenticated;
```

### Onboarding screens

New route group `app/(onboarding)/`:

- `_layout.tsx` — Stack, headerShown: false
- `welcome.tsx` — 3-slide intro carousel (matching brand)
- `permissions.tsx` — ask for notification + location permissions in context
- `commute.tsx` — two `<StationPicker>` (origin/destination) → submit button
- `preview.tsx` — "Tomorrow's commute at 10:15 earns you 75 points" preview + "Start earning"

Gate in `app/_layout.tsx` AuthGate:
```ts
if (session && !profile?.onboarding_completed_at && !inOnboardingGroup) {
  router.replace('/(onboarding)/welcome');
}
```

---

## 4. Impact / leaderboard screen

New tab. Update [app/(tabs)/_layout.tsx](app/(tabs)/_layout.tsx) to add a 5th
tab between Crowding and Rewards:

```tsx
<Tabs.Screen
  name="impact"
  options={{
    title: 'Impact',
    tabBarIcon: ({ color, size }) => <TrendingUp color={color} size={size} />,
  }}
/>
```

Create `app/(tabs)/impact.tsx`:
- Top card: user's lifetime points, CO2 saved, current tier with progress bar to next
- Weekly strip chart (last 7 days points)
- Leaderboard (top 50 anonymized): avatar, first name + last-initial, points this week
- Toggle between "This week / This month / All time"

Create SQL view `leaderboard_profiles` (SECURITY INVOKER — so it respects RLS):
```sql
CREATE OR REPLACE VIEW leaderboard_profiles
WITH (security_invoker = true) AS
SELECT
  p.id,
  split_part(p.name, ' ', 1) || ' ' || COALESCE(LEFT(NULLIF(split_part(p.name, ' ', 2), ''), 1) || '.', '') AS display_name,
  p.avatar_url,
  p.tier,
  p.total_points,
  p.current_streak,
  p.total_co2_saved
FROM profiles p;
```

The `split_part` trick gives "Alex J." from "Alex Jones" — privacy-safe public
display names.

Read-all policy for leaderboard:
```sql
DROP POLICY IF EXISTS "public_leaderboard_read" ON profiles;
CREATE POLICY "public_leaderboard_read" ON profiles
  FOR SELECT USING (true);
```
Wait — that's too open. Instead: keep per-user SELECT, and query the view
directly. The view owner's privileges apply; non-PII fields surface.

Alternative (safer): materialize a weekly snapshot table `leaderboard_weekly`
populated by a cron edge function; RLS-open on the snapshot.

---

## 5. Badge earning engine

Migration `0007_badge_engine.sql`:

```sql
-- evaluate_user_badges: called after each journey completion
CREATE OR REPLACE FUNCTION evaluate_user_badges(p_user_id UUID)
RETURNS TABLE (newly_earned_badge_id UUID, badge_name TEXT)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_profile profiles%ROWTYPE;
  v_journey_count INTEGER;
  v_badge badges%ROWTYPE;
BEGIN
  SELECT * INTO v_profile FROM profiles WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN; END IF;

  SELECT COUNT(*) INTO v_journey_count
    FROM journeys WHERE user_id = p_user_id AND status = 'completed';

  FOR v_badge IN
    SELECT b.* FROM badges b
      WHERE b.is_active = true
        AND NOT EXISTS (
          SELECT 1 FROM user_badges ub
           WHERE ub.user_id = p_user_id AND ub.badge_id = b.id
        )
  LOOP
    IF v_badge.criteria_type = 'journeys' AND v_journey_count >= v_badge.criteria_value THEN
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id);
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    ELSIF v_badge.criteria_type = 'streak' AND v_profile.current_streak >= v_badge.criteria_value THEN
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id);
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    ELSIF v_badge.criteria_type = 'points' AND v_profile.total_points >= v_badge.criteria_value THEN
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id);
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    ELSIF v_badge.criteria_type = 'co2' AND v_profile.total_co2_saved >= v_badge.criteria_value THEN
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id);
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    END IF;
  END LOOP;
END; $$;

GRANT EXECUTE ON FUNCTION evaluate_user_badges(UUID) TO authenticated;

-- Trigger on journey completion
CREATE OR REPLACE FUNCTION trg_journey_completed()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status <> 'completed') THEN
    PERFORM evaluate_user_badges(NEW.user_id);
    PERFORM update_user_streak(NEW.user_id);
  END IF;
  RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS trg_journeys_on_complete ON journeys;
CREATE TRIGGER trg_journeys_on_complete
  AFTER UPDATE OF status ON journeys
  FOR EACH ROW EXECUTE FUNCTION trg_journey_completed();
```

Client: after journey commit, no change — trigger handles it. Add a toast +
haptic when `evaluate_user_badges` returns new badges (invalidate
`['user-badges']` query; show "You earned X!" celebration).

---

## Acceptance criteria

- [ ] `has_role(user_id, 'admin')` returns `true` for `alterperkslimited@gmail.com`
- [ ] Dropping old hardcoded admin-email check breaks nothing
- [ ] New signups get tier=`bronze`, tier_progress_points=0
- [ ] Recording 500 lifetime points auto-promotes to `silver`
- [ ] First journey insert → `user_badges` gets "First Journey" row via trigger
- [ ] `/impact` tab shows leaderboard with first-name + last-initial privacy format
- [ ] `/onboarding` is forced on new users; 100-pt bonus lands in ledger
- [ ] After onboarding, `profile.onboarding_completed_at` is set and the flow isn't re-triggered
