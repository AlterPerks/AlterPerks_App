-- Phase A · 2. Tier system
DO $$ BEGIN
  CREATE TYPE tier AS ENUM ('bronze', 'silver', 'gold', 'platinum', 'diamond');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS tier tier NOT NULL DEFAULT 'bronze',
  ADD COLUMN IF NOT EXISTS tier_progress_points INTEGER NOT NULL DEFAULT 0;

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
     SET tier = COALESCE(new_tier, 'bronze'),
         tier_progress_points = lifetime
   WHERE id = p_user_id;

  RETURN COALESCE(new_tier, 'bronze'::tier);
END; $$;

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
