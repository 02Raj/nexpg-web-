'use client';

import { fetchOccupancy, setMoveOut, transferTenant } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { inrExact, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import s from './payments.module.css';

/** Move an active tenant to an empty bed in the same property (keeps bills & history). */
export function TransferDialog({
  tenantId,
  tenantName,
  buildingId,
  currentBedId,
  currentRent,
  canChangeRent,
  onClose,
  onDone,
}: {
  tenantId: string;
  tenantName: string;
  buildingId: string;
  currentBedId: string;
  currentRent: number;
  canChangeRent: boolean;
  onClose: () => void;
  onDone: () => void | Promise<unknown>;
}) {
  const beds = useQuery({ queryKey: ['occupancy', buildingId], queryFn: () => fetchOccupancy(buildingId) });
  const [bedId, setBedId] = useState<string | null>(null);
  const [rent, setRent] = useState(String(currentRent));

  const empty = (beds.data ?? []).filter((b) => b.status === 'empty' && b.id !== currentBedId);
  const rooms = new Map<string, typeof empty>();
  for (const b of empty) rooms.set(b.room_name, [...(rooms.get(b.room_name) ?? []), b]);

  const rentValue = Number(rent);
  const rentChanged = canChangeRent && Number.isFinite(rentValue) && rentValue > 0 && rentValue !== currentRent;

  const save = useMutation({
    mutationFn: () => transferTenant(tenantId, bedId!, rentChanged ? rentValue : null),
    onSuccess: async () => {
      const target = empty.find((b) => b.id === bedId);
      toast.success(`${tenantName.split(' ')[0]} moved to ${target ? `${target.room_name} · Bed ${target.label}` : 'the new bed'}.`);
      await onDone();
      onClose();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not change bed')),
  });

  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="move-title" onClick={onClose}>
      <div className={s.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={s.head}>
          <div>
            <p className={s.kicker}>Room / bed transfer</p>
            <h3 id="move-title" className={s.title}>
              Move {tenantName} to…
            </h3>
          </div>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {beds.isLoading ? (
          <p className={s.hint}>Loading beds…</p>
        ) : empty.length === 0 ? (
          <p className={s.error}>No empty beds in this property right now. Add a room or free up a bed first.</p>
        ) : (
          <div className={s.bedPick}>
            {[...rooms.entries()].map(([room, list]) => (
              <div key={room} className={s.bedRoom}>
                <span>{room}</span>
                <div>
                  {list.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`${s.bedOpt} ${bedId === b.id ? s.bedOptOn : ''}`}
                      onClick={() => setBedId(b.id)}
                      aria-pressed={bedId === b.id}
                    >
                      Bed {b.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {canChangeRent ? (
          <>
            <label className={s.label} htmlFor="move-rent">
              Monthly rent on the new bed (₹)
            </label>
            <input
              id="move-rent"
              className={s.input}
              inputMode="numeric"
              value={rent}
              onChange={(e) => setRent(e.target.value.replace(/\D/g, ''))}
            />
            <p className={s.hint} style={{ color: 'var(--ink-muted)' }}>
              {rentChanged
                ? `Rent changes from ${inrExact(currentRent)} to ${inrExact(rentValue)} from next month's bill.`
                : 'Same rent. Bills already raised are not changed.'}
            </p>
          </>
        ) : null}

        <div className={s.actions}>
          <Button label="Cancel" variant="secondary" onClick={onClose} />
          <Button
            label={save.isPending ? 'Moving…' : 'Move tenant'}
            variant="primary"
            disabled={!bedId || save.isPending}
            onClick={() => save.mutate()}
          />
        </div>
      </div>
    </div>
  );
}

/** Set or clear the planned move-out date (notice period). */
export function MoveOutDialog({
  tenantId,
  tenantName,
  current,
  onClose,
  onDone,
}: {
  tenantId: string;
  tenantName: string;
  current: string | null | undefined;
  onClose: () => void;
  onDone: () => void | Promise<unknown>;
}) {
  const in30 = (() => {
    const d = new Date(`${todayIST()}T00:00:00+05:30`);
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  })();
  const [date, setDate] = useState(current ?? in30);

  const save = useMutation({
    mutationFn: (value: string | null) => setMoveOut(tenantId, value),
    onSuccess: async (_d, value) => {
      toast.success(value ? `Move-out set for ${prettyDate(value)}.` : 'Move-out notice cancelled.');
      await onDone();
      onClose();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save move-out date')),
  });

  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="mo-title" onClick={onClose}>
      <div className={s.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={s.head}>
          <div>
            <p className={s.kicker}>Notice period</p>
            <h3 id="mo-title" className={s.title}>
              When is {tenantName.split(' ')[0]} leaving?
            </h3>
          </div>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <p className={s.hint} style={{ color: 'var(--ink-muted)', marginTop: 0 }}>
          The bed shows as “Leaving soon” on the bed map and dashboard, so you can line up the next tenant. Check the
          tenant out on the day they actually leave.
        </p>
        <label className={s.label} htmlFor="mo-date">
          Planned move-out date
        </label>
        <input
          id="mo-date"
          type="date"
          className={s.input}
          value={date}
          min={todayIST()}
          onChange={(e) => setDate(e.target.value)}
        />
        <div className={s.actions}>
          {current ? (
            <Button label="Cancel notice" variant="secondary" onClick={() => save.mutate(null)} disabled={save.isPending} />
          ) : null}
          <Button label="Close" variant="secondary" onClick={onClose} />
          <Button
            label={save.isPending ? 'Saving…' : 'Save date'}
            variant="primary"
            disabled={!date || save.isPending}
            onClick={() => save.mutate(date)}
          />
        </div>
      </div>
    </div>
  );
}
