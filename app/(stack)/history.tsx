import { View, Text, ActivityIndicator } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/providers/AuthProvider';

type Row = {
  id: string;
  created_at: string;
  amount: number;
  type: string;
  description: string | null;
};

export default function HistoryScreen() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery<Row[]>({
    queryKey: ['points-history', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('points_transactions')
        .select('id, created_at, amount, type, description')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as Row[];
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
        keyExtractor={(r) => r.id}
        estimatedItemSize={70}
        contentContainerStyle={{ padding: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View className="items-center pt-12">
            <Text className="text-black/60">No activity yet. Take your first off-peak trip!</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Card style={{ paddingVertical: 14 }}>
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-dark font-semibold">{item.description ?? item.type}</Text>
                <Text className="text-black/50 text-xs mt-0.5">
                  {format(new Date(item.created_at), 'dd MMM yyyy · HH:mm')}
                </Text>
              </View>
              <Text
                className={`font-bold ${item.amount >= 0 ? 'text-primary' : 'text-error'}`}
              >
                {item.amount >= 0 ? '+' : ''}
                {item.amount}
              </Text>
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}
