import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { LoadingState } from '@/components/LoadingState';
import { Screen } from '@/components/Screen';
import { BuildingProvider, useBuilding } from '@/providers/BuildingProvider';
import { colors } from '@/theme/tokens';
import { onboardingGate } from '@nexpg/shared/setup';
import { Redirect, Stack, useSegments } from 'expo-router';
import type { ReactNode } from 'react';

function AppGate({ children }: { children: ReactNode }) {
  const { buildings, loading, loadFailed, retry } = useBuilding();
  const segs = useSegments() as string[];

  if (loading) return <LoadingState label="Loading your PGs" />;

  // A failed request also looks like "no PG"; onboarding would then create a duplicate property.
  if (loadFailed) {
    return (
      <Screen>
        <ErrorText message="Could not load your PG. Your data is safe. Check your internet connection and try again." />
        <Button label="Try again" onPress={retry} />
      </Screen>
    );
  }

  // Decided from the PGs on the account, never from a flag on this phone: owners who set up on the
  // website and invited caretakers already have one, and a stale flag used to loop onboarding.
  const gate = onboardingGate({
    buildingCount: buildings.length,
    inOnboarding: segs.includes('onboarding'),
    inSetup: segs.includes('setup'),
  });
  if (gate === 'onboarding') return <Redirect href="/(app)/onboarding" />;

  return <>{children}</>;
}

export default function AppLayout() {
  return (
    <BuildingProvider>
      <AppGate>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.paper },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          <Stack.Screen name="tenant/new" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="tenant/[id]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="setup/building" />
          <Stack.Screen name="setup/rooms" />
          <Stack.Screen name="feedback" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="tickets" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="guests" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="expenses" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="team" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="late-fees" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="enquiries" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="staff" options={{ animation: 'slide_from_right' }} />
        </Stack>
      </AppGate>
    </BuildingProvider>
  );
}
