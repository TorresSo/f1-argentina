import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SystemUI from 'expo-system-ui';
import { colors } from '@/theme';
import { useUserStore } from '@/store/user.store';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { setUser as telemetrySetUser } from '@/utils/telemetry';

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 2,
      refetchOnReconnect: true,
    },
  },
});

AppState.addEventListener('change', (status: AppStateStatus) => {
  focusManager.setFocused(status === 'active');
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const user = useUserStore((s) => s.user);
  const isHydrated = useUserStore((s) => s.isHydrated);

  useEffect(() => {
    if (!isHydrated) return;
    telemetrySetUser(user);
    const inOnboarding = segments[0] === 'onboarding';
    if (!user && !inOnboarding) router.replace('/onboarding');
    if (user && inOnboarding) router.replace('/(tabs)');
  }, [user, isHydrated, segments, router]);

  if (!isHydrated) return null;
  return <>{children}</>;
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).finally(() => setReady(true));
  }, []);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <ErrorBoundary>
        <QueryClientProvider client={client}>
          <StatusBar style="light" />
          <AuthGate>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.bg },
                animation: 'fade',
              }}
            >
              <Stack.Screen name="onboarding" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="race/[round]" options={{ presentation: 'card' }} />
              <Stack.Screen name="tournament/predict" options={{ presentation: 'card' }} />
              <Stack.Screen name="tournament/leaderboard" options={{ presentation: 'card' }} />
              <Stack.Screen name="tournament/profile" options={{ presentation: 'card' }} />
            </Stack>
          </AuthGate>
        </QueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
