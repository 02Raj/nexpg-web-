'use client';

import {
  fetchDashboard,
  fetchEnquiries,
  fetchProfit,
  fetchSalaryPayments,
  fetchStaffMembers,
  generateInvoices,
  maybeGenerateInvoices,
} from '@/api/nexpg';
import { enquiriesNeedingAction, enquiryCounts, enquiryDue, salaryState, staffRoleLabel } from '@nexpg/shared/frontdesk';
import { BedGrid } from '@/components/BedGrid';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageSkeleton } from '@/components/Loading';
import { SetupHelpPanel } from '@/components/SetupHelpPanel';
import { NoBuilding } from '@/components/NoBuilding';
import { formatBuildingLocation } from '@/lib/locations';
import { inr, monthLabel, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useToastOnError } from '@/hooks/useToastOnError';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, Banknote, BedDouble, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect } from 'react';
import styles from './dashboard.module.css';

export default function DashboardPage() {
  const router = useRouter();
  const { building, isOwner } = useBuilding();
  const buildingId = building?.id ?? '';

  const profit = useQuery({
    queryKey: keys.profit(buildingId),
    queryFn: () => fetchProfit(buildingId, 6),
    enabled: Boolean(buildingId) && isOwner,
  });

  const dash = useQuery({
    queryKey: keys.dashboard(buildingId),
    queryFn: () => fetchDashboard(buildingId),
    enabled: Boolean(buildingId),
  });

  useEffect(() => {
    // Billing (and automatic late fees) run with the owner's session only.
    if (!buildingId || !isOwner) return;
    maybeGenerateInvoices(buildingId)
      .then((n) => {
        if (n > 0) queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
      })
      .catch(() => undefined);
  }, [buildingId, isOwner]);

  useToastOnError(dash.error, 'Could not load dashboard');

  const gen = useMutation({
    mutationFn: () => generateInvoices(buildingId),
    onSuccess: (n) => {
      toast.success(n === 0 ? 'Bills for this month are already generated.' : `${n} invoice${n === 1 ? '' : 's'} created.`);
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not generate bills')),
  });

  if (!building) return <NoBuilding />;

  if (dash.isLoading) {
    return <PageSkeleton variant="dashboard" />;
  }

  if (dash.error) {
    return (
      <EmptyState
        icon={<AlertCircle size={28} />}
        title="Dashboard unavailable"
        message="We could not load your data. Check your connection and try again."
        action={{ label: 'Retry', onClick: () => dash.refetch() }}
      />
    );
  }

  const d = dash.data!;
  const totalBeds = d.occupied + d.empty;
  const occupancyPct = totalBeds > 0 ? Math.round((d.occupied / totalBeds) * 100) : 0;
  const locationLine = formatBuildingLocation(building);
  const thisMonth = profit.data?.[profit.data.length - 1];

  if (!isOwner) {
    return (
      <div className={styles.page}>
        <section className={styles.commandHero}>
          <div>
            <p className={styles.commandKicker}>{locationLine} · Caretaker</p>
            <h2>{building.name}</h2>
            <p>
              {d.empty} empty bed{d.empty === 1 ? '' : 's'} · {d.occupied} occupied ({occupancyPct}%)
            </p>
          </div>
          <div className={styles.commandNumbers}>
            <div><span>Empty beds</span><strong>{d.empty}</strong></div>
            <div><span>Occupied</span><strong>{d.occupied}</strong></div>
            <Link href="/tickets">Maintenance requests →</Link>
          </div>
        </section>

        <div className={styles.contentGrid}>
          <div className={styles.sideCol}>
            <section className="panel">
              <h2 className="panelTitle">Quick actions</h2>
              <p className="panelMuted">Tap an empty bed to check a tenant in, or an occupied bed to check out.</p>
              <div className={styles.actions}>
                <Button label="Check in tenant" onClick={() => router.push('/tenant/new')} />
                <Button label="Maintenance requests" variant="secondary" onClick={() => router.push('/tickets')} />
              </div>
            </section>
            <EnquiryPanel buildingId={buildingId} />
          </div>
          <section className={`panel ${styles.bedsPanel}`}>
            <h2 className="panelTitle">Room availability</h2>
            <p className="panelMuted">Dark beds are occupied, outlined beds are free. Tap a free bed to check in.</p>
            <BedGrid
              beds={d.occupancy}
              showRoomStats
              onSelect={(bed) => {
                if (bed.tenant) router.push(`/tenant/${bed.tenant.id}`);
                else router.push(`/tenant/new?bedId=${bed.id}`);
              }}
            />
          </section>
        </div>
      </div>
    );
  }

  if (totalBeds === 0) {
    return (
      <div className={styles.page}>
        <p className="bodyMuted">{locationLine}</p>
        <EmptyState
          icon={<BedDouble size={28} />}
          title="Add rooms and beds"
          message={
            isOwner
              ? 'Add your first room, then add one tenant to see their rent and deposit in one place.'
              : 'The owner has not added rooms yet. Ask them to add rooms, then you can check tenants in.'
          }
          action={isOwner ? { label: 'Add your first room', onClick: () => router.push(`/setup/rooms?buildingId=${buildingId}`) } : undefined}
        />
      </div>
    );
  }

  // Nothing to report until someone lives here: show the one next step, not a page of zeros.
  if (d.occupied === 0 && d.invoiceCount === 0 && d.refundDueCount === 0) {
    return (
      <div className={styles.page}>
        <section className="panel">
          <h2 className="panelTitle">Who is staying in these beds?</h2>
          <p className="panelMuted">
            {totalBeds} bed{totalBeds === 1 ? ' is' : 's are'} ready in {building.name}. Add your tenants with name, mobile and rent,
            then create this month’s bills.
          </p>
          <div className={styles.actions}>
            <Button label="Add my tenants" onClick={() => router.push('/tenant/many')} />
            <Button label="Add just one" variant="secondary" onClick={() => router.push('/tenant/new')} />
            <Button label="Import from Excel (CSV)" variant="ghost" onClick={() => router.push('/tools')} />
          </div>
        </section>
        {isOwner ? <SetupHelpPanel /> : null}
        <EnquiryPanel buildingId={buildingId} />
        <section className={`panel ${styles.bedsPanel}`}>
          <h2 className="panelTitle">Your beds</h2>
          <p className="panelMuted">Or tap a bed to add the person staying there.</p>
          <BedGrid beds={d.occupancy} showRoomStats onSelect={(bed) => router.push(`/tenant/new?bedId=${bed.id}`)} />
        </section>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {d.occupied > 0 && d.invoiceCount === 0 ? (
        <section className="panel">
          <h2 className="panelTitle">Create {monthLabel(d.period)} rent bills</h2>
          <p className="panelMuted">
            {d.occupied} tenant{d.occupied === 1 ? ' is' : 's are'} added but nobody is billed yet. Create the bills to see who has
            paid and send WhatsApp reminders. Otherwise they are created when you open RunMyPG on or after day {building.billing_date}.
          </p>
          <Button
            label={gen.isPending ? 'Creating…' : 'Create this month’s bills'}
            disabled={gen.isPending}
            onClick={() => gen.mutate()}
          />
        </section>
      ) : null}
      <section className={styles.commandHero}>
        <div>
          <p className={styles.commandKicker}>{locationLine} · {monthLabel(d.period)}</p>
          <h2>Your property, at a glance.</h2>
          <p>{occupancyPct}% occupied · {d.pendingCount ? `${d.pendingCount} payment${d.pendingCount === 1 ? '' : 's'} need attention` : d.invoiceCount ? 'all current invoices are clear' : 'no bills created this month'}</p>
        </div>
        <div className={styles.commandNumbers}>
          <div><span>Collected</span><strong>{inr(d.collected)}</strong></div>
          <div><span>Outstanding</span><strong className={styles.commandDue}>{inr(d.pending)}</strong></div>
          {thisMonth ? (
            <div>
              <span>{thisMonth.profit >= 0 ? 'Profit' : 'Loss'} after expenses</span>
              <strong>{inr(Math.abs(thisMonth.profit))}</strong>
            </div>
          ) : null}
          <Link href="/expenses">Expenses & profit →</Link>
        </div>
      </section>

      {/* Stat cards — auto-fit grid */}
      <div className="statGrid">
        <div className="statCard">
          <div className={styles.statHeader}>
            <p className="statCardLabel">Occupied beds</p>
            <Users className={styles.statIcon} size={18} color="var(--green)" />
          </div>
          <p className={`statCardValue ${styles.statGreen}`}>{d.occupied}</p>
        </div>
        <div className="statCard">
          <div className={styles.statHeader}>
            <p className="statCardLabel">Empty beds</p>
            <BedDouble className={styles.statIcon} size={18} color="var(--red)" />
          </div>
          <p className={`statCardValue ${styles.statRed}`}>{d.empty}</p>
        </div>
        <div className="statCard">
          <div className={styles.statHeader}>
            <p className="statCardLabel">Collected this month</p>
            <Banknote className={styles.statIcon} size={18} color="var(--ink)" />
          </div>
          <p className={`statCardValue ${styles.statInk}`}>{inr(d.collected)}</p>
        </div>
        <div className="statCard">
          <div className={styles.statHeader}>
            <p className="statCardLabel">Pending rent</p>
            <AlertCircle className={styles.statIcon} size={18} color="var(--ochre-deep)" />
          </div>
          <div className={styles.statFooter}>
            <p className={`statCardValue ${styles.statOchre}`}>{inr(d.pending)}</p>
            {d.pendingCount ? <p className="small">{d.pendingCount} invoice{d.pendingCount === 1 ? '' : 's'}</p> : null}
          </div>
        </div>
      </div>

      {/* Sidebar panels + bed map */}
      <div className={styles.contentGrid}>
        <div className={styles.sideCol}>
          <section className="panel">
            <h2 className="panelTitle">Actions</h2>
            <p className="panelMuted">Common tasks for {building.name}</p>
            <div className={styles.actions}>
              <Button label="Add tenant" onClick={() => router.push('/tenant/new')} />
              <Button
                label={gen.isPending ? 'Billing…' : 'Generate bills'}
                variant="secondary"
                disabled={gen.isPending}
                onClick={() => gen.mutate()}
              />
              <Button label="Add expense" variant="ghost" onClick={() => router.push('/expenses')} />
            </div>
            {d.refundDueCount > 0 ? (
              <p className={styles.alertOchre}>
                Security refund due: {inr(d.refundDueAmount)} ({d.refundDueCount})
              </p>
            ) : null}
          </section>

          <section className="panel">
            <h2 className="panelTitle">Pending rent</h2>
            <p className="panelMuted">{d.pendingCount} invoice{d.pendingCount === 1 ? '' : 's'} this month</p>
            {d.pendingInvoices.length === 0 ? (
              <p className={styles.pendingEmpty}>
                {d.invoiceCount ? 'All rents collected — no pending invoices.' : 'No bills created for this month yet.'}
              </p>
            ) : (
              <div className={styles.pendingList}>
                {d.pendingInvoices.map((inv) => (
                  <div key={inv.id} className={styles.pendingItem}>
                    <span className={styles.pendingName}>{inv.tenantName}</span>
                    <span className={styles.pendingAmt}>{inr(inv.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <EnquiryPanel buildingId={buildingId} />
          <SalaryPanel buildingId={buildingId} />

          {d.leavingSoon.length > 0 ? (
            <section className="panel">
              <h2 className="panelTitle">Leaving soon</h2>
              <p className="panelMuted">
                {d.leavingSoon.length} bed{d.leavingSoon.length === 1 ? '' : 's'} will free up — line up the next tenant
              </p>
              <div className={styles.pendingList}>
                {d.leavingSoon.map((t) => (
                  <Link key={t.tenantId} href={`/tenant/${t.tenantId}`} className={styles.pendingItem}>
                    <span className={styles.pendingName}>
                      {t.name} · {t.bed}
                    </span>
                    <span className={styles.pendingAmt}>{prettyDate(t.date)}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section className={`panel ${styles.panelCompact}`}>
            <h2 className="panelTitle">Occupancy</h2>
            <p className="panelMuted">{d.occupied} of {totalBeds} beds · <span className={styles.occupancyPct}>{occupancyPct}%</span></p>
            <div className={styles.occupancyBarWrap}>
              <div className={styles.occupancyBarTrack}>
                <div className={styles.occupancyBarFill} style={{ width: `${occupancyPct}%` }} />
              </div>
              <div className={styles.occupancyBarLabels}>
                <span>{d.occupied} occupied</span>
                <span>{d.empty} empty</span>
              </div>
            </div>
          </section>
        </div>

        <section className={`panel ${styles.bedsPanel}`}>
          <h2 className="panelTitle">Bed occupancy</h2>
          <p className="panelMuted">Click a bed to open tenant or assign a new one</p>
          {d.occupancy.length === 0 ? (
            <p className="bodyMuted">Add rooms in Settings first.</p>
          ) : (
            <BedGrid
              beds={d.occupancy}
              showRoomStats
              onSelect={(bed) => {
                if (bed.tenant) router.push(`/tenant/${bed.tenant.id}`);
                else router.push(`/tenant/new?bedId=${bed.id}`);
              }}
            />
          )}
        </section>
      </div>
    </div>
  );
}

/** Calls and visits due today. Hidden until the enquiries table exists. */
function EnquiryPanel({ buildingId }: { buildingId: string }) {
  const today = todayIST();
  const q = useQuery({
    queryKey: keys.enquiries(buildingId),
    queryFn: () => fetchEnquiries(buildingId),
    enabled: Boolean(buildingId),
    retry: false,
  });
  if (!q.isSuccess) return null;
  const todo = enquiriesNeedingAction(q.data, today).slice(0, 4);
  const open = enquiryCounts(q.data).open;
  return (
    <section className="panel">
      <h2 className="panelTitle">Enquiries</h2>
      <p className="panelMuted">
        {todo.length
          ? `${todo.length} call${todo.length === 1 ? '' : 's'} or visit${todo.length === 1 ? '' : 's'} due`
          : open
            ? `${open} open · nothing due today`
            : 'Log every call and walk-in so no lead is forgotten'}
      </p>
      {todo.length ? (
        <div className={styles.pendingList}>
          {todo.map((e) => {
            const due = enquiryDue(e, today);
            return (
              <Link key={e.id} href="/enquiries" className={styles.pendingItem}>
                <span className={styles.pendingName}>{e.full_name}</span>
                <span className={styles.pendingAmt} style={due?.tone === 'overdue' ? { color: 'var(--red)' } : undefined}>
                  {due?.text}
                </span>
              </Link>
            );
          })}
        </div>
      ) : null}
      <Link href="/enquiries" className="panelMuted" style={{ color: 'var(--ochre-deep)', fontWeight: 700 }}>
        {open ? 'Open enquiries →' : '+ Add an enquiry'}
      </Link>
    </section>
  );
}

/** Staff whose salary is due this month (owner only). */
function SalaryPanel({ buildingId }: { buildingId: string }) {
  const today = todayIST();
  const month = `${today.slice(0, 7)}-01`;
  const staff = useQuery({
    queryKey: keys.staffMembers(buildingId),
    queryFn: () => fetchStaffMembers(buildingId),
    enabled: Boolean(buildingId),
    retry: false,
  });
  const paid = useQuery({
    queryKey: keys.salaries(buildingId, month),
    queryFn: () => fetchSalaryPayments(buildingId, month),
    enabled: Boolean(buildingId) && staff.isSuccess,
    retry: false,
  });
  if (!staff.isSuccess || !paid.isSuccess) return null;
  const paidIds = new Set<string>(paid.data.keys());
  const due = staff.data.filter((s) => s.active && salaryState(s, month, paidIds, today) === 'due');
  if (due.length === 0) return null;
  return (
    <section className="panel">
      <h2 className="panelTitle">Salary due</h2>
      <p className="panelMuted">
        {inr(due.reduce((sum, s) => sum + Number(s.monthly_salary), 0))} for {monthLabel(month)}
      </p>
      <div className={styles.pendingList}>
        {due.map((s) => (
          <Link key={s.id} href="/staff" className={styles.pendingItem}>
            <span className={styles.pendingName}>
              {s.full_name} · {staffRoleLabel(s.role)}
            </span>
            <span className={styles.pendingAmt}>{inr(s.monthly_salary)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
