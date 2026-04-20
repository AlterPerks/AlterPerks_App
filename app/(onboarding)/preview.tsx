import { useMemo, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { supabase } from '@/services/supabase';
import { useAppStore } from '@/stores/appStore';
import { useAuth } from '@/providers/AuthProvider';
import { calculatePoints } from '@/utils/calculatePoints';

function nextWeekdayAt(hour: number, minute: number): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d;
}

export default function OnboardingPreview() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const pendingCommute = useAppStore((s) => s.pendingCommute);
  const setPendingCommute = useAppStore((s) => s.setPendingCommute);
  const [submitting, setSubmitting] = useState(false);

  const previewTime = useMemo(() => nextWeekdayAt(10, 15), []);
  const preview = calculatePoints(previewTime, 0);

  const finish = async () => {
    if (!pendingCommute) {
      Alert.alert('Missing commute', 'Please set your origin and destination first.');
      router.replace('/(onboarding)/commute');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.rpc('complete_onboarding', {
      p_origin_station_id: pendingCommute.originId,
      p_destination_station_id: pendingCommute.destinationId,
      p_notification_preferences: null,
    });
    setSubmitting(false);

    if (error) {
      Alert.alert('Could not finish onboarding', error.message);
      return;
    }

    setPendingCommute(null);
    await queryClient.invalidateQueries({ queryKey: ['profile', user?.id] });
    router.replace('/(tabs)');
  };

  const prettyTime = previewTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <Screen edges={['top', 'bottom']} backgroundColor="#F6F7F5" scroll>
      <View style={{ flex: 1, paddingHorizontal: 24, paddingVertical: 32, gap: 24 }}>
        <View className="gap-2">
          <Text className="text-dark text-2xl font-bold">You're all set</Text>
          <Text className="text-black/60 text-base">Here's what tomorrow's commute looks like.</Text>
        </View>

        <Card>
          <View className="flex-row items-center gap-3">
            <View className="w-12 h-12 rounded-full bg-gold/20 items-center justify-center">
              <Sparkles color="#D4A309" size={24} />
            </View>
            <View className="flex-1">
              <Text className="text-black/50 text-xs uppercase tracking-wider">Sample journey</Text>
              <Text className="text-dark text-xl font-bold">
                {preview.isPeak
                  ? `Travelling at ${prettyTime} — peak, no points`
                  : `Tomorrow at ${prettyTime} earns you ${preview.totalPoints} points`}
              </Text>
              <Text className="text-black/60 text-sm mt-1">
                {preview.timeMultiplier}× time · {preview.streakMultiplier}× streak (builds as you ride)
              </Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text className="text-dark font-semibold">🎁 Welcome bonus</Text>
          <Text className="text-black/60 text-sm mt-1">
            Finish onboarding and we'll drop 100 Perk Points into your balance right away.
          </Text>
        </Card>

        <View className="mt-auto">
          <Button fullWidth loading={submitting} onPress={finish}>
            Start earning
          </Button>
        </View>
      </View>
    </Screen>
  );
}
