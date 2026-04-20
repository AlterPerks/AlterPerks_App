import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Flame, Coins, Leaf, MapPin, ArrowRight } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/providers/AuthProvider';
import { calculatePoints } from '@/utils/calculatePoints';

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile } = useProfile();

  const nowPreview = calculatePoints(new Date(), profile?.current_streak ?? 0);
  const displayName = profile?.name ?? user?.user_metadata?.name ?? 'Commuter';

  return (
    <Screen scroll edges={['top']} backgroundColor="#F6F7F5">
      <View className="px-6 pt-4 pb-6 gap-6">
        <View className="gap-1">
          <Text className="text-black/60 text-sm">Good to see you,</Text>
          <Text className="text-dark text-2xl font-bold">{displayName}</Text>
        </View>

        <Card>
          <View className="flex-row items-center gap-3">
            <View className="w-12 h-12 rounded-full bg-gold/20 items-center justify-center">
              <Coins color="#FFD700" size={24} />
            </View>
            <View className="flex-1">
              <Text className="text-black/50 text-xs uppercase tracking-wider">Perk points</Text>
              <Text className="text-dark text-3xl font-bold">
                {(profile?.total_points ?? 0).toLocaleString()}
              </Text>
            </View>
          </View>
          <View className="flex-row gap-3 mt-5">
            <View className="flex-1 flex-row items-center gap-2 bg-primary-light rounded-xl px-3 py-2.5">
              <Flame color="#00A54F" size={18} />
              <View>
                <Text className="text-[10px] text-black/60">Streak</Text>
                <Text className="text-dark font-bold">{profile?.current_streak ?? 0} days</Text>
              </View>
            </View>
            <View className="flex-1 flex-row items-center gap-2 bg-primary-light rounded-xl px-3 py-2.5">
              <Leaf color="#00A54F" size={18} />
              <View>
                <Text className="text-[10px] text-black/60">CO2 saved</Text>
                <Text className="text-dark font-bold">
                  {(profile?.total_co2_saved ?? 0).toFixed(1)}kg
                </Text>
              </View>
            </View>
          </View>
        </Card>

        <Card>
          <View className="flex-row items-start justify-between">
            <View className="flex-1 gap-1">
              <Text className="text-black/50 text-xs uppercase tracking-wider">Travel now</Text>
              <Text className="text-dark text-lg font-bold">
                {nowPreview.isPeak ? 'Peak — no points' : `Earn up to ${nowPreview.totalPoints} points`}
              </Text>
              <Text className="text-black/60 text-sm">
                {nowPreview.isPeak
                  ? 'Wait for off-peak to start earning.'
                  : `${nowPreview.timeMultiplier}× time · ${nowPreview.streakMultiplier}× streak`}
              </Text>
            </View>
          </View>
          <View className="mt-4">
            <Button onPress={() => router.push('/(stack)/journey/plan')} fullWidth>
              Plan a journey
            </Button>
          </View>
        </Card>

        <View className="gap-3">
          <Text className="text-dark font-bold text-base">Shortcuts</Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => router.push('/(tabs)/rewards')}
              className="flex-1 bg-white rounded-2xl p-4 border border-black/5"
            >
              <MapPin color="#00A54F" size={20} />
              <Text className="text-dark font-semibold mt-2">Browse rewards</Text>
              <View className="flex-row items-center mt-1">
                <Text className="text-black/50 text-xs">All partners</Text>
                <ArrowRight color="#9CA3AF" size={12} style={{ marginLeft: 4 }} />
              </View>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(stack)/history')}
              className="flex-1 bg-white rounded-2xl p-4 border border-black/5"
            >
              <Flame color="#00A54F" size={20} />
              <Text className="text-dark font-semibold mt-2">History</Text>
              <View className="flex-row items-center mt-1">
                <Text className="text-black/50 text-xs">Past journeys</Text>
                <ArrowRight color="#9CA3AF" size={12} style={{ marginLeft: 4 }} />
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Screen>
  );
}
