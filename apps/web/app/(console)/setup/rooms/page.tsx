'use client';

import { addRoomWithBeds } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { AddRoomsByFloor } from '@/components/AddRoomsByFloor';
import { NoBuilding } from '@/components/NoBuilding';
import Link from 'next/link';
import { rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { useMutation } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import styles from '../../form-page.module.css';

export default function SetupRoomsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { building, loading } = useBuilding();
  const buildingId = params.get('buildingId') || building?.id || '';
  const fromTenant = params.get('from') === 'tenant';
  const [roomName, setRoomName] = useState('');
  const [beds, setBeds] = useState('2');
  const [added, setAdded] = useState(0);

  const mutate = useMutation({
    mutationFn: () => addRoomWithBeds(buildingId, roomName, Number(beds)),
    onSuccess: async () => {
      setRoomName('');
      setAdded((n) => n + 1);
      toast.success('Room added.');
      // The dashboard also counts beds; without this it keeps saying "Add rooms and beds".
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) }),
        queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
      ]);
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not add room')),
  });

  if (!buildingId) return loading ? null : <NoBuilding />;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>{fromTenant ? 'Rooms & beds' : 'Setup · Step 2 of 3'}</p>
        <h1 className={styles.title}>{fromTenant ? 'Add a room' : 'Add rooms & beds'}</h1>
        <p className={styles.description}>
          {fromTenant
            ? 'Add a room to this PG, then assign your tenant to an empty bed.'
            : 'Add every room once. Next you add the tenants staying in them — that is when rent tracking starts.'}
        </p>
      </header>

      <div className={styles.card}>
        <div className={styles.form}>
          <Field
            label="Room name"
            value={roomName}
            onChange={setRoomName}
            placeholder="101"
            hint="Use the name on the door, for example 101, G-01 or 1A."
          />
          <Field
            label="Beds in this room"
            value={beds}
            onChange={setBeds}
            type="number"
            hint="How many people share this room. 1 = single, 2 = double. Maximum 8."
          />
          <Button
            label={mutate.isPending ? 'Adding…' : 'Add room'}
            disabled={!roomName.trim() || !(Number(beds) >= 1 && Number(beds) <= 8) || mutate.isPending}
            onClick={() => mutate.mutate()}
          />
          {!roomName.trim() ? <p className="small">Type a room name to add it.</p> : null}
          {added > 0 ? (
            <p className="small">{added} room{added === 1 ? '' : 's'} added — ready for tenants.</p>
          ) : null}
          <Button
            label={fromTenant ? 'Continue to add tenant →' : 'Next: add your tenants →'}
            variant="secondary"
            disabled={added === 0}
            onClick={() => router.replace(fromTenant ? '/tenant/new' : '/tenant/many')}
          />
          {added > 0 ? (
            <p className="small">
              Typed something wrong? You can rename rooms and change beds later on the{' '}
              <Link href="/beds" style={{ color: 'var(--ochre-deep)', fontWeight: 600 }}>Beds page</Link>.
            </p>
          ) : null}
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.form}>
          <p className={styles.sectionLabel}>Or add every floor at once</p>
          <AddRoomsByFloor buildingId={buildingId} onAdded={(n) => setAdded((prev) => prev + n)} />
        </div>
      </div>
    </div>
  );
}
