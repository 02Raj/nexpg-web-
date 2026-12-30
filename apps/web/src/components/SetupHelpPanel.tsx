'use client';

import { fetchMySetupHelp, requestSetupHelp } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { isIndianMobile, normalizeIndianMobile } from '@nexpg/shared/setup';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

/**
 * Most owners stop when they have to type every tenant from their register. Offer to do it for
 * them: they leave a WhatsApp number, the team messages them and adds the tenants from a photo.
 */
export function SetupHelpPanel() {
  const mine = useQuery({ queryKey: ['my-setup-help'], queryFn: fetchMySetupHelp });
  const [phone, setPhone] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (mine.data?.phone && !phone) setPhone(mine.data.phone);
  }, [mine.data?.phone]);

  const ask = useMutation({
    mutationFn: () => requestSetupHelp(phone),
    onSuccess: () => {
      setDone(true);
      toast.success('Done. We will message you on WhatsApp.');
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save your number. Try again.')),
  });

  const asked = done || Boolean(mine.data?.requestedAt);
  const valid = isIndianMobile(phone);

  return (
    <section className="panel">
      <h2 className="panelTitle">Short on time? We’ll add your tenants for you — free</h2>
      {asked ? (
        <p className="panelMuted">
          Thanks! We’ll message you on WhatsApp at <strong>+91 {phone || mine.data?.phone}</strong>. Send us a photo of your
          register or your Excel sheet there, and we’ll add your tenants. You only check and confirm.
        </p>
      ) : (
        <>
          <p className="panelMuted">
            Leave your WhatsApp number. We’ll message you, you send a photo of your register or Excel sheet, and we add
            your tenants. Usually within a day.
          </p>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', maxWidth: 520 }}>
            <div style={{ flex: '1 1 220px' }}>
              <Field
                label="Your WhatsApp number"
                value={phone}
                inputMode="tel"
                placeholder="9876543210"
                onChange={(v) => setPhone(normalizeIndianMobile(v))}
                error={phone && !valid ? 'Enter a valid 10-digit mobile number.' : null}
              />
            </div>
            <Button
              label={ask.isPending ? 'Saving…' : 'Yes, help me set up'}
              disabled={!valid || ask.isPending}
              onClick={() => ask.mutate()}
            />
          </div>
        </>
      )}
    </section>
  );
}
