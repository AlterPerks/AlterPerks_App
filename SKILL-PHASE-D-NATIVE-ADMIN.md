# AlterPerks · Phase D — Native Admin + Org-Readiness Skill

## How to run

> `Run @SKILL-PHASE-D-NATIVE-ADMIN.md`

Run after Phases A, B, C. Adds what the original "Tier 4 — B2B / Admin" scope
contained **minus the parts that required the web dashboard**. Per the user's
decision: "not moving to a web design — move what can be moved."

Deferred to a future web-SKILL session (not this skill):
- `/employer/*` desktop dashboard (8 screens)
- Marketing / careers / press / business public-site pages
- Job application flow + `/careers/:id` apply forms
- Admin data-export CSV generator

What's in this skill — all native + SQL + edge functions:

---

## 1. Native admin panel (owner-only, inside the app)

**Rationale**: the original admin portal was web-only. Since we're native,
mount a hidden tab that only appears for `has_role(auth.uid(), 'admin')`. Far
simpler than the separate web portal, same data visibility.

### Guard

Modify [app/(tabs)/_layout.tsx](app/(tabs)/_layout.tsx):
```tsx
import { useIsAdmin } from '@/hooks/useIsAdmin';
// ...inside TabsLayout:
const { data: isAdmin } = useIsAdmin();
// ...
{isAdmin ? (
  <Tabs.Screen name="admin" options={{
    title: 'Admin',
    tabBarIcon: ({ color, size }) => <ShieldCheck color={color} size={size} />,
  }} />
) : null}
```

### Screens

`app/(tabs)/admin.tsx` — landing with 6 big cards:

| Card | Route |
|---|---|
| Users & journeys | `/(stack)/admin/users` |
| Rewards catalogue | `/(stack)/admin/rewards` |
| Challenges & draws | `/(stack)/admin/challenges` |
| Charity partners | `/(stack)/admin/charities` |
| Feature flags | `/(stack)/admin/flags` |
| Audit log | `/(stack)/admin/audit` |

Each page is a FlashList with inline edit + delete actions. RLS already allows
admins to write catalogue tables (Phase 0 SKILL-ADMIN-PORTAL.md migration).

### Data-export endpoint

Per-screen "Export CSV" button that posts query params to an edge function
`admin-export` which streams a signed-URL download of CSV generated server-side.
Native can't trigger a browser download — instead, email the CSV to the admin's
login address (via the `send-email` edge function from Phase B).

---

## 2. Organisations schema (prep for B2B)

This creates the DB primitives so employer tables exist even though the
employer dashboard is web-only. Native admin can still CRUD them.

### Migration (`0017_organisations.sql`)

```sql
CREATE TABLE IF NOT EXISTS organisations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  logo_url TEXT,
  website_url TEXT,
  size_band TEXT,                    -- '1-50', '51-250', etc.
  industry TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Join to profiles (users can belong to orgs as employees)
CREATE TABLE IF NOT EXISTS organisation_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organisation_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('employee', 'analyst', 'admin')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organisation_id, user_id)
);

-- Expose limited public data as a view for the companies directory
CREATE OR REPLACE VIEW public_organisations
WITH (security_invoker = true) AS
SELECT id, name, slug, description, logo_url, website_url, industry
  FROM organisations WHERE is_active = true AND is_public = true;

ALTER TABLE organisations         ENABLE ROW LEVEL SECURITY;
ALTER TABLE organisation_members  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_orgs_read" ON organisations
  FOR SELECT USING (is_public = true AND is_active = true);
CREATE POLICY "admin_orgs_write" ON organisations
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

CREATE POLICY "own_membership_read" ON organisation_members
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

-- is_org_admin() — for future employer dashboard policies
CREATE OR REPLACE FUNCTION is_org_admin(_user_id UUID, _org_id UUID)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM organisation_members
                  WHERE user_id = _user_id AND organisation_id = _org_id
                    AND role IN ('admin', 'analyst'));
$$;
```

### Screen
`app/(stack)/companies/index.tsx` — public directory listing from
`public_organisations` view.
`app/(stack)/company/[slug].tsx` — public org detail page.

---

## 3. Feature flags

### Migration (`0018_feature_flags.sql`)

```sql
CREATE TABLE IF NOT EXISTS feature_flags (
  key TEXT PRIMARY KEY,
  description TEXT,
  enabled BOOLEAN NOT NULL DEFAULT false,
  beta_user_ids UUID[],              -- per-user override
  beta_percent INTEGER CHECK (beta_percent BETWEEN 0 AND 100),
  depends_on TEXT REFERENCES feature_flags(key),
  fallback_message TEXT,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feature_flag_audit (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flag_key TEXT NOT NULL,
  before JSONB, after JSONB,
  actor_id UUID, at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE feature_flags       ENABLE ROW LEVEL SECURITY;
ALTER TABLE feature_flag_audit  ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_flags_read" ON feature_flags FOR SELECT USING (true);
CREATE POLICY "admin_flags_write" ON feature_flags FOR ALL USING (is_admin()) WITH CHECK (is_admin());
CREATE POLICY "admin_audit_read"  ON feature_flag_audit FOR SELECT USING (is_admin());

CREATE OR REPLACE FUNCTION trg_flag_audit()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO feature_flag_audit (flag_key, before, after, actor_id)
  VALUES (COALESCE(OLD.key, NEW.key),
          CASE WHEN TG_OP='INSERT' THEN NULL ELSE to_jsonb(OLD) END,
          CASE WHEN TG_OP='DELETE' THEN NULL ELSE to_jsonb(NEW) END,
          auth.uid());
  RETURN COALESCE(NEW, OLD);
END; $$;
DROP TRIGGER IF EXISTS trg_flag_audit ON feature_flags;
CREATE TRIGGER trg_flag_audit
  AFTER INSERT OR UPDATE OR DELETE ON feature_flags
  FOR EACH ROW EXECUTE FUNCTION trg_flag_audit();
```

