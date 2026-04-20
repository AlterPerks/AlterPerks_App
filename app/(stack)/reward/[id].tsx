import { useState } from 'react';
import { View, Text, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Coins } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { supabase } from '@/services/supabase';
import { useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';
import type { Partner, Reward } from '@/types/database';

type RewardWithPartner = Reward & { partner: Partner };

export default function RewardDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [redeeming, setRedeeming] = useState(false);

  const { data: reward, isLoading } = useQuery<RewardWithPartner | null>({
    queryKey: ['reward', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('rewards')
        .select('*, partner:partners(*)')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as unknown as RewardWithPartner;
    },
    enabled: !!id,
  });

  const userPoints = profile?.total_points ?? 0;
  const affordable = reward ? userPoints >= reward.points_cost : false;

  const onRedeem = async () => {
    if (!user || !reward) return;
    setRedeeming(true);

    const code = generateCode();
    const { data, error } = await supabase
      .from('redemptions')
      .insert({
        user_id: user.id,
        reward_id: reward.id,
        points_spent: reward.points_cost,
        redemption_code: code,
      })
      .select('id')
      .single();

    if (!error) {
      const newBalance = userPoints - reward.points_cost;
      await supabase.from('profiles').update({
        total_points: newBalance,
        redeemed_points: (profile?.redeemed_points ?? 0) + reward.points_cost,
      }).eq('id', user.id);

      await supabase.from('points_transactions').insert({
        user_id: user.id,
        redemption_id: data.id,
        amount: -reward.points_cost,
        type: 'redeemed',
        description: `Redeemed: ${reward.name}`,
        balance_after: newBalance,
      });

      queryClient.invalidateQueries({ queryKey: ['profile'] });
    }

    setRedeeming(false);

    if (error) {
      Alert.alert('Redeem failed', error.message);
      return;
    }
    router.replace({ pathname: '/(stack)/redemption/[id]', params: { id: data.id } });
  };

  if (isLoading || !reward) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00A54F" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll edges={['bottom']}>
      <View className="px-6 py-4 gap-5">
        <Card>
          <Text className="text-black/50 text-xs">{reward.partner?.name}</Text>
          <Text className="text-dark text-2xl font-bold mt-1">{reward.name}</Text>
          {reward.description ? (
            <Text className="text-black/70 mt-2">{reward.description}</Text>
          ) : null}
          <View className="flex-row items-center gap-2 mt-4">
            <Coins color="#FFD700" size={18} />
            <Text className="text-dark font-bold text-lg">{reward.points_cost} points</Text>
          </View>
        </Card>

        {reward.terms_conditions ? (
          <Card>
            <Text className="text-dark font-bold">Terms</Text>
            <Text className="text-black/60 text-sm mt-2">{reward.terms_conditions}</Text>
          </Card>
        ) : null}

        <View className="gap-2">
          <Text className="text-black/60 text-xs">
            {affordable
              ? `You have ${userPoints.toLocaleString()} points.`
              : `You need ${(reward.points_cost - userPoints).toLocaleString()} more points.`}
          </Text>
          <Button fullWidth disabled={!affordable} loading={redeeming} onPress={onRedeem}>
            {affordable ? 'Redeem now' : 'Not enough points'}
          </Button>
        </View>
      </View>
    </Screen>
  );
}

function generateCode() {
  const part = () => Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AP-${part()}-${part()}`;
}
