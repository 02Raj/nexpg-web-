import { addRoomWithBeds } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { OnboardingShell } from '@/components/OnboardingShell';
import { rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { type } from '@/theme/type';
import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

const MAX_ROOMS = 60;

export default function OnboardingRoomsScreen() {
  const router = useRouter();
  const { building } = useBuilding();
  const { buildingId: paramId } = useLocalSearchParams<{ buildingId?: string }>();
  const buildingId = paramId ?? building?.id ?? '';

  useEffect(() => {
    if (!buildingId) {
      router.replace('/(app)/onboarding/property');
    }
  }, [buildingId, router]);

  const [first, setFirst] = useState('101');
  const [count, setCount] = useState('5');
  const [beds, setBeds] = useState('2');
  const [added, setAdded] = useState(0);

  const rooms = Math.floor(Number(count) || 0);
  const start = Math.floor(Number(first) || 0);
  const perRoom = Math.floor(Number(beds) || 0);
  const valid = rooms >= 1 && rooms <= MAX_ROOMS && start >= 1 && perRoom >= 1 && perRoom <= 8;

  const mutate = useMutation({
    mutationFn: async () => {
      for (let i = 0; i < rooms; i += 1) {
        await addRoomWithBeds(buildingId, String(start + i), perRoom);
        setAdded((n) => n + 1);
        // If a later room fails, retrying continues from here instead of repeating saved rooms.
        setFirst(String(start + i + 1));
        setCount(String(rooms - i - 1));
      }
    },
    onSuccess: () => setCount('1'),
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) });
      await queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
      await queryClient.invalidateQueries({ queryKey: keys.buildings });
    },
  });

  const goNext = () => {
    router.replace('/(app)/onboarding/done');
  };

  return (
    <OnboardingShell
      step={3}
      title="Add all your rooms"
      subtitle="Create rooms with the same sharing together. Different sizes? Add them in a second batch."
      onSkip={added === 0 ? () => router.replace('/(app)/(tabs)') : undefined}
      skipLabel="Skip for now"
    >
      {added > 0 ? (
        <Text style={[type.small, { marginBottom: 12 }]}>
          {added} room{added === 1 ? '' : 's'} added.
        </Text>
      ) : null}
      <Field label="Number of rooms" keyboardType="number-pad" value={count} onChangeText={setCount} hint={`Up to ${MAX_ROOMS}`} />
      <View style={{ height: 12 }} />
      <Field label="Beds per room" keyboardType="number-pad" value={beds} onChangeText={setBeds} hint="1 = single, 2 = double (up to 8)" />
      <View style={{ height: 12 }} />
      <Field label="First room number" keyboardType="number-pad" value={first} onChangeText={setFirst} placeholder="101" hint="Next rooms continue from here: 101, 102, 103…" />
      {valid && !mutate.isPending ? (
        <Text style={[type.small, { marginTop: 12 }]}>
          Rooms {start}
          {rooms > 1 ? `–${start + rooms - 1}` : ''} · {rooms * perRoom} beds
        </Text>
      ) : null}
      <View style={{ height: 16 }} />
      <ErrorText message={mutate.error ? rpcMessage(mutate.error) : null} />
      <Button
        label={mutate.isPending ? 'Creating rooms…' : added ? 'Add these rooms too' : 'Create rooms'}
        variant={added ? 'secondary' : 'primary'}
        onPress={() => mutate.mutate()}
        disabled={!buildingId || !valid || mutate.isPending}
      />
      <View style={{ height: 12 }} />
      {added > 0 ? <Button label="Continue to tenants" onPress={goNext} disabled={mutate.isPending} /> : null}
    </OnboardingShell>
  );
}
