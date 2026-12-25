'use client';

import { addRoomWithBeds, createBuilding } from '@/api/nexpg';
import { Field } from '@/components/Field';
import { rpcMessage } from '@/lib/format';
import { recordFlow, setIssueContext } from '@/lib/issue-log';
import { CITY_STATE_HINT, INDIAN_STATES, POPULAR_PG_CITIES } from '@/lib/locations';
import { keys, queryClient } from '@/lib/query';
import { getSupabase } from '@/lib/supabase/client';
import { toast } from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import { useBuilding } from '@/providers/BuildingProvider';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import s from './first-property.module.css';

type Step = 'property' | 'rooms' | 'done';

const MAX_ROOMS = 60;
const MAX_BEDS = 8;

/**
 * First-run setup for owners with no PG yet — shown right after sign-in, whether the
 * account came from Google (no PG name collected) or email signup (PG name prefilled).
 * Two short steps: property basics, then bulk-create rooms. Replaces the old redirect
 * to the full-page /setup/building wizard, which stays available for adding more PGs.
 */
export function FirstPropertyDialog({ onFinished }: { onFinished: () => void }) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { selectBuilding } = useBuilding();
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const metaString = (key: string) => (typeof meta[key] === 'string' ? (meta[key] as string).trim() : '');
  const knownPhone = metaString('phone');
  const firstName = (metaString('full_name') || metaString('name')).split(' ')[0];

  const [step, setStep] = useState<Step>('property');
  const [submitted, setSubmitted] = useState(false);

  // Step 1 — property
  const [name, setName] = useState(metaString('pg_name'));
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [billingDay, setBillingDay] = useState('5');
  const [saving, setSaving] = useState(false);
  const [buildingId, setBuildingId] = useState('');

  // Step 2 — rooms
  const [roomCount, setRoomCount] = useState('5');
  const [bedsPerRoom, setBedsPerRoom] = useState('2');
  const [firstRoom, setFirstRoom] = useState('101');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [createdBeds, setCreatedBeds] = useState(0);

  const hintedState = CITY_STATE_HINT[city.trim()];
  useEffect(() => {
    if (hintedState) setState(hintedState);
  }, [hintedState]);

  useEffect(() => {
    setIssueContext({ flow: step === 'rooms' ? 'setup_rooms' : 'first_property' });
    recordFlow(step, step === 'property' ? 'Filling first PG details' : step === 'rooms' ? 'Adding first rooms' : 'First setup finished');
  }, [step]);

  // Lock page scroll behind the dialog.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const phoneDigits = phone.replace(/\D/g, '');
  const propertyErrors = {
    name: name.trim().length < 2 ? 'Enter your PG or hostel name.' : null,
    city: city.trim().length < 2 ? 'Pick or type your city.' : null,
    state: state ? null : 'Select your state.',
    phone: phone && phoneDigits.length !== 10 ? 'Enter a 10-digit mobile number.' : null,
  };
  const propertyValid = !Object.values(propertyErrors).some(Boolean);
  const err = (k: keyof typeof propertyErrors) => (submitted ? propertyErrors[k] : null);

  const rooms = Math.min(Math.max(Math.floor(Number(roomCount) || 0), 0), MAX_ROOMS);
  const beds = Math.min(Math.max(Math.floor(Number(bedsPerRoom) || 0), 0), MAX_BEDS);
  const start = Math.max(Math.floor(Number(firstRoom) || 1), 1);
  const roomsValid = rooms >= 1 && beds >= 1;
  const roomNames = useMemo(() => Array.from({ length: rooms }, (_, i) => String(start + i)), [rooms, start]);

  const saveProperty = async () => {
    setSubmitted(true);
    if (!propertyValid) return;
    setSaving(true);
    try {
      const building = await createBuilding({
        name,
        city,
        state,
        address,
        billing_date: Number(billingDay),
      });
      if (phoneDigits.length === 10 && !knownPhone) {
        // Best effort: Google sign-ups have no phone on file.
        await getSupabase()
          .auth.updateUser({ data: { phone: phoneDigits } })
          .catch(() => undefined);
      }
      setBuildingId(building.id);
      selectBuilding(building.id);
      setStep('rooms');
    } catch (e) {
      toast.error(rpcMessage(e, 'Could not save your PG'));
    } finally {
      setSaving(false);
    }
  };

  const createRooms = async () => {
    if (!roomsValid || !buildingId) return;
    setProgress({ done: 0, total: roomNames.length });
    let made = 0;
    for (const roomName of roomNames) {
      try {
        await addRoomWithBeds(buildingId, roomName, beds);
        made += 1;
        setProgress({ done: made, total: roomNames.length });
      } catch (e) {
        toast.error(rpcMessage(e, `Could not add room ${roomName}`));
        break;
      }
    }
    setCreatedBeds(made * beds);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.buildings }),
      queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
    ]);
    setProgress(null);
    if (made > 0) setStep('done');
  };

  const finish = async (href: string) => {
    await queryClient.invalidateQueries({ queryKey: keys.buildings });
    onFinished();
    router.replace(href);
  };

  const stepNumber = step === 'property' ? 1 : step === 'rooms' ? 2 : 3;

  return (
    <div className={s.backdrop}>
      <div className={s.dialog} role="dialog" aria-modal="true" aria-labelledby="first-property-title">
        <div className={s.progress} aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= stepNumber ? s.progressOn : s.progressOff} />
          ))}
        </div>

        {step === 'property' ? (
          <form
            className={s.body}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void saveProperty();
            }}
          >
            <p className={s.kicker}>Step 1 of 2 · About 1 minute</p>
            <h2 id="first-property-title" className={s.title}>
              {firstName ? `Welcome, ${firstName}! ` : 'Welcome! '}Tell us about your PG
            </h2>
            <p className={s.lead}>This is what your tenants’ bills and your dashboard will show.</p>

            <Field
              label="PG / hostel name"
              autoComplete="organization"
              value={name}
              onChange={setName}
              placeholder="Sunrise PG for Girls"
              hint="This name appears on tenant bills."
              autoFocus={!name}
              error={err('name')}
            />

            <div className={s.group}>
              <span className={s.groupLabel}>City</span>
              <div className={s.chips} role="group" aria-label="Popular cities">
                {POPULAR_PG_CITIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={city === c ? s.chipOn : s.chip}
                    aria-pressed={city === c}
                    onClick={() => setCity(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <Field
                label="Or type your city"
                autoComplete="address-level2"
                value={city}
                onChange={(v) => {
                  setCity(v);
                  if (!CITY_STATE_HINT[v.trim()]) setState('');
                }}
                placeholder="e.g. Indore, Kochi, Jaipur"
                hint="Pick a city above, or type yours here."
                error={err('city')}
              />
            </div>

            {city.trim() && !hintedState ? (
              <label className={s.group}>
                <span className={s.groupLabel}>State / UT</span>
                <select
                  className={s.select}
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  aria-invalid={err('state') ? true : undefined}
                >
                  <option value="">Select state</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {err('state') ? <span className={s.error}>{err('state')}</span> : null}
              </label>
            ) : null}

            <Field
              label="Area / address"
              autoComplete="street-address"
              value={address}
              onChange={setAddress}
              placeholder="e.g. Sector 62, near Metro"
              hint="Area or landmark. Helps tenants find the PG."
              optional
            />

            {!knownPhone ? (
              <Field
                label="Your mobile (WhatsApp)"
                type="tel"
                autoComplete="tel-national"
                inputMode="numeric"
                value={phone}
                onChange={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit number"
                hint="Only for account help. Never shown to tenants."
                optional
                error={err('phone')}
              />
            ) : null}

            <label className={s.group}>
              <span className={s.groupLabel}>Rent due day</span>
              <select className={s.select} value={billingDay} onChange={(e) => setBillingDay(e.target.value)}>
                {Array.from({ length: 28 }, (_, i) => String(i + 1)).map((d) => (
                  <option key={d} value={d}>
                    {d}
                    {d === '1' ? 'st' : d === '2' ? 'nd' : d === '3' ? 'rd' : d === '21' ? 'st' : d === '22' ? 'nd' : d === '23' ? 'rd' : 'th'} of every month
                  </option>
                ))}
              </select>
              <span className={s.hint}>Monthly bills are generated on this day. You can change it later.</span>
            </label>

            <div className={s.actions}>
              <button type="submit" className={s.primary} disabled={saving}>
                {saving ? 'Saving…' : 'Continue → Add rooms'}
              </button>
            </div>
          </form>
        ) : null}

        {step === 'rooms' ? (
          <div className={s.body}>
            <p className={s.kicker}>Step 2 of 2</p>
            <h2 id="first-property-title" className={s.title}>
              Add all your rooms in one go
            </h2>
            <p className={s.lead}>
              Most PGs have rooms with the same sharing. Create them together now and fix any odd room later.
            </p>

            <div className={s.grid3}>
              <Field
                label="Number of rooms"
                type="number"
                inputMode="numeric"
                value={roomCount}
                onChange={setRoomCount}
                hint={`Up to ${MAX_ROOMS}`}
              />
              <Field
                label="Beds per room"
                type="number"
                inputMode="numeric"
                value={bedsPerRoom}
                onChange={setBedsPerRoom}
                hint="How many people share one room. 1 = single, 2 = double."
              />
              <Field
                label="First room number"
                type="number"
                inputMode="numeric"
                value={firstRoom}
                onChange={setFirstRoom}
                hint="Next rooms continue from here: 101, 102, 103…"
              />
            </div>

            <div className={s.preview} aria-live="polite">
              {roomsValid ? (
                <>
                  <strong>
                    {rooms} room{rooms === 1 ? '' : 's'} · {rooms * beds} beds
                  </strong>
                  <span>
                    Rooms {roomNames[0]}
                    {rooms > 1 ? `–${roomNames[roomNames.length - 1]}` : ''}, {beds} bed{beds === 1 ? '' : 's'} each
                  </span>
                  <div className={s.previewBeds} aria-hidden="true">
                    {roomNames.slice(0, 6).map((r) => (
                      <span key={r} className={s.previewRoom}>
                        <small>{r}</small>
                        {Array.from({ length: beds }, (_, i) => (
                          <i key={i} />
                        ))}
                      </span>
                    ))}
                    {rooms > 6 ? <span className={s.previewMore}>+{rooms - 6} more</span> : null}
                  </div>
                </>
              ) : (
                <span>Enter at least 1 room and 1 bed.</span>
              )}
            </div>

            <p className={s.hint}>
              Different sizes or floors (G01, 1A)? Create the common ones here, then add or rename rooms in Settings.
            </p>

            <div className={s.actions}>
              <button
                type="button"
                className={s.primary}
                disabled={!roomsValid || Boolean(progress)}
                onClick={() => void createRooms()}
              >
                {progress
                  ? `Creating room ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…`
                  : `Create ${rooms || ''} room${rooms === 1 ? '' : 's'} →`}
              </button>
              <button
                type="button"
                className={s.secondary}
                disabled={Boolean(progress)}
                onClick={() => void finish(`/setup/rooms?buildingId=${buildingId}`)}
              >
                I’ll add rooms one by one
              </button>
            </div>
          </div>
        ) : null}

        {step === 'done' ? (
          <div className={s.body}>
            <p className={s.kicker}>Last step · Your tenants</p>
            <h2 id="first-property-title" className={s.title}>Who is staying in these beds?</h2>
            <p className={s.lead}>{createdBeds} beds are ready. Add names, mobiles and rent on one page, then create this month’s bills to see who has paid.</p>
            <button type="button" className={s.primary} onClick={() => void finish('/tenant/many')}>Add my tenants</button>
            <div className={s.actions}>
              <button type="button" className={s.secondary} onClick={() => void finish('/tenant/new')}>
                Add just one tenant
              </button>
              <button type="button" className={s.secondary} onClick={() => void finish('/dashboard')}>
                Go to dashboard
              </button>
            </div>
          </div>
        ) : null}

        {step === 'property' ? (
          <p className={s.footer}>
            Signed in as {user?.email}.{' '}
            <button type="button" className={s.linkBtn} onClick={() => void signOut()}>
              Not you? Sign out
            </button>
          </p>
        ) : null}
      </div>
    </div>
  );
}
