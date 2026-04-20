import { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';
import { calculatePoints } from '@/utils/calculatePoints';
import { supabase } from '@/services/supabase';

export default function CommitJourney() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { originId, originName, destinationId, destinationName, departureIso } =
    useLocalSearchParams<{
      originId: string;
      originName: string;
      destinationId: string;
      destinationName: string;
      departureIso: string;
    }>();
  const [loading, setLoading] = useState(false);

  const departure = new Date(String(departureIso));
  const preview = calculatePoints(departure, profile?.current_streak ?? 0);

  const onCommit = async () => {
    if (!user) return;
    setLoading(true);

    const { error } = await supabase.from('journeys').insert({
      user_id: user.id,
      origin_station_id: originId,
      destination_station_id: destinationId,
      status: 'committed',
      committed_departure_time: departure.toISOString(),
      time_multiplier: preview.timeMultiplier,
      streak_multiplier: preview.streakMultiplier,
    });

    setLoading(false);

    if (error) {
      Alert.alert('Could not commit journey', error.message);
      return;
    }
    router.replace('/(stack)/journey/active');
  };

  return (
    <Screen edges={['bottom']}>
      <View className="px-6 py-4 gap-5">
        <Card>
          <Text className="text-black/50 text-xs uppercase tracking-wider">Journey</Text>
          <Text className="text-dark text-lg font-bold mt-1">
            {String(originName)} → {String(destinationName)}
          </Text>
          <Text className="text-black/60 text-sm mt-1">{departure.toLocaleString()}</Text>
        </Card>

        <Card>
          <Text className="text-black/50 text-xs uppercase tracking-wider">You'll earn</Text>
          <Text className="text-dark text-3xl font-bold mt-1">{preview.totalPoints}</Text>
          <Text className="text-black/60 text-sm mt-1">
            {preview.timeMultiplier}× time multiplier · {preview.streakMultiplier}× streak
          </Text>
        </Card>

        <Button fullWidth loading={loading} onPress={onCommit}>
          Commit to this journey
        </Button>
      </View>
    </Screen>
  );
}
