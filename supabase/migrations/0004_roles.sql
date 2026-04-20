-- Phase A · 1. Role system
DO $$ BEGIN
  CREATE TYPE app_role AS ENUM (
    'user', 'moderator', 'admin', 'super_admin',
    'employer_admin', 'employer_analyst', 'employer_viewer'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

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

CREATE OR REPLACE FUNCTION has_role(_user_id UUID, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

GRANT EXECUTE ON FUNCTION has_role(UUID, app_role) TO anon, authenticated;

INSERT INTO user_roles (user_id, role, granted_by)
SELECT u.id, 'admin'::app_role, u.id
  FROM auth.users u
 WHERE u.email = 'alterperkslimited@gmail.com'
 ON CONFLICT DO NOTHING;

-- Replace old email-based is_admin() with role-backed version
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT has_role(auth.uid(), 'admin'::app_role)
      OR has_role(auth.uid(), 'super_admin'::app_role);
$$;

DROP POLICY IF EXISTS "own_roles_read" ON user_roles;
DROP POLICY IF EXISTS "admin_roles_all" ON user_roles;
CREATE POLICY "own_roles_read" ON user_roles
  FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "admin_roles_all" ON user_roles
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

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
