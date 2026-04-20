import { View, Text, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { supabase } from '@/services/supabase';

export default function RedemptionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: ['redemption', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('redemptions')
        .select('*, reward:rewards(*, partner:partners(*))')
        .eq('id', String(id))
        .single();
      if (error) throw error;
      return data as any;
    },
    enabled: !!id,
  });

  if (isLoading || !data) {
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
      <View className="px-6 py-4 gap-5">
        <Card>
          <Text className="text-black/50 text-xs">{data.reward?.partner?.name}</Text>
          <Text className="text-dark text-xl font-bold">{data.reward?.name}</Text>
        </Card>

        <Card>
          <Text className="text-black/50 text-xs uppercase tracking-wider text-center">
            Show this at the till
          </Text>
          <View className="items-center py-6 gap-2">
            <Text className="text-dark text-3xl font-bold tracking-widest">
              {data.redemption_code}
            </Text>
            <Text className="text-black/60 text-sm">
              Status: {String(data.status).toUpperCase()}
            </Text>
          </View>
        </Card>

        <Button fullWidth onPress={() => router.replace('/(tabs)/rewards')}>
          Done
        </Button>
      </View>
    </Screen>
  );
}