### Client hook
`src/hooks/useFeatureFlag.ts`:
```ts
export function useFeatureFlag(key: string, userId?: string) {
  const { data } = useQuery({
    queryKey: ['flag', key],
    queryFn: async () => {
      const { data } = await supabase.from('feature_flags').select('*').eq('key', key).maybeSingle();
      return data;
    },
    staleTime: 1000 * 60,
  });
  if (!data) return false;
  if (!data.enabled) return false;
  if (data.beta_user_ids?.includes(userId ?? '')) return true;
  if (data.beta_percent != null && userId) {
    // Deterministic % rollout based on hashed user id
    const hash = [...userId].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    return (hash % 100) < data.beta_percent;
  }
  return data.enabled;
}
```

---

## 4. Audit log + MFA

### Migration (`0019_audit_mfa.sql`)

```sql
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,              -- 'reward.delete', 'profile.update', etc.
  target_table TEXT,
  target_id UUID,
  before JSONB, after JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_audit_actor ON audit_logs (actor_id, created_at DESC);
CREATE INDEX idx_audit_action ON audit_logs (action, created_at DESC);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_audit_read" ON audit_logs FOR SELECT USING (is_admin());

CREATE OR REPLACE FUNCTION log_audit_event(
  p_action TEXT, p_target_table TEXT, p_target_id UUID,
  p_before JSONB DEFAULT NULL, p_after JSONB DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO audit_logs (actor_id, action, target_table, target_id, before, after)
  VALUES (auth.uid(), p_action, p_target_table, p_target_id, p_before, p_after);
END; $$;
```

### MFA (TOTP) for admins

Supabase already supports TOTP MFA out of the box. Enforce on admin users:

```sql
-- Block admin operations if the session doesn't have aal2
CREATE OR REPLACE FUNCTION require_mfa_for_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT CASE
    WHEN is_admin() AND
         NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'aal', '') <> 'aal2'
    THEN false
    ELSE true
  END;
$$;

-- Gate admin write policies behind both is_admin() AND MFA.
-- Example update:
DROP POLICY IF EXISTS "admin_rewards_write" ON rewards;
CREATE POLICY "admin_rewards_write" ON rewards
  FOR ALL USING (is_admin() AND require_mfa_for_admin())
         WITH CHECK (is_admin() AND require_mfa_for_admin());
```

### MFA setup screen (native)
`app/(stack)/settings/mfa.tsx`:
1. Call `supabase.auth.mfa.enroll({ factorType: 'totp' })` → get QR URL
2. Render QR with `react-native-qrcode-svg`
3. User scans with authenticator app, enters 6-digit code
4. Call `supabase.auth.mfa.challengeAndVerify({ factorId, code })`

---

## 5. Rate-limiting + login attempts

### Migration (`0020_rate_limit.sql`)

```sql
CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT,
  ip_address INET,
  success BOOLEAN NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_login_attempts_email_time ON login_attempts (email, at DESC);
CREATE INDEX idx_login_attempts_ip_time    ON login_attempts (ip_address, at DESC);

CREATE OR REPLACE FUNCTION check_rate_limit(p_email TEXT, p_ip INET)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_recent_fails INTEGER;
  v_wait_seconds INTEGER := 0;
BEGIN
  SELECT count(*) INTO v_recent_fails FROM login_attempts
   WHERE (email = p_email OR ip_address = p_ip)
     AND success = false
     AND at > now() - INTERVAL '15 minutes';

  v_wait_seconds := CASE
    WHEN v_recent_fails < 3  THEN 0
    WHEN v_recent_fails < 5  THEN 30
    WHEN v_recent_fails < 7  THEN 120
    WHEN v_recent_fails < 10 THEN 600
    ELSE 3600                -- 1h lockout after 10 fails
  END;

  RETURN jsonb_build_object('allowed', v_wait_seconds = 0,
                             'wait_seconds', v_wait_seconds);
END; $$;

CREATE OR REPLACE FUNCTION record_login_attempt(
  p_email TEXT, p_ip INET, p_success BOOLEAN
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO login_attempts (email, ip_address, success)
  VALUES (p_email, p_ip, p_success);
END; $$;
```

Call before each `signInWithPassword`:
```ts
const rate = await supabase.rpc('check_rate_limit', { p_email: email, p_ip: null });
if (!rate.data?.allowed) { Alert.alert('Too many attempts', `Wait ${rate.data.wait_seconds}s`); return; }
const { error } = await supabase.auth.signInWithPassword({ email, password });
await supabase.rpc('record_login_attempt', { p_email: email, p_ip: null, p_success: !error });
```

---

## Deferred (not in this skill)

Per the "no web" constraint these are out-of-scope:

- Employer dashboard (8 screens) — requires web + sidebar layout
- Marketing pages (`/about`, `/business`, `/careers`, `/press`)
- Landing page (handled separately by `SKILL-LANDING-SITE.md`)
- Admin data-export CSV (generate to email instead)

---

## Acceptance criteria

- [ ] Admin tab appears only when `has_role(auth.uid(), 'admin')`
- [ ] Non-admins hitting admin screens get nothing (UI never renders)
- [ ] Organisations directory pages (`/companies`, `/company/:slug`) render
- [ ] `useFeatureFlag('foo')` returns true for beta-percent rollout on a known user id
- [ ] Admin write without MFA aal2 gets denied by RLS
- [ ] 10 consecutive failed logins for the same email triggers 1h lockout
- [ ] audit_logs table captures rewards CRUD + role grants
