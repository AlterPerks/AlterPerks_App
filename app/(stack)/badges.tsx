import { View, Text, ActivityIndicator } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { Award } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/providers/AuthProvider';
import type { Badge } from '@/types/database';

type BadgeRow = Badge & { earned: boolean };

const tierColor: Record<string, string> = {
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  gold: '#FFD700',
  platinum: '#E5E4E2',
};

export default function BadgesScreen() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery<BadgeRow[]>({
    queryKey: ['badges', user?.id],
    queryFn: async () => {
      const [{ data: all, error }, { data: mine }] = await Promise.all([
        supabase.from('badges').select('*').eq('is_active', true).order('criteria_value'),
        supabase.from('user_badges').select('badge_id').eq('user_id', user!.id),
      ]);
      if (error) throw error;
      const earned = new Set((mine ?? []).map((r) => r.badge_id));
      return (all ?? []).map((b) => ({ ...(b as Badge), earned: earned.has(b.id) }));
    },
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00A54F" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom']}>
      <FlashList
        data={data ?? []}
        keyExtractor={(b) => b.id}
        estimatedItemSize={90}
        contentContainerStyle={{ padding: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => (
          <Card>
            <View className="flex-row items-center gap-3">
              <View
                className="w-12 h-12 rounded-full items-center justify-center"
                style={{
                  backgroundColor: item.earned ? tierColor[item.tier ?? 'bronze'] : '#E5E7EB',
                  opacity: item.earned ? 1 : 0.4,
                }}
              >
                <Award color="#FFFFFF" size={22} />
              </View>
              <View className="flex-1">
                <Text className={`font-bold ${item.earned ? 'text-dark' : 'text-black/50'}`}>
                  {item.name}
                </Text>
                {item.description ? (
                  <Text className="text-black/60 text-xs mt-0.5">{item.description}</Text>
                ) : null}
              </View>
              {item.earned ? (
                <Text className="text-primary font-semibold text-xs">EARNED</Text>
              ) : null}
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}
