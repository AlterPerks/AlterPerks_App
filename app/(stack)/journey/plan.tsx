import { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/layout/Screen';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StationPicker } from '@/components/forms/StationPicker';
import { useProfile } from '@/hooks/useProfile';
import { calculatePoints } from '@/utils/calculatePoints';
import type { Station } from '@/types/database';

export default function PlanJourney() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const [origin, setOrigin] = useState<Station | null>(null);
  const [destination, setDestination] = useState<Station | null>(null);
  const [departureIso, setDepartureIso] = useState(() =>
    new Date().toISOString().slice(0, 16),
  );

  const preview = (() => {
    const d = new Date(departureIso);
    if (Number.isNaN(d.valueOf())) return null;
    return calculatePoints(d, profile?.current_streak ?? 0);
  })();

  const sameStation = origin && destination && origin.id === destination.id;
  const canCommit = !!origin && !!destination && !sameStation && preview !== null;

  return (
    <Screen scroll edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View className="px-6 py-4 gap-5">
          <Text className="text-dark text-xl font-bold">Where and when?</Text>

          <View className="gap-4">
            <StationPicker
              label="From"
              placeholder="e.g. Oval"
              value={origin}
              onChange={setOrigin}
            />
            <StationPicker
              label="To"
              placeholder="e.g. Bank"
              value={destination}
              onChange={setDestination}
            />
            <Input
              label="Departure (YYYY-MM-DDTHH:MM)"
              placeholder="2026-04-19T10:15"
              value={departureIso}
              onChangeText={setDepartureIso}
              autoCapitalize="none"
            />

            {sameStation ? (
              <Text className="text-error text-xs">
                Origin and destination must be different stations.
              </Text>
            ) : null}
          </View>

          {preview && (
            <Card>
              <Text className="text-black/50 text-xs uppercase tracking-wider">
                Estimated points
              </Text>
              <Text className="text-dark text-3xl font-bold mt-1">
                {preview.totalPoints}
              </Text>
              <Text className="text-black/60 text-sm mt-1">
                {preview.isPeak
                  ? 'Peak — move by 30 min to earn points.'
                  : `${preview.timeMultiplier}× time · ${preview.streakMultiplier}× streak`}
              </Text>
            </Card>
          )}

          <Button
            fullWidth
            disabled={!canCommit}
            onPress={() =>
              router.push({
                pathname: '/(stack)/journey/commit',
                params: {
                  originId: origin!.id,
                  originName: origin!.name,
                  destinationId: destination!.id,
                  destinationName: destination!.name,
                  departureIso,
                },
              })
            }
          >
            Continue
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
