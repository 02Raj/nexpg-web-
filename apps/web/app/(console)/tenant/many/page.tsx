'use client';

import { addTenant, fetchOccupancy, generateInvoices } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Field } from '@/components/Field';
import { PageSkeleton } from '@/components/Loading';
import { NoBuilding } from '@/components/NoBuilding';
import { SetupHelpPanel } from '@/components/SetupHelpPanel';
import { inr, monthLabel, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useBuilding } from '@/providers/BuildingProvider';
import {
  firstBill,
  firstOfMonth,
  normalizeIndianMobile,
  quickRowError,
  quickRowIsBlank,
  type QuickTenantRow,
} from '@nexpg/shared/setup';
import { useMutation, useQuery } from '@tanstack/react-query';
import { LayoutGrid } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import s from './many.module.css';

const PAGE = 10;
const blank = (bedId: string): QuickTenantRow => ({ bedId, name: '', phone: '', rent: '', deposit: '' });

/** Remount per PG so one property's half-typed rows never carry over to another. */
export default function AddManyTenantsPage() {
  const { building, loading } = useBuilding();
  if (!building) return loading ? <PageSkeleton variant="default" /> : <NoBuilding />;
  return <ManyTenants key={building.id} buildingId={building.id} />;
}

/** One row per empty bed, for owners moving a full register into RunMyPG. */
function ManyTenants({ buildingId }: { buildingId: string }) {
  const router = useRouter();
  const { isOwner } = useBuilding();
  const today = todayIST();
  const [rows, setRows] = useState<Record<string, QuickTenantRow>>({});
  const [commonRent, setCommonRent] = useState('');
  const [join, setJoin] = useState(firstOfMonth(today));
  const [visible, setVisible] = useState(PAGE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<string | null>(null);
  const [added, setAdded] = useState({ count: 0, rent: 0 });

  const occ = useQuery({ queryKey: keys.occupancy(buildingId), queryFn: () => fetchOccupancy(buildingId) });

  const bills = useMutation({
    mutationFn: () => generateInvoices(buildingId),
    onSuccess: async (n) => {
      toast.success(n === 0 ? 'Bills for this month are already created.' : `${n} rent bill${n === 1 ? '' : 's'} created.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
        queryClient.invalidateQueries({ queryKey: ['invoices', buildingId] }),
        queryClient.invalidateQueries({ queryKey: keys.profit(buildingId) }),
      ]);
      router.push('/bills');
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not create bills')),
  });

  if (occ.isLoading) return <PageSkeleton variant="default" />;
  if (occ.isError) {
    return (
      <EmptyState
        icon={<LayoutGrid size={28} />}
        title="Could not load beds"
        message="Check your connection and try again."
        action={{ label: 'Retry', onClick: () => void occ.refetch() }}
      />
    );
  }

  const beds = (occ.data ?? []).filter((b) => b.status === 'empty');
  const row = (bedId: string) => rows[bedId] ?? blank(bedId);
  const edit = (bedId: string, patch: Partial<QuickTenantRow>) => {
    setRows((prev) => ({ ...prev, [bedId]: { ...(prev[bedId] ?? blank(bedId)), ...patch } }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[bedId];
      return next;
    });
  };
  const started = beds.map((b) => row(b.id)).filter((r) => !quickRowIsBlank(r));
  const joinValid = Boolean(join) && join <= today;
  const partial = joinValid ? firstBill(100, join, today) : null;

  const save = async () => {
    const found: Record<string, string> = {};
    for (const r of started) {
      const problem = quickRowError(r, commonRent);
      if (problem) found[r.bedId] = problem;
    }
    setErrors(found);
    if (Object.keys(found).length || !joinValid || started.length === 0) return;

    let count = 0;
    let rent = 0;
    const failed: Record<string, string> = {};
    for (const r of started) {
      setProgress(`Saving ${count + Object.keys(failed).length + 1} of ${started.length}…`);
      const monthlyRent = Number(r.rent || commonRent);
      try {
        await addTenant({
          bedId: r.bedId,
          fullName: r.name.trim(),
          phone: normalizeIndianMobile(r.phone),
          monthlyRent,
          securityAmount: Number(r.deposit || 0),
          joinDate: join,
        });
        count += 1;
        rent += monthlyRent;
        setRows((prev) => {
          const next = { ...prev };
          delete next[r.bedId];
          return next;
        });
      } catch (err) {
        // Keep going: one bad row must not lose the rest of the list.
        failed[r.bedId] = rpcMessage(err, 'Could not add this tenant');
      }
    }
    setErrors(failed);
    setAdded((prev) => ({ count: prev.count + count, rent: prev.rent + rent }));
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.tenants(buildingId) }),
    ]);
    setProgress(null);
    const failures = Object.keys(failed).length;
    if (count) toast.success(`${count} tenant${count === 1 ? '' : 's'} added.`);
    if (failures) toast.error(`${failures} row${failures === 1 ? ' was' : 's were'} not saved. See the reason on the row.`);
  };

  return (
    <div className={s.page}>
      {added.count > 0 ? (
        <section className={s.done} role="status">
          <h2>
            {added.count} tenant{added.count === 1 ? '' : 's'} added{isOwner ? ` · ${inr(added.rent)} rent every month` : ''}
          </h2>
          {isOwner ? (
            <>
              <p>Next, create {monthLabel(firstOfMonth(today))} bills to see who has paid and who has not.</p>
              <div className={s.actions}>
                <Button
                  label={bills.isPending ? 'Creating…' : 'Create this month’s bills'}
                  disabled={bills.isPending || Boolean(progress)}
                  onClick={() => bills.mutate()}
                />
                <Button label="Go to dashboard" variant="secondary" onClick={() => router.push('/dashboard')} />
              </div>
            </>
          ) : (
            <Button label="Go to dashboard" variant="secondary" onClick={() => router.push('/dashboard')} />
          )}
        </section>
      ) : null}

      {beds.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid size={28} />}
          title={occ.data?.length ? 'All beds are occupied' : 'Add your first room'}
          message={isOwner ? 'Add a room with beds, then fill in your tenants here.' : 'Ask the owner to add more rooms.'}
          action={
            isOwner
              ? { label: 'Add room', onClick: () => router.push(`/setup/rooms?buildingId=${buildingId}&from=tenant`) }
              : undefined
          }
        />
      ) : (
        <form
          className={s.card}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <p className={s.lead}>
            Fill only the beds that are occupied and leave the rest blank. Have an Excel sheet?{' '}
            {isOwner ? <Link href="/tools">Import a CSV</Link> : 'Ask the owner to import it.'}
          </p>
          <div className={s.common}>
            <Field
              label="Same rent for everyone (₹)"
              type="number"
              inputMode="numeric"
              value={commonRent}
              onChange={setCommonRent}
              hint="Used where a row has no rent of its own."
              optional
            />
            <Field
              label="Move-in date for this list"
              type="date"
              value={join}
              onChange={setJoin}
              error={joinValid ? null : 'Choose today or an earlier date.'}
              hint={
                partial?.partial
                  ? `This month is billed for ${partial.days} of ${partial.daysInMonth} days.`
                  : 'Full rent is billed for this month. Saved on every tenant below.'
              }
            />
          </div>

          <div className={s.head} aria-hidden="true">
            <span>Bed</span>
            <span>Full name</span>
            <span>Mobile</span>
            <span>Rent ₹</span>
            <span>Deposit ₹</span>
          </div>
          <ul className={s.rows}>
            {beds.slice(0, visible).map((bed) => {
              const r = row(bed.id);
              const label = `${bed.room_name} · ${bed.label}`;
              const input = (key: 'name' | 'phone' | 'rent' | 'deposit', title: string, placeholder: string) => (
                <input
                  className={s.input}
                  aria-label={`${title}, bed ${label}`}
                  aria-invalid={errors[bed.id] ? true : undefined}
                  placeholder={placeholder}
                  value={r[key]}
                  disabled={Boolean(progress)}
                  inputMode={key === 'phone' ? 'tel' : key === 'name' ? 'text' : 'numeric'}
                  onChange={(e) => edit(bed.id, { [key]: key === 'phone' ? normalizeIndianMobile(e.target.value) : e.target.value })}
                />
              );
              return (
                <li key={bed.id} className={s.row}>
                  <strong className={s.bed}>{label}</strong>
                  {input('name', 'Full name', 'Full name')}
                  {input('phone', 'Mobile', '10-digit mobile')}
                  {input('rent', 'Rent', commonRent ? `₹${commonRent}` : 'Rent ₹')}
                  {input('deposit', 'Deposit', 'Deposit ₹0')}
                  {errors[bed.id] ? (
                    <span className={s.error} role="alert">
                      {errors[bed.id]}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {beds.length > visible ? (
            <button type="button" className={s.more} onClick={() => setVisible((n) => n + PAGE)}>
              Show more beds ({beds.length - visible} left)
            </button>
          ) : null}

          <button type="submit" className={s.submit} disabled={started.length === 0 || !joinValid || Boolean(progress)}>
            {progress ?? (started.length ? `Save ${started.length} tenant${started.length === 1 ? '' : 's'}` : 'Fill at least one bed')}
          </button>
        </form>
      )}
      {isOwner && added.count === 0 && beds.length > 0 ? <SetupHelpPanel /> : null}
    </div>
  );
}
