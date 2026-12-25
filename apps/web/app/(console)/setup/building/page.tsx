'use client';

import { createBuilding } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { LocationFields } from '@/components/LocationFields';
import { CITY_STATE_HINT } from '@/lib/locations';
import { rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import styles from '../setup.module.css';
import formStyles from '../../form-page.module.css';
import locationStyles from '@/components/location-fields.module.css';

export default function SetupBuildingPage() {
  const router = useRouter();
  const { selectBuilding } = useBuilding();
  const [name, setName] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [billing, setBilling] = useState('5');

  const mutate = useMutation({
    mutationFn: () =>
      createBuilding({
        name,
        city,
        state,
        address,
        billing_date: Number(billing),
      }),
    onSuccess: async (building) => {
      toast.success('Property saved.');
      selectBuilding(building.id);
      await queryClient.invalidateQueries({ queryKey: keys.buildings });
      router.replace(`/setup/rooms?buildingId=${building.id}`);
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save property')),
  });

  const day = Number(billing);
  const valid =
    name.trim().length >= 2 &&
    city.trim().length >= 2 &&
    state.trim().length >= 2 &&
    day >= 1 &&
    day <= 28;

  return (
    <div className={formStyles.page}>
      <header className={formStyles.header}>
        <p className={formStyles.kicker}>Setup · Step 1 of 2</p>
        <h1 className={formStyles.title}>Add your PG property</h1>
        <p className={formStyles.description}>
          Works across India — pick a popular city or type your own. Available in the web console and the Android app.
        </p>
      </header>

      <div className={formStyles.card}>
        <div className={formStyles.form}>
          <Field label="PG name" value={name} onChange={setName} placeholder="Sunrise PG for Girls" hint="This name appears on bills and the dashboard." />
          <LocationFields
            state={state}
            city={city}
            address={address}
            onStateChange={setState}
            onCityChange={(v) => {
              setCity(v);
              const hint = CITY_STATE_HINT[v];
              if (hint) setState(hint);
            }}
            onAddressChange={setAddress}
          />
          <label className={locationStyles.block}>
            <span className={locationStyles.label}>Rent due day</span>
            <select className={locationStyles.select} value={billing} onChange={(e) => setBilling(e.target.value)}>
              {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((d) => (
                <option key={d} value={d}>
                  {d}
                  {d === '1' || d === '21' ? 'st' : d === '2' || d === '22' ? 'nd' : d === '3' || d === '23' ? 'rd' : 'th'} of every month
                </option>
              ))}
            </select>
            <span className={locationStyles.hint}>Monthly bills are created on this day. You can change it later.</span>
          </label>
          <Button
            label={mutate.isPending ? 'Saving…' : 'Continue to rooms →'}
            disabled={!valid || mutate.isPending}
            onClick={() => mutate.mutate()}
          />
          {!valid ? <p className="small">Enter the PG name, city and state to continue.</p> : null}
        </div>
      </div>
    </div>
  );
}
