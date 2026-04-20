-- AlterPerks initial schema.
-- Apply via Supabase SQL Editor, Supabase CLI, or the management API.
--
-- NOTE: This is a FULL REBUILD. It drops any existing AlterPerks tables first so
-- the schema is deterministic regardless of prior state. Do not run against
-- production data you need to keep.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------------------
-- Clean slate: drop previous AlterPerks tables in reverse dependency order.
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();
DROP FUNCTION IF EXISTS update_user_streak(UUID);
DROP FUNCTION IF EXISTS set_updated_at();

DROP TABLE IF EXISTS notifications          CASCADE;
DROP TABLE IF EXISTS push_tokens            CASCADE;
DROP TABLE IF EXISTS user_challenges        CASCADE;
DROP TABLE IF EXISTS challenges             CASCADE;
DROP TABLE IF EXISTS user_badges            CASCADE;
DROP TABLE IF EXISTS badges                 CASCADE;
DROP TABLE IF EXISTS points_transactions    CASCADE;
DROP TABLE IF EXISTS redemptions            CASCADE;
DROP TABLE IF EXISTS rewards                CASCADE;
DROP TABLE IF EXISTS partners               CASCADE;
DROP TABLE IF EXISTS journeys               CASCADE;
DROP TABLE IF EXISTS stations               CASCADE;
DROP TABLE IF EXISTS profiles               CASCADE;

-- =============================================================================
-- TABLES
-- =============================================================================

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT,
  total_points INTEGER NOT NULL DEFAULT 0,
  redeemed_points INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  total_co2_saved DECIMAL(10,2) NOT NULL DEFAULT 0,
  notification_preferences JSONB NOT NULL DEFAULT
    '{"journey_reminders": true, "streak_alerts": true, "rewards": true, "weekly_summary": true}'::jsonb,
  default_origin_station_id UUID,
  default_destination_station_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  tfl_id TEXT UNIQUE NOT NULL,
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  lines TEXT[],
  zone INTEGER,
  has_wifi BOOLEAN NOT NULL DEFAULT false,
  has_toilets BOOLEAN NOT NULL DEFAULT false,
  step_free_access TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS journeys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  origin_station_id UUID NOT NULL REFERENCES stations(id),
  destination_station_id UUID NOT NULL REFERENCES stations(id),
  status TEXT NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'committed', 'in_progress', 'completed', 'cancelled')),
  committed_departure_time TIMESTAMPTZ,
  actual_departure_time TIMESTAMPTZ,
  actual_arrival_time TIMESTAMPTZ,
  points_earned INTEGER NOT NULL DEFAULT 0,
  time_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.0,
  streak_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.0,
  crowding_level TEXT CHECK (crowding_level IN ('low', 'medium', 'high')),
  co2_saved DECIMAL(10,2) NOT NULL DEFAULT 0,
  verification_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  logo_url TEXT,
  category TEXT CHECK (category IN ('food_drink', 'fitness', 'entertainment', 'retail', 'transport')),
  description TEXT,
  website_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  points_cost INTEGER NOT NULL,
  category TEXT,
  image_url TEXT,
  terms_conditions TEXT,
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  total_quantity INTEGER,
  remaining_quantity INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS redemptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reward_id UUID NOT NULL REFERENCES rewards(id) ON DELETE CASCADE,
  points_spent INTEGER NOT NULL,
  redemption_code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('pending', 'active', 'used', 'expired')),
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS points_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  journey_id UUID REFERENCES journeys(id),
  redemption_id UUID REFERENCES redemptions(id),
  amount INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('earned', 'redeemed', 'bonus', 'expired', 'adjustment')),
  description TEXT,
  balance_after INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  icon_name TEXT NOT NULL,
  criteria_type TEXT CHECK (criteria_type IN ('journeys', 'streak', 'points', 'co2', 'time', 'special')),
  criteria_value INTEGER,
  tier TEXT CHECK (tier IN ('bronze', 'silver', 'gold', 'platinum')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT CHECK (type IN ('daily', 'weekly', 'monthly', 'special')),
  target_value INTEGER NOT NULL,
  reward_points INTEGER NOT NULL,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  progress INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'failed', 'claimed')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE (user_id, challenge_id)
);

CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  platform TEXT CHECK (platform IN ('ios', 'android', 'web')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, token)
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT,
  data JSONB,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- INDEXES (hot query paths)
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_journeys_user_arrival
  ON journeys (user_id, actual_arrival_time DESC);
CREATE INDEX IF NOT EXISTS idx_journeys_user_status
  ON journeys (user_id, status);
CREATE INDEX IF NOT EXISTS idx_points_tx_user_created
  ON points_transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_redemptions_user_status
  ON redemptions (user_id, status);
