-- Phase A · 4. Leaderboard view
--
-- security_invoker = false (default) makes the view run with the owner's
-- (postgres) privileges, which bypasses the profiles RLS. That is exactly
-- what we want here: we project ONLY the non-PII columns — so surfacing them
-- to any authenticated user is safe, while `profiles` itself remains locked
-- down by its own RLS policies.
CREATE OR REPLACE VIEW leaderboard_profiles AS
SELECT
  p.id,
  split_part(p.name, ' ', 1)
    || CASE
         WHEN NULLIF(split_part(p.name, ' ', 2), '') IS NULL THEN ''
         ELSE ' ' || LEFT(split_part(p.name, ' ', 2), 1) || '.'
       END                          AS display_name,
  p.avatar_url,
  p.tier,
  p.total_points,
  p.current_streak,
  p.total_co2_saved
FROM profiles p;

GRANT SELECT ON leaderboard_profiles TO anon, authenticated;

-- Weekly points aggregate (last 7 days) — used by the "This week" toggle
-- and by the dashboard sparkline chart.
CREATE OR REPLACE VIEW leaderboard_weekly AS
SELECT
  lp.id,
  lp.display_name,
  lp.avatar_url,
  lp.tier,
  COALESCE(SUM(pt.amount) FILTER (
    WHERE pt.amount > 0 AND pt.created_at >= NOW() - INTERVAL '7 days'
  ), 0)::INTEGER AS points_this_week
FROM leaderboard_profiles lp
LEFT JOIN points_transactions pt ON pt.user_id = lp.id
GROUP BY lp.id, lp.display_name, lp.avatar_url, lp.tier;

GRANT SELECT ON leaderboard_weekly TO anon, authenticated;
