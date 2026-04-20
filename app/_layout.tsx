import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { configureGoogleSignIn } from '@/services/auth';
import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { useProfile } from '@/hooks/useProfile';
import '../global.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 2,
    },
  },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const { data: profile, isPending: profilePending } = useProfile();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const first = segments[0] as string | undefined;
    const inAuthGroup = first === '(auth)';
    const inOnboardingGroup = first === '(onboarding)';

    if (!session && !inAuthGroup) {
      router.replace('/welcome');
      return;
    }
    if (session && inAuthGroup) {
      router.replace('/(tabs)');
      return;
    }
    // Only evaluate onboarding once the profile query has resolved.
    if (session && !profilePending && profile && !profile.onboarding_completed_at && !inOnboardingGroup) {
      router.replace('/(onboarding)/welcome');
      return;
    }
    if (session && profile?.onboarding_completed_at && inOnboardingGroup) {
      router.replace('/(tabs)');
    }
  }, [session, loading, segments, router, profile, profilePending]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00A54F' }}>
        <ActivityIndicator color="#FFFFFF" size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const [, setGoogleConfigured] = useState(false);

  useEffect(() => {
    configureGoogleSignIn().then(setGoogleConfigured).catch(() => setGoogleConfigured(false));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <AuthGate>
              <StatusBar style="auto" />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(onboarding)" />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="(stack)" />
              </Stack>
            </AuthGate>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
