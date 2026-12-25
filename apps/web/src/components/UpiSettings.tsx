'use client';

import { updateBuildingUpi } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import type { Building } from '@/types/database';
import { normaliseUpiId } from '@nexpg/shared/money-docs';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

/** Where tenants pay rent by UPI. Once set, WhatsApp rent reminders carry a pay link for the bill. */
export function UpiSettings({ building }: { building: Building }) {
  const [upi, setUpi] = useState(building.upi_id ?? '');
  const [payee, setPayee] = useState(building.upi_payee_name ?? '');

  useEffect(() => {
    setUpi(building.upi_id ?? '');
    setPayee(building.upi_payee_name ?? '');
  }, [building.id, building.upi_id, building.upi_payee_name]);

  const cleaned = upi.trim() ? normaliseUpiId(upi) : null;
  const invalid = upi.trim() !== '' && !cleaned;

  const save = useMutation({
    mutationFn: () => updateBuildingUpi(building.id, cleaned, cleaned ? payee.trim().slice(0, 80) || null : null),
    onSuccess: () => {
      toast.success(cleaned ? 'UPI saved. Rent reminders now include a pay link.' : 'UPI removed from reminders.');
      queryClient.invalidateQueries({ queryKey: keys.buildings });
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save UPI details')),
  });

  return (
    <section className="panel">
      <h2 className="panelTitle">Rent by UPI</h2>
      <p className="panelMuted">
        Add the UPI ID tenants should pay. Every WhatsApp rent reminder then carries a link that opens their UPI app with the amount
        filled in. Money goes straight to you; you still mark the bill paid.
      </p>
      <Field
        label="UPI ID"
        value={upi}
        onChange={setUpi}
        placeholder="yourname@okaxis"
        autoComplete="off"
        hint="Copy this from GPay, PhonePe or Paytm. Example: yourname@okaxis"
        error={invalid ? 'Enter a UPI ID like name@bank' : null}
      />
      <Field
        label="Name tenants see"
        value={payee}
        onChange={setPayee}
        placeholder={building.name}
        maxLength={80}
        optional
        hint="Defaults to your PG name"
      />
      <Button
        label={save.isPending ? 'Saving…' : 'Save UPI'}
        variant="ghost"
        onClick={() => save.mutate()}
        disabled={invalid || save.isPending}
      />
    </section>
  );
}
