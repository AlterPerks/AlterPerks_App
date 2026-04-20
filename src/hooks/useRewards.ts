import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase';
import type { Partner, Reward } from '@/types/database';

export type RewardWithPartner = Reward & { partner: Partner };

export function useRewards() {
  return useQuery<RewardWithPartner[]>({
    queryKey: ['rewards'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('rewards')
        .select('*, partner:partners(*)')
        .eq('is_active', true)
        .order('points_cost', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as RewardWithPartner[];
    },
  });
}
