import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase';
import type { Station } from '@/types/database';

export function useStations() {
  return useQuery<Station[]>({
    queryKey: ['stations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stations')
        .select('*')
        .order('name');
      if (error) throw error;
      return (data ?? []) as Station[];
    },
    staleTime: 1000 * 60 * 60, // 1 hour — station data barely changes
  });
}
