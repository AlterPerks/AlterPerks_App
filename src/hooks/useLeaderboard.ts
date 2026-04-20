import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase';
import type { LeaderboardRow, LeaderboardWeeklyRow, TierThreshold } from '@/types/database';

export type LeaderboardRange = 'week' | 'month' | 'all';

export function useTierThresholds() {
  return useQuery<TierThreshold[]>({
    queryKey: ['tier-thresholds'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tier_thresholds')
        .select('*')
        .order('min_points', { ascending: true });
      if (error) throw error;
      return (data ?? []) as TierThreshold[];
    },
    staleTime: 1000 * 60 * 60,
  });
}

export function useLeaderboard(range: LeaderboardRange) {
  return useQuery<Array<LeaderboardRow | LeaderboardWeeklyRow>>({
    queryKey: ['leaderboard', range],
    queryFn: async () => {
      if (range === 'week') {
        const { data, error } = await supabase
          .from('leaderboard_weekly')
          .select('*')
          .order('points_this_week', { ascending: false })
          .limit(50);
        if (error) throw error;
        return (data ?? []) as LeaderboardWeeklyRow[];
      }

      // `month` currently falls back to `all`; a real monthly snapshot is a
      // Phase B concern (see SKILL-PHASE-B-ENGAGEMENT.md).
      const { data, error } = await supabase
        .from('leaderboard_profiles')
        .select('*')
        .order('total_points', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as LeaderboardRow[];
    },
  });
}
