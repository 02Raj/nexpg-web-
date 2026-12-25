import { ConfigGate } from '@/components/ConfigGate';
import { APP_DISPLAY_NAME } from '@/lib/brand';
import { LoadingState } from '@/components/LoadingState';
import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';
import { queryClient } from '@/lib/query';
import { IssueTracker } from '@/components/IssueTracker';
import { AuthProvider, useAuth } from '@/providers/AuthProvider';
import { colors } from '@/theme/tokens';
import {
  Fraunces_600SemiBold,
  Fraunces_600SemiBold_Italic,
} from '@expo-google-fonts/fraunces';
import {
  IBMPlexMono_500Medium,
  IBMPlexMono_600SemiBold,
} from '@expo-google-fonts/ibm-plex-mono';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';

SplashScreen.preventAutoHideAsync();

function Gate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!session?.user.id || Platform.OS === 'web') return;
    const platform = Platform.OS;
    if (platform !== 'android' && platform !== 'ios') return;
    const record = () => {
      if (AppState.currentState === 'active') {
        // Usage is aggregated by owner and India day; failures must not block the app.
        void supabase.rpc('rpc_record_mobile_usage', { p_platform: platform });
      }
    };
    record();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') record(); });
    const interval = setInterval(record, 5 * 60_000);
    return () => { sub.remove(); clearInterval(interval); };
  }, [session?.user.id]);

  useEffect(() => {
    if (loading || !env.isConfigured) return;
    const isAuthCallback = segments[0] === 'auth';
    if (isAuthCallback) return;

    const inAuth = segments[0] === '(auth)';
    if (!session && !inAuth) {
      router.replace('/(auth)/login');
    } else if (session && inAuth) {
      router.replace('/(app)/(tabs)');
    }
  }, [session, loading, segments, router]);

  if (!env.isConfigured) return <ConfigGate />;
  if (loading) return <LoadingState label={`Opening ${APP_DISPLAY_NAME}`} />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
      <Stack.Screen name="auth/callback" />
      <Stack.Screen name="auth/reset-password" />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_600SemiBold_Italic,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.paper }}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <IssueTracker />
            <StatusBar style="dark" />
            <Gate />
          </AuthProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
