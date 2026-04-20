import { Stack } from 'expo-router';

export default function StackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: '#1D1D1B',
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: '#F6F7F5' },
      }}
    >
      <Stack.Screen name="journey/plan"    options={{ title: 'Plan journey' }} />
      <Stack.Screen name="journey/commit"  options={{ title: 'Commit journey' }} />
      <Stack.Screen name="journey/active"  options={{ title: 'Active journey' }} />
      <Stack.Screen name="reward/[id]"     options={{ title: 'Reward' }} />
      <Stack.Screen name="redemption/[id]" options={{ title: 'Your code' }} />
      <Stack.Screen name="badges"          options={{ title: 'Badges' }} />
      <Stack.Screen name="history"         options={{ title: 'History' }} />
      <Stack.Screen name="settings/index"  options={{ title: 'Settings' }} />
      <Stack.Screen name="settings/notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="settings/commute" options={{ title: 'Commute' }} />
      <Stack.Screen name="settings/account" options={{ title: 'Account' }} />
    </Stack>
  );
}
