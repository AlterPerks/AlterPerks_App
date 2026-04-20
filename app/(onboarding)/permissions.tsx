import { useState } from 'react';
import { View, Text, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, MapPin } from 'lucide-react-native';
import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
import { Screen } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

async function requestNotifications(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

async function requestLocation(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export default function OnboardingPermissions() {
  const router = useRouter();
  const [notifGranted, setNotifGranted] = useState<boolean | null>(null);
  const [locGranted, setLocGranted] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const askAll = async () => {
    setBusy(true);
    const notif = await requestNotifications();
    const loc = await requestLocation();
    setNotifGranted(notif);
    setLocGranted(loc);
    setBusy(false);
    if (!notif && Platform.OS !== 'web') {
      Alert.alert('Notifications off', 'You can still use AlterPerks. Turn them on later in your device settings.');
    }
  };

  return (
    <Screen edges={['top', 'bottom']} backgroundColor="#F6F7F5" scroll>
      <View style={{ flex: 1, paddingHorizontal: 24, paddingVertical: 32, gap: 24 }}>
        <View className="gap-2">
          <Text className="text-dark text-2xl font-bold">A couple of permissions</Text>
          <Text className="text-black/60 text-base">
            We only use these to make the commute rewarding — never for ads or anything weird.
          </Text>
        </View>

        <View className="gap-3">
          <Card>
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-full bg-primary-light items-center justify-center">
                <Bell color="#00A54F" size={20} />
              </View>
              <View className="flex-1">
                <Text className="text-dark font-semibold">Notifications</Text>
                <Text className="text-black/60 text-xs">Streak alerts and reward drops.</Text>
              </View>
              {notifGranted !== null && (
                <Text className={notifGranted ? 'text-primary font-semibold' : 'text-black/50'}>
                  {notifGranted ? 'Granted' : 'Skipped'}
                </Text>
              )}
            </View>
          </Card>

          <Card>
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-full bg-primary-light items-center justify-center">
                <MapPin color="#00A54F" size={20} />
              </View>
              <View className="flex-1">
                <Text className="text-dark font-semibold">Location</Text>
                <Text className="text-black/60 text-xs">Auto-verify journeys when you tap in/out.</Text>
              </View>
              {locGranted !== null && (
                <Text className={locGranted ? 'text-primary font-semibold' : 'text-black/50'}>
                  {locGranted ? 'Granted' : 'Skipped'}
                </Text>
              )}
            </View>
          </Card>
        </View>

        <View className="gap-3 mt-auto">
          <Button fullWidth loading={busy} onPress={askAll}>
            {notifGranted === null ? 'Allow access' : 'Ask again'}
          </Button>
          <Button fullWidth variant="ghost" onPress={() => router.push('/(onboarding)/commute')}>
            Continue
          </Button>
        </View>
      </View>
    </Screen>
  );
}
