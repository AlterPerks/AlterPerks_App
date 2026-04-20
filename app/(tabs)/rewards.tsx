import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Coins } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { useRewards, RewardWithPartner } from '@/hooks/useRewards';
import { useProfile } from '@/hooks/useProfile';

export default function RewardsScreen() {
  const router = useRouter();
  const { data, isLoading } = useRewards();
  const { data: profile } = useProfile();
  const points = profile?.total_points ?? 0;

  return (
    <Screen edges={['top']} backgroundColor="#F6F7F5">
      <View className="px-6 pt-4 pb-2 flex-row items-center justify-between">
        <View>
          <Text className="text-dark text-2xl font-bold">Rewards</Text>
          <Text className="text-black/60 text-sm">Spend your perks</Text>
        </View>
        <View className="flex-row items-center gap-1.5 bg-gold/20 px-3 py-1.5 rounded-full">
          <Coins color="#FFD700" size={16} />
          <Text className="text-dark font-bold text-sm">{points.toLocaleString()}</Text>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#00A54F" />
        </View>
      ) : (
        <FlashList
          data={data ?? []}
          keyExtractor={(r) => r.id}
          estimatedItemSize={110}
          contentContainerStyle={{ padding: 24, paddingTop: 8 }}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }) => <RewardRow item={item} userPoints={points} onPress={
            () => router.push({ pathname: '/(stack)/reward/[id]', params: { id: item.id } })
          } />}
        />
      )}
    </Screen>
  );
}

function RewardRow({
  item,
  userPoints,
  onPress,
}: {
  item: RewardWithPartner;
  userPoints: number;
  onPress: () => void;
}) {
  const affordable = userPoints >= item.points_cost;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Card>
        <View className="flex-row items-start gap-3">
          <View className="w-12 h-12 rounded-xl bg-primary-light items-center justify-center">
            <Text className="text-primary font-bold">{item.partner?.name?.[0] ?? '?'}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-black/50 text-xs">{item.partner?.name}</Text>
            <Text className="text-dark font-bold">{item.name}</Text>
            {item.description ? (
              <Text className="text-black/60 text-sm mt-0.5" numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}
          </View>
          <View className={`px-3 py-1.5 rounded-full ${affordable ? 'bg-primary' : 'bg-black/10'}`}>
            <Text className={`font-bold text-sm ${affordable ? 'text-white' : 'text-black/50'}`}>
              {item.points_cost}
            </Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
