-- Phase A · 5. Badge earning engine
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
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id)
        ON CONFLICT DO NOTHING;
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    ELSIF v_badge.criteria_type = 'streak' AND v_profile.current_streak >= v_badge.criteria_value THEN
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id)
        ON CONFLICT DO NOTHING;
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    ELSIF v_badge.criteria_type = 'points' AND v_profile.total_points >= v_badge.criteria_value THEN
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id)
        ON CONFLICT DO NOTHING;
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    ELSIF v_badge.criteria_type = 'co2' AND v_profile.total_co2_saved >= v_badge.criteria_value THEN
      INSERT INTO user_badges (user_id, badge_id) VALUES (p_user_id, v_badge.id)
        ON CONFLICT DO NOTHING;
      newly_earned_badge_id := v_badge.id; badge_name := v_badge.name; RETURN NEXT;
    END IF;
  END LOOP;
END; $$;

GRANT EXECUTE ON FUNCTION evaluate_user_badges(UUID) TO authenticated;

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
