import { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { StationPicker } from '@/components/forms/StationPicker';
import type { Station } from '@/types/database';
import { useAppStore } from '@/stores/appStore';

export default function OnboardingCommute() {
  const router = useRouter();
  const [origin, setOrigin] = useState<Station | null>(null);
  const [destination, setDestination] = useState<Station | null>(null);
  const setPendingCommute = useAppStore((s) => s.setPendingCommute);

  const canContinue = origin && destination && origin.id !== destination.id;

  const onContinue = () => {
    if (!origin || !destination) return;
    if (origin.id === destination.id) {
      Alert.alert('Pick two different stations', 'Origin and destination must be different.');
      return;
    }
    setPendingCommute({ originId: origin.id, destinationId: destination.id });
    router.push('/(onboarding)/preview');
  };

  return (
    <Screen edges={['top', 'bottom']} backgroundColor="#F6F7F5" scroll>
      <View style={{ flex: 1, paddingHorizontal: 24, paddingVertical: 32, gap: 24 }}>
        <View className="gap-2">
          <Text className="text-dark text-2xl font-bold">Your usual commute</Text>
          <Text className="text-black/60 text-base">
            Set your default origin and destination. You can switch them any time from the Plan screen.
          </Text>
        </View>

        <View className="gap-4">
          <StationPicker label="From" placeholder="Home station" value={origin} onChange={setOrigin} />
          <StationPicker label="To" placeholder="Work station" value={destination} onChange={setDestination} />
        </View>

        <View className="mt-auto">
          <Button fullWidth disabled={!canContinue} onPress={onContinue}>
            Continue
          </Button>
        </View>
      </View>
    </Screen>
  );
}
