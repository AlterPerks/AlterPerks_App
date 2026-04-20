// Row types for application code. The Supabase client is untyped for now
// (see src/services/supabase.ts); generate a proper Database type via
// `npx supabase gen types typescript --project-id uckraonkskrycjrassfg`.

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface Profile {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  total_points: number;
  redeemed_points: number;
  current_streak: number;
  longest_streak: number;
  total_co2_saved: number;
  tier: Tier;
  tier_progress_points: number;
  onboarding_completed_at: string | null;
  notification_preferences: {
    journey_reminders: boolean;
    streak_alerts: boolean;
    rewards: boolean;
    weekly_summary: boolean;
  };
  default_origin_station_id: string | null;
  default_destination_station_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface TierThreshold {
  tier: Tier;
  min_points: number;
  label: string;
  color_hex: string;
}

export interface LeaderboardRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
  tier: Tier;
  total_points: number;
  current_streak: number;
  total_co2_saved: number;
}

export interface LeaderboardWeeklyRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
  tier: Tier;
  points_this_week: number;
}

export interface Station {
  id: string;
  name: string;
  tfl_id: string;
  latitude: number | null;
  longitude: number | null;
  lines: string[] | null;
  zone: number | null;
  has_wifi: boolean;
  has_toilets: boolean;
  step_free_access: string | null;
  created_at: string;
}

export type JourneyStatus = 'planned' | 'committed' | 'in_progress' | 'completed' | 'cancelled';
export type CrowdingLevel = 'low' | 'medium' | 'high';

export interface Journey {
  id: string;
  user_id: string;
  origin_station_id: string;
  destination_station_id: string;
  status: JourneyStatus;
  committed_departure_time: string | null;
  actual_departure_time: string | null;
  actual_arrival_time: string | null;
  points_earned: number;
  time_multiplier: number;
  streak_multiplier: number;
  crowding_level: CrowdingLevel | null;
  co2_saved: number;
  verification_method: string | null;
  created_at: string;
  updated_at: string;
}

export type PartnerCategory = 'food_drink' | 'fitness' | 'entertainment' | 'retail' | 'transport';

export interface Partner {
  id: string;
  name: string;
  logo_url: string | null;
  category: PartnerCategory | null;
  description: string | null;
  website_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Reward {
  id: string;
  partner_id: string;
  name: string;
  description: string | null;
  points_cost: number;
  category: string | null;
  image_url: string | null;
  terms_conditions: string | null;
  valid_from: string | null;
  valid_until: string | null;
  total_quantity: number | null;
  remaining_quantity: number | null;
  is_active: boolean;
  created_at: string;
}

export type RedemptionStatus = 'pending' | 'active' | 'used' | 'expired';

export interface Redemption {
  id: string;
  user_id: string;
  reward_id: string;
  points_spent: number;
  redemption_code: string;
  status: RedemptionStatus;
  used_at: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface PointsTransaction {
  id: string;
  user_id: string;
  journey_id: string | null;
  redemption_id: string | null;
  amount: number;
  type: 'earned' | 'redeemed' | 'bonus' | 'expired' | 'adjustment';
  description: string | null;
  balance_after: number;
  created_at: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string | null;
  icon_name: string;
  criteria_type: 'journeys' | 'streak' | 'points' | 'co2' | 'time' | 'special' | null;
  criteria_value: number | null;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | null;
  is_active: boolean;
  created_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
}

export interface Challenge {
  id: string;
  name: string;
  description: string | null;
  type: 'daily' | 'weekly' | 'monthly' | 'special' | null;
  target_value: number;
  reward_points: number;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
}

export interface UserChallenge {
  id: string;
  user_id: string;
  challenge_id: string;
  progress: number;
  status: 'active' | 'completed' | 'failed' | 'claimed';
  joined_at: string;
  completed_at: string | null;
}

export interface PushToken {
  id: string;
  user_id: string;
  token: string;
  platform: 'ios' | 'android' | 'web' | null;
  is_active: boolean;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string | null;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
}
