-- Phase A · 3. Onboarding schema
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;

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

  RETURN jsonb_build_object(
    'success', true,
    'bonus_points', 100,
    'new_balance', v_new_balance
  );
END; $$;

GRANT EXECUTE ON FUNCTION complete_onboarding(UUID, UUID, JSONB) TO authenticated;
