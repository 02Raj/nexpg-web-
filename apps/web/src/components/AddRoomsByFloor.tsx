'use client';

import { addRoomWithBeds, fetchOccupancy } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { floorRoomNames } from '@/lib/rooms';
import { toast } from '@/lib/toast';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

/** Create a whole building at once: floors 1–3 × 6 rooms = 101–106, 201–206, 301–306. */
export function AddRoomsByFloor({ buildingId, onAdded }: { buildingId: string; onAdded: (count: number) => void }) {
  const [first, setFirst] = useState('1');
  const [last, setLast] = useState('1');
  const [perFloor, setPerFloor] = useState('');
  const [beds, setBeds] = useState('2');
  const [progress, setProgress] = useState<string | null>(null);

  const occ = useQuery({ queryKey: keys.occupancy(buildingId), queryFn: () => fetchOccupancy(buildingId) });
  const existing = new Set((occ.data ?? []).map((b) => b.room_name.trim().toLowerCase()));

  const names = floorRoomNames(Number(first), Number(last), Number(perFloor));
  const fresh = names.filter((n) => !existing.has(n.toLowerCase()));
  const bedCount = Number(beds);
  const bedsValid = Number.isInteger(bedCount) && bedCount >= 1 && bedCount <= 8;

  const create = async () => {
    let added = 0;
    try {
      for (const name of fresh) {
        setProgress(`Adding room ${name} (${added + 1} of ${fresh.length})…`);
        await addRoomWithBeds(buildingId, name, bedCount);
        added += 1;
      }
      toast.success(`${added} rooms added.`);
    } catch (err) {
      toast.error(rpcMessage(err, `Stopped after ${added} rooms`));
    } finally {
      setProgress(null);
      if (added) onAdded(added);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) }),
        queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
      ]);
    }
  };

  const preview =
    names.length === 0
      ? 'Fill floors and rooms per floor to see the room numbers.'
      : `${names.slice(0, 4).join(', ')}${names.length > 4 ? ` … ${names[names.length - 1]}` : ''} · ${names.length} rooms, ${
          names.length * (bedsValid ? bedCount : 0)
        } beds${fresh.length < names.length ? ` (${names.length - fresh.length} already exist and are skipped)` : ''}`;

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 12 }}>
        <Field label="From floor" type="number" inputMode="numeric" value={first} onChange={setFirst} hint="0 = ground floor" />
        <Field label="To floor" type="number" inputMode="numeric" value={last} onChange={setLast} />
        <Field label="Rooms on each floor" type="number" inputMode="numeric" value={perFloor} onChange={setPerFloor} placeholder="6" />
        <Field label="Beds in each room" type="number" inputMode="numeric" value={beds} onChange={setBeds} hint="1 to 8" />
      </div>
      <p className="small" role="status">
        {progress ?? preview}
      </p>
      <Button
        label={progress ? 'Adding…' : fresh.length ? `Add ${fresh.length} rooms` : 'Add rooms'}
        disabled={Boolean(progress) || fresh.length === 0 || !bedsValid}
        onClick={() => void create()}
      />
      <p className="small">Different beds in some rooms? Add them all here, then change those rooms on the Beds page.</p>
    </div>
  );
}
