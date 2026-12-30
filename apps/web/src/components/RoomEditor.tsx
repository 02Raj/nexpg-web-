'use client';

import { deleteRoom, renameRoom, setRoomBeds } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { roomsFromBeds, type RoomSummary } from '@/lib/rooms';
import { toast } from '@/lib/toast';
import type { OccupancyCell } from '@/types/database';
import { useState } from 'react';

const input: React.CSSProperties = {
  padding: '8px 10px',
  border: '1px solid var(--line, #ddd)',
  borderRadius: 8,
  font: 'inherit',
  background: 'var(--surface, #fff)',
};

/** Rename a room, change its bed count, or remove an empty room. */
export function RoomEditor({ buildingId, beds }: { buildingId: string; beds: OccupancyCell[] }) {
  const rooms = roomsFromBeds(beds);
  return (
    <section className="panel">
      <h2 className="panelTitle">Edit rooms</h2>
      <p className="panelMuted">
        Change a room number or how many beds it has. You can remove beds and rooms that are empty and never had a tenant.
      </p>
      <div style={{ display: 'grid', gap: 10 }}>
        {rooms.map((room) => (
          <RoomRow key={room.id} room={room} buildingId={buildingId} />
        ))}
      </div>
    </section>
  );
}

function RoomRow({ room, buildingId }: { room: RoomSummary; buildingId: string }) {
  const [name, setName] = useState(room.name);
  const [count, setCount] = useState(String(room.beds));
  const [busy, setBusy] = useState(false);

  const nameChanged = name.trim() !== room.name && name.trim().length > 0;
  const bedCount = Number(count);
  const countValid = Number.isInteger(bedCount) && bedCount >= 1 && bedCount <= 8;
  const countChanged = countValid && bedCount !== room.beds;
  const tooFew = countValid && bedCount < room.occupied;

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
    ]);

  const save = async () => {
    setBusy(true);
    try {
      if (nameChanged) await renameRoom(room.id, name.trim());
      if (countChanged) await setRoomBeds(room.id, bedCount);
      toast.success(`Room ${name.trim()} saved.`);
      await refresh();
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not save this room'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Remove room ${room.name} and its ${room.beds} bed${room.beds === 1 ? '' : 's'}?`)) return;
    setBusy(true);
    try {
      await deleteRoom(room.id);
      toast.success(`Room ${room.name} removed.`);
      await refresh();
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not remove this room'));
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
      <label style={{ display: 'grid', gap: 2 }}>
        <span className="small">Room</span>
        <input
          aria-label={`Room name for ${room.name}`}
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          style={{ ...input, width: 110 }}
        />
      </label>
      <label style={{ display: 'grid', gap: 2 }}>
        <span className="small">Beds</span>
        <input
          aria-label={`Beds in ${room.name}`}
          type="number"
          inputMode="numeric"
          min={1}
          max={8}
          value={count}
          onChange={(e) => setCount(e.target.value)}
          style={{ ...input, width: 70 }}
        />
      </label>
      <span className="small" style={{ alignSelf: 'flex-end', paddingBottom: 10, minWidth: 90 }}>
        {room.occupied} occupied
      </span>
      <div style={{ display: 'flex', gap: 8, alignSelf: 'flex-end' }}>
        <Button
          label={busy ? 'Saving…' : 'Save'}
          disabled={busy || (!nameChanged && !countChanged) || !countValid || tooFew}
          onClick={() => void save()}
        />
        {room.occupied === 0 ? (
          <Button label="Remove" variant="ghost" disabled={busy} onClick={() => void remove()} />
        ) : null}
      </div>
      {tooFew ? (
        <span className="small" style={{ color: 'var(--red)', flexBasis: '100%' }}>
          {room.occupied} tenant{room.occupied === 1 ? ' lives' : 's live'} here. Move or vacate them before removing their bed.
        </span>
      ) : !countValid && count !== '' ? (
        <span className="small" style={{ color: 'var(--red)', flexBasis: '100%' }}>
          Beds must be 1 to 8.
        </span>
      ) : null}
    </div>
  );
}