CREATE INDEX IF NOT EXISTS idx_rewards_partner_active
  ON rewards (partner_id, is_active);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications (user_id, read_at) WHERE read_at IS NULL;

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE profiles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE journeys             ENABLE ROW LEVEL SECURITY;
ALTER TABLE redemptions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_transactions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges          ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_challenges      ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_tokens          ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications        ENABLE ROW LEVEL SECURITY;
ALTER TABLE stations             ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners             ENABLE ROW LEVEL SECURITY;
ALTER TABLE rewards              ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges               ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges           ENABLE ROW LEVEL SECURITY;

-- Drop + recreate pattern so migration is idempotent.
DROP POLICY IF EXISTS "own_profile_select"      ON profiles;
DROP POLICY IF EXISTS "own_profile_update"      ON profiles;
DROP POLICY IF EXISTS "own_journeys_select"     ON journeys;
DROP POLICY IF EXISTS "own_journeys_insert"     ON journeys;
DROP POLICY IF EXISTS "own_journeys_update"     ON journeys;
DROP POLICY IF EXISTS "own_redemptions_select"  ON redemptions;
DROP POLICY IF EXISTS "own_redemptions_insert"  ON redemptions;
DROP POLICY IF EXISTS "own_redemptions_update"  ON redemptions;
DROP POLICY IF EXISTS "own_points_tx_select"    ON points_transactions;
DROP POLICY IF EXISTS "own_user_badges_select"  ON user_badges;
DROP POLICY IF EXISTS "own_user_challenges_select" ON user_challenges;
DROP POLICY IF EXISTS "own_user_challenges_insert" ON user_challenges;
DROP POLICY IF EXISTS "own_user_challenges_update" ON user_challenges;
DROP POLICY IF EXISTS "own_push_tokens_all"     ON push_tokens;
DROP POLICY IF EXISTS "own_notifications_select" ON notifications;
DROP POLICY IF EXISTS "own_notifications_update" ON notifications;
DROP POLICY IF EXISTS "public_stations"         ON stations;
DROP POLICY IF EXISTS "public_partners"         ON partners;
DROP POLICY IF EXISTS "public_rewards"          ON rewards;
DROP POLICY IF EXISTS "public_badges"           ON badges;
DROP POLICY IF EXISTS "public_challenges"       ON challenges;

CREATE POLICY "own_profile_select" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own_profile_update" ON profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "own_journeys_select" ON journeys
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_journeys_insert" ON journeys
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_journeys_update" ON journeys
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own_redemptions_select" ON redemptions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_redemptions_insert" ON redemptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_redemptions_update" ON redemptions
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own_points_tx_select" ON points_transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "own_user_badges_select" ON user_badges
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "own_user_challenges_select" ON user_challenges
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_user_challenges_insert" ON user_challenges
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_user_challenges_update" ON user_challenges
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own_push_tokens_all" ON push_tokens
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own_notifications_select" ON notifications
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own_notifications_update" ON notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "public_stations"   ON stations   FOR SELECT USING (true);
CREATE POLICY "public_partners"   ON partners   FOR SELECT USING (is_active = true);
CREATE POLICY "public_rewards"    ON rewards    FOR SELECT USING (is_active = true);
CREATE POLICY "public_badges"     ON badges     FOR SELECT USING (is_active = true);
CREATE POLICY "public_challenges" ON challenges FOR SELECT USING (is_active = true);

-- =============================================================================
-- FUNCTIONS & TRIGGERS
-- =============================================================================

-- Auto-create profile row when a Supabase auth user is created.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Streak tracker. Call after a journey is marked completed.
CREATE OR REPLACE FUNCTION update_user_streak(p_user_id UUID)
RETURNS void AS $$
DECLARE
  last_journey_date DATE;
  today DATE := CURRENT_DATE;
BEGIN
  SELECT DATE(actual_arrival_time) INTO last_journey_date
  FROM journeys
  WHERE user_id = p_user_id AND status = 'completed'
  ORDER BY actual_arrival_time DESC
  LIMIT 1;

  IF last_journey_date = today THEN
    -- already counted today; no-op
    RETURN;
  ELSIF last_journey_date = today - INTERVAL '1 day' THEN
    UPDATE profiles
    SET current_streak = current_streak + 1,
        longest_streak = GREATEST(longest_streak, current_streak + 1),
        updated_at = NOW()
    WHERE id = p_user_id;
  ELSE
    UPDATE profiles
    SET current_streak = 1,
        longest_streak = GREATEST(longest_streak, 1),
        updated_at = NOW()
    WHERE id = p_user_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Generic updated_at bumper.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_journeys_updated_at ON journeys;
CREATE TRIGGER trg_journeys_updated_at BEFORE UPDATE ON journeys
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
