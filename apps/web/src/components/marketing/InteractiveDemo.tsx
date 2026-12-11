'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import c from './conversion.module.css';
import d from './interactive-demo.module.css';

/**
 * Interactive product demo for the marketing site.
 * Runs entirely in the browser on sample data — nothing is saved and no account is needed.
 * Every action here mirrors a shipped feature of the owner console.
 */

type Tab = 'dashboard' | 'beds' | 'bills' | 'expenses' | 'tickets';
type Role = 'owner' | 'caretaker';
type PayMethod = 'UPI' | 'Cash' | 'Bank';
type TaskId = 'checkin' | 'paid' | 'reminder' | 'electricity' | 'expense' | 'caretaker';

type Tenant = { id: string; name: string; phone: string; rent: number; deposit: number; bedId: string; since: string };
type Bill = {
  tenantId: string;
  units: number | null;
  status: 'paid' | 'pending' | 'overdue';
  method?: PayMethod;
  daysLate: number;
  waived: boolean;
  reminded: boolean;
};
type Expense = { id: string; label: string; amount: number };
type Ticket = { id: string; title: string; room: string; priority: 'High' | 'Medium' | 'Low'; status: 'Open' | 'In progress' | 'Resolved' };

const PG_NAME = 'Sharma PG';
const MONTH = 'December 2026';
const UNIT_RATE = 10;
const LATE_FEE_PER_DAY = 50;
const LATE_FEE_GRACE = 3;
const LATE_FEE_CAP = 500;

const ROOMS: { no: string; beds: string[] }[] = [
  { no: '101', beds: ['A', 'B', 'C'] },
  { no: '102', beds: ['A', 'B'] },
  { no: '103', beds: ['A', 'B', 'C'] },
  { no: '104', beds: ['A', 'B'] },
];

const INITIAL_TENANTS: Tenant[] = [
  { id: 't1', name: 'Arjun Mehta', phone: '98110 23456', rent: 8500, deposit: 8500, bedId: '101-A', since: 'Mar 2026' },
  { id: 't2', name: 'Kabir Singh', phone: '98990 11223', rent: 8500, deposit: 8500, bedId: '101-B', since: 'Jun 2026' },
  { id: 't3', name: 'Priya Rao', phone: '97170 88990', rent: 9000, deposit: 9000, bedId: '102-A', since: 'Jan 2026' },
  { id: 't4', name: 'Rahul Kumar', phone: '99580 44556', rent: 7500, deposit: 7500, bedId: '103-A', since: 'Aug 2026' },
  { id: 't5', name: 'Neha Gupta', phone: '98730 66778', rent: 7500, deposit: 7500, bedId: '103-B', since: 'Oct 2026' },
  { id: 't6', name: 'Sameer Khan', phone: '96500 33445', rent: 7500, deposit: 15000, bedId: '103-C', since: 'Feb 2026' },
];

const INITIAL_BILLS: Bill[] = [
  { tenantId: 't1', units: 42, status: 'paid', method: 'UPI', daysLate: 0, waived: false, reminded: false },
  { tenantId: 't2', units: 38, status: 'paid', method: 'Cash', daysLate: 0, waived: false, reminded: false },
  { tenantId: 't3', units: null, status: 'overdue', daysLate: 7, waived: false, reminded: false },
  { tenantId: 't4', units: null, status: 'pending', daysLate: 0, waived: false, reminded: false },
  { tenantId: 't5', units: 29, status: 'paid', method: 'UPI', daysLate: 0, waived: false, reminded: false },
  { tenantId: 't6', units: null, status: 'overdue', daysLate: 15, waived: false, reminded: false },
];

const INITIAL_EXPENSES: Expense[] = [
  { id: 'e1', label: 'Groceries & kitchen', amount: 18000 },
  { id: 'e2', label: 'Staff salary', amount: 12000 },
  { id: 'e3', label: 'Wi-Fi', amount: 1200 },
];

const QUICK_EXPENSES: Omit<Expense, 'id'>[] = [
  { label: 'Electricity bill', amount: 6400 },
  { label: 'Water tanker', amount: 1500 },
  { label: 'Plumber & repairs', amount: 2000 },
];

const INITIAL_TICKETS: Ticket[] = [
  { id: 'k1', title: 'Geyser not heating', room: '102', priority: 'High', status: 'Open' },
  { id: 'k2', title: 'Wi-Fi slow on 1st floor', room: '101', priority: 'Medium', status: 'In progress' },
  { id: 'k3', title: 'Extra mattress request', room: '103', priority: 'Low', status: 'Open' },
];

const SAMPLE_NAMES = ['Ananya Iyer', 'Rohit Verma', 'Simran Kaur', 'Vikram Rathore', 'Isha Bansal', 'Karan Malhotra'];

const TASKS: { id: TaskId; label: string; hint: string; tab: Tab }[] = [
  { id: 'checkin', label: 'Check a tenant into an empty bed', hint: 'Beds → tap any dashed “Empty” bed', tab: 'beds' },
  { id: 'paid', label: 'Mark a rent bill as paid', hint: 'Bills → “Mark paid” on a pending row', tab: 'bills' },
  { id: 'reminder', label: 'Send a WhatsApp rent reminder', hint: 'Bills → WhatsApp on an unpaid row', tab: 'bills' },
  { id: 'electricity', label: 'Add an electricity reading', hint: 'Bills → “+ Units” on any row', tab: 'bills' },
  { id: 'expense', label: 'Log an expense and see profit', hint: 'Expenses → tap a quick-add chip', tab: 'expenses' },
  { id: 'caretaker', label: 'Preview the caretaker login', hint: 'Top bar → switch to Caretaker', tab: 'dashboard' },
];

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function lateFee(b: Bill): number {
  if (b.status === 'paid' || b.waived) return 0;
  const days = Math.max(0, b.daysLate - LATE_FEE_GRACE);
  return Math.min(days * LATE_FEE_PER_DAY, LATE_FEE_CAP);
}

function billTotal(b: Bill, t: Tenant): number {
  return t.rent + (b.units ?? 0) * UNIT_RATE + lateFee(b);
}

export function InteractiveDemo({ signupHref = '/signup' }: { signupHref?: string }) {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [role, setRole] = useState<Role>('owner');
  const [tenants, setTenants] = useState<Tenant[]>(INITIAL_TENANTS);
  const [bills, setBills] = useState<Bill[]>(INITIAL_BILLS);
  const [expenses, setExpenses] = useState<Expense[]>(INITIAL_EXPENSES);
  const [tickets, setTickets] = useState<Ticket[]>(INITIAL_TICKETS);
  const [done, setDone] = useState<Set<TaskId>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [checkInBed, setCheckInBed] = useState<string | null>(null);
  const [viewTenant, setViewTenant] = useState<string | null>(null);
  const [reminderFor, setReminderFor] = useState<string | null>(null);
  const [payFor, setPayFor] = useState<string | null>(null);
  const [unitsFor, setUnitsFor] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<TaskId | null>(null);
  const idSeq = useRef(100);

  const isOwner = role === 'owner';

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const complete = (id: TaskId) =>
    setDone((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });

  const tenantById = useMemo(() => new Map(tenants.map((t) => [t.id, t])), [tenants]);
  const tenantByBed = useMemo(() => new Map(tenants.map((t) => [t.bedId, t])), [tenants]);

  const totalBeds = ROOMS.reduce((n, r) => n + r.beds.length, 0);
  const occupied = tenants.length;
  const collected = bills
    .filter((b) => b.status === 'paid')
    .reduce((n, b) => n + billTotal(b, tenantById.get(b.tenantId)!), 0);
  const pending = bills
    .filter((b) => b.status !== 'paid')
    .reduce((n, b) => n + billTotal(b, tenantById.get(b.tenantId)!), 0);
  const spent = expenses.reduce((n, e) => n + e.amount, 0);
  const profit = collected - spent;
  const overdue = bills.filter((b) => b.status === 'overdue');
  const openTickets = tickets.filter((t) => t.status !== 'Resolved');

  const go = (next: Tab) => {
    setTab(next);
    setCheckInBed(null);
    setViewTenant(null);
    setPayFor(null);
    setUnitsFor(null);
  };

  const startTask = (task: (typeof TASKS)[number]) => {
    if (task.id === 'caretaker') {
      setRole((r) => (r === 'owner' ? 'caretaker' : 'owner'));
      if (role === 'owner') complete('caretaker');
      go('dashboard');
      return;
    }
    if (task.tab === 'expenses' || task.tab === 'bills') setRole('owner');
    go(task.tab);
    setHighlight(task.id);
    window.setTimeout(() => setHighlight(null), 2200);
  };

  const switchRole = (next: Role) => {
    setRole(next);
    if (next === 'caretaker') {
      complete('caretaker');
      setToast('Caretaker view: beds, check-ins and tickets — no rent or expenses.');
      if (tab === 'bills' || tab === 'expenses') go('dashboard');
    }
  };

  const reset = () => {
    setTab('dashboard');
    setRole('owner');
    setTenants(INITIAL_TENANTS);
    setBills(INITIAL_BILLS);
    setExpenses(INITIAL_EXPENSES);
    setTickets(INITIAL_TICKETS);
    setDone(new Set());
    setCheckInBed(null);
    setViewTenant(null);
    setReminderFor(null);
    setPayFor(null);
    setUnitsFor(null);
    setToast('Demo reset to sample data.');
  };

  /* ── actions ── */
  const doCheckIn = (bedId: string, form: { name: string; phone: string; rent: number; deposit: number }) => {
    const id = `t${idSeq.current++}`;
    setTenants((prev) => [...prev, { id, bedId, since: 'Dec 2026', ...form }]);
    setBills((prev) => [...prev, { tenantId: id, units: null, status: 'pending', daysLate: 0, waived: false, reminded: false }]);
    setCheckInBed(null);
    complete('checkin');
    setToast(`${form.name.split(' ')[0]} checked in to ${bedId}. December bill created.`);
  };

  const doVacate = (tenantId: string) => {
    const t = tenantById.get(tenantId);
    if (!t) return;
    setTenants((prev) => prev.filter((x) => x.id !== tenantId));
    setBills((prev) => prev.filter((b) => b.tenantId !== tenantId));
    setViewTenant(null);
    setToast(`${t.name.split(' ')[0]} vacated ${t.bedId}. Deposit ${inr(t.deposit)} marked refunded.`);
  };

  const doPay = (tenantId: string, method: PayMethod) => {
    setBills((prev) => prev.map((b) => (b.tenantId === tenantId ? { ...b, status: 'paid', method } : b)));
    setPayFor(null);
    complete('paid');
    setToast(`Paid by ${method}. Synced to web and Android.`);
  };

  const doUnits = (tenantId: string, units: number) => {
    setBills((prev) => prev.map((b) => (b.tenantId === tenantId ? { ...b, units } : b)));
    setUnitsFor(null);
    complete('electricity');
    setToast(`${units} units × ₹${UNIT_RATE} = ${inr(units * UNIT_RATE)} added to the bill.`);
  };

  const doWaive = (tenantId: string) => {
    setBills((prev) => prev.map((b) => (b.tenantId === tenantId ? { ...b, waived: true } : b)));
    setToast('Late fee waived.');
  };

  const doRemind = (tenantId: string) => {
    setBills((prev) => prev.map((b) => (b.tenantId === tenantId ? { ...b, reminded: true } : b)));
    setReminderFor(null);
    complete('reminder');
    setToast('In the real app this opens WhatsApp with the message ready — you press send.');
  };

  const doExpense = (e: Omit<Expense, 'id'>) => {
    setExpenses((prev) => [...prev, { id: `e${idSeq.current++}`, ...e }]);
    complete('expense');
    setToast(`${e.label} ${inr(e.amount)} logged. Profit updated on the dashboard.`);
  };

  const doTicket = (id: string) => {
    setTickets((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: t.status === 'Open' ? 'In progress' : t.status === 'In progress' ? 'Resolved' : 'Open' } : t,
      ),
    );
  };

  const allDone = done.size === TASKS.length;
  const progress = Math.round((done.size / TASKS.length) * 100);

  const nav: { id: Tab; label: string; ownerOnly?: boolean; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'beds', label: 'Beds' },
    { id: 'bills', label: 'Bills', ownerOnly: true, badge: overdue.length || undefined },
    { id: 'expenses', label: 'Expenses', ownerOnly: true },
    { id: 'tickets', label: 'Tickets', badge: openTickets.length || undefined },
  ];

  return (
    <div className={d.wrap}>
      {/* ── Guided checklist ── */}
      <aside className={d.tour} aria-label="Try these in the demo">
        <div className={d.tourHead}>
          <p className={d.tourKicker}>Try it yourself</p>
          <p className={d.tourTitle}>6 things owners do every week</p>
          <div className={d.progress} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <p className={d.progressText}>
            {done.size} of {TASKS.length} done
          </p>
        </div>
        <ol className={d.taskList}>
          {TASKS.map((task) => {
            const isDone = done.has(task.id);
            return (
              <li key={task.id}>
                <button
                  type="button"
                  className={`${d.task} ${isDone ? d.taskDone : ''}`}
                  onClick={() => startTask(task)}
                >
                  <span className={d.taskCheck} aria-hidden="true">
                    {isDone ? '✓' : ''}
                  </span>
                  <span>
                    <span className={d.taskLabel}>{task.label}</span>
                    <span className={d.taskHint}>{task.hint}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {allDone ? (
          <div className={d.tourDone}>
            <strong>That&apos;s RunMyPG.</strong>
            <span>Your own PG can look like this in about three minutes.</span>
            <Link href={signupHref} className={d.tourCta}>
              Set up my PG free →
            </Link>
          </div>
        ) : (
          <p className={d.tourNote}>Sample data only — nothing is saved. Tap a task to jump there.</p>
        )}
      </aside>

      {/* ── App frame ── */}
      <div className={d.frame}>
        <div className={d.chrome}>
          <span className={d.dots} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className={d.url}>runmypg.in/{tab}</span>
          <div className={d.roleSwitch} role="group" aria-label="View as">
            <button type="button" aria-pressed={isOwner} className={isOwner ? d.roleOn : ''} onClick={() => switchRole('owner')}>
              Owner
            </button>
            <button
              type="button"
              aria-pressed={!isOwner}
              className={`${!isOwner ? d.roleOn : ''} ${highlight === 'caretaker' ? d.pulse : ''}`}
              onClick={() => switchRole('caretaker')}
            >
              Caretaker
            </button>
          </div>
        </div>

        <div className={d.body}>
          <nav className={d.side} aria-label="Demo sections">
            <div className={d.sideBrand}>
              <span className={d.mark}>R</span>
              <span className={d.sideProp}>
                <small>Property</small>
                {PG_NAME} · Noida
              </span>
            </div>
            {nav.map((n) => {
              const locked = n.ownerOnly && !isOwner;
              return (
                <button
                  key={n.id}
                  type="button"
                  className={`${d.navItem} ${tab === n.id ? d.navOn : ''}`}
                  onClick={() => (locked ? setToast('Owner only — caretakers never see rent or expenses.') : go(n.id))}
                  aria-current={tab === n.id ? 'page' : undefined}
                >
                  {n.label}
                  {locked ? <span className={d.lock}>Owner</span> : n.badge ? <span className={d.badge}>{n.badge}</span> : null}
                </button>
              );
            })}
            <button type="button" className={d.reset} onClick={reset}>
              ↺ Reset demo
            </button>
          </nav>

          <div className={d.main}>
            {tab === 'dashboard' ? (
              <section aria-label="Dashboard">
                <header className={d.mainHead}>
                  <div>
                    <p className={d.kicker}>{isOwner ? 'Owner dashboard' : 'Caretaker dashboard'}</p>
                    <h3 className={d.h}>{PG_NAME}</h3>
                  </div>
                  <span className={d.pill}>{MONTH}</span>
                </header>
                <div className={d.stats}>
                  <Stat label="Occupied" value={`${occupied}/${totalBeds}`} tone="green" />
                  <Stat label="Empty beds" value={String(totalBeds - occupied)} tone="red" onClick={() => go('beds')} />
                  {isOwner ? (
                    <>
                      <Stat label="Collected" value={inr(collected)} />
                      <Stat label="Pending" value={inr(pending)} tone="ochre" onClick={() => go('bills')} />
                      <Stat label="Expenses" value={inr(spent)} onClick={() => go('expenses')} />
                      <Stat label="Profit" value={inr(profit)} tone={profit >= 0 ? 'green' : 'red'} />
                    </>
                  ) : (
                    <Stat label="Open tickets" value={String(openTickets.length)} tone="ochre" onClick={() => go('tickets')} />
                  )}
                </div>
                <div className={d.occ}>
                  <div className={d.occBar}>
                    <span style={{ width: `${Math.round((occupied / totalBeds) * 100)}%` }} />
                  </div>
                  <span>{Math.round((occupied / totalBeds) * 100)}% occupancy</span>
                </div>
                <p className={d.sub}>Needs attention</p>
                <ul className={d.attention}>
                  {isOwner &&
                    overdue.map((b) => {
                      const t = tenantById.get(b.tenantId)!;
                      return (
                        <li key={b.tenantId}>
                          <span className={d.dotRed} />
                          {t.name} · rent {b.daysLate} days late
                          <button type="button" className={d.linkBtn} onClick={() => go('bills')}>
                            Open bill →
                          </button>
                        </li>
                      );
                    })}
                  {totalBeds - occupied > 0 ? (
                    <li>
                      <span className={d.dotOchre} />
                      {totalBeds - occupied} empty beds losing rent
                      <button type="button" className={d.linkBtn} onClick={() => go('beds')}>
                        Fill a bed →
                      </button>
                    </li>
                  ) : null}
                  {openTickets.slice(0, 2).map((t) => (
                    <li key={t.id}>
                      <span className={d.dotGrey} />
                      Room {t.room}: {t.title}
                      <button type="button" className={d.linkBtn} onClick={() => go('tickets')}>
                        Update →
                      </button>
                    </li>
                  ))}
                  {isOwner && overdue.length === 0 && openTickets.length === 0 && totalBeds === occupied ? (
                    <li>
                      <span className={d.dotGreen} />
                      All clear. Every bed filled, every bill paid.
                    </li>
                  ) : null}
                </ul>
              </section>
            ) : null}

            {tab === 'beds' ? (
              <section aria-label="Beds">
                <header className={d.mainHead}>
                  <div>
                    <p className={d.kicker}>Bed map</p>
                    <h3 className={d.h}>
                      {occupied} of {totalBeds} beds filled
                    </h3>
                  </div>
                  <span className={d.legend}>
                    <i className={d.legendOn} /> Occupied <i className={d.legendOff} /> Empty
                  </span>
                </header>
                <div className={d.rooms}>
                  {ROOMS.map((room) => (
                    <div key={room.no} className={d.room}>
                      <p className={d.roomName}>
                        Room {room.no}
                        <small>{room.beds.length === 3 ? 'Triple' : 'Double'} sharing</small>
                      </p>
                      <div className={d.beds}>
                        {room.beds.map((b) => {
                          const bedId = `${room.no}-${b}`;
                          const t = tenantByBed.get(bedId);
                          return t ? (
                            <button
                              key={bedId}
                              type="button"
                              className={`${d.bed} ${d.bedOn} ${viewTenant === t.id ? d.bedSelected : ''}`}
                              onClick={() => {
                                setCheckInBed(null);
                                setViewTenant(t.id);
                              }}
                            >
                              <b>{b}</b>
                              {t.name.split(' ')[0]}
                            </button>
                          ) : (
                            <button
                              key={bedId}
                              type="button"
                              className={`${d.bed} ${d.bedOff} ${checkInBed === bedId ? d.bedSelected : ''} ${highlight === 'checkin' ? d.pulse : ''}`}
                              onClick={() => {
                                setViewTenant(null);
                                setCheckInBed(bedId);
                              }}
                            >
                              <b>{b}</b>+ Empty
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {checkInBed ? (
                  <CheckInForm
                    key={checkInBed}
                    bedId={checkInBed}
                    defaultName={SAMPLE_NAMES[idSeq.current % SAMPLE_NAMES.length]}
                    onCancel={() => setCheckInBed(null)}
                    onSubmit={(f) => doCheckIn(checkInBed, f)}
                  />
                ) : null}
                {viewTenant && tenantById.get(viewTenant) ? (
                  <TenantCard
                    tenant={tenantById.get(viewTenant)!}
                    bill={bills.find((b) => b.tenantId === viewTenant)}
                    isOwner={isOwner}
                    onClose={() => setViewTenant(null)}
                    onVacate={() => doVacate(viewTenant)}
                  />
                ) : null}
                {!checkInBed && !viewTenant ? (
                  <p className={d.hint}>Tap an empty bed to check someone in, or a filled bed to see the tenant.</p>
                ) : null}
              </section>
            ) : null}

            {tab === 'bills' && isOwner ? (
              <section aria-label="Bills">
                <header className={d.mainHead}>
                  <div>
                    <p className={d.kicker}>Bills · {MONTH}</p>
                    <h3 className={d.h}>
                      {inr(collected)} collected · {inr(pending)} pending
                    </h3>
                  </div>
                  <span className={d.pill}>
                    Late fee ₹{LATE_FEE_PER_DAY}/day after {LATE_FEE_GRACE} days
                  </span>
                </header>
                <div className={d.billList}>
                  {bills.map((b) => {
                    const t = tenantById.get(b.tenantId)!;
                    const fee = lateFee(b);
                    const unpaid = b.status !== 'paid';
                    return (
                      <div key={b.tenantId} className={d.bill}>
                        <div className={d.billWho}>
                          <strong>{t.name}</strong>
                          <span>
                            Bed {t.bedId} · Rent {inr(t.rent)}
                            {b.units != null ? ` · ⚡ ${b.units} units ${inr(b.units * UNIT_RATE)}` : ''}
                          </span>
                          {fee > 0 ? (
                            <span className={d.fee}>
                              Late fee {inr(fee)} ({b.daysLate} days)
                              <button type="button" className={d.linkBtn} onClick={() => doWaive(b.tenantId)}>
                                Waive
                              </button>
                            </span>
                          ) : null}
                        </div>
                        <div className={d.billRight}>
                          <strong className={d.billAmt}>{inr(billTotal(b, t))}</strong>
                          <span className={b.status === 'paid' ? d.tagPaid : b.status === 'overdue' ? d.tagOverdue : d.tagPending}>
                            {b.status === 'paid' ? `Paid · ${b.method}` : b.status === 'overdue' ? 'Overdue' : 'Pending'}
                          </span>
                        </div>
                        <div className={d.billActions}>
                          {unitsFor === b.tenantId ? (
                            <UnitsInput onCancel={() => setUnitsFor(null)} onSave={(u) => doUnits(b.tenantId, u)} />
                          ) : payFor === b.tenantId ? (
                            <span className={d.payPick}>
                              Paid by:
                              {(['UPI', 'Cash', 'Bank'] as PayMethod[]).map((m) => (
                                <button key={m} type="button" className={d.chip} onClick={() => doPay(b.tenantId, m)}>
                                  {m}
                                </button>
                              ))}
                              <button type="button" className={d.linkBtn} onClick={() => setPayFor(null)}>
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                className={`${d.actBtn} ${highlight === 'electricity' ? d.pulse : ''}`}
                                onClick={() => setUnitsFor(b.tenantId)}
                              >
                                {b.units == null ? '+ Units' : 'Edit units'}
                              </button>
                              {unpaid ? (
                                <>
                                  <button
                                    type="button"
                                    className={`${d.actBtn} ${d.actWa} ${highlight === 'reminder' ? d.pulse : ''}`}
                                    onClick={() => setReminderFor(b.tenantId)}
                                  >
                                    {b.reminded ? 'Reminded ✓' : 'WhatsApp'}
                                  </button>
                                  <button
                                    type="button"
                                    className={`${d.actBtn} ${d.actPrimary} ${highlight === 'paid' ? d.pulse : ''}`}
                                    onClick={() => setPayFor(b.tenantId)}
                                  >
                                    Mark paid
                                  </button>
                                </>
                              ) : null}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {tab === 'expenses' && isOwner ? (
              <section aria-label="Expenses">
                <header className={d.mainHead}>
                  <div>
                    <p className={d.kicker}>Expenses · owner only</p>
                    <h3 className={d.h}>
                      Profit this month: <span className={profit >= 0 ? d.green : d.red}>{inr(profit)}</span>
                    </h3>
                  </div>
                </header>
                <div className={d.profitRow}>
                  <div>
                    <small>Rent collected</small>
                    <strong>{inr(collected)}</strong>
                  </div>
                  <span>−</span>
                  <div>
                    <small>Expenses</small>
                    <strong>{inr(spent)}</strong>
                  </div>
                  <span>=</span>
                  <div>
                    <small>Profit</small>
                    <strong className={profit >= 0 ? d.green : d.red}>{inr(profit)}</strong>
                  </div>
                </div>
                <p className={d.sub}>Quick add</p>
                <div className={d.chips}>
                  {QUICK_EXPENSES.map((e) => (
                    <button
                      key={e.label}
                      type="button"
                      className={`${d.chip} ${highlight === 'expense' ? d.pulse : ''}`}
                      onClick={() => doExpense(e)}
                    >
                      + {e.label} {inr(e.amount)}
                    </button>
                  ))}
                </div>
                <ul className={d.expList}>
                  {expenses
                    .slice()
                    .reverse()
                    .map((e) => (
                      <li key={e.id}>
                        <span>{e.label}</span>
                        <strong>{inr(e.amount)}</strong>
                      </li>
                    ))}
                </ul>
              </section>
            ) : null}

            {tab === 'tickets' ? (
              <section aria-label="Tickets">
                <header className={d.mainHead}>
                  <div>
                    <p className={d.kicker}>Maintenance tickets</p>
                    <h3 className={d.h}>{openTickets.length} open</h3>
                  </div>
                </header>
                <div className={d.billList}>
                  {tickets.map((t) => (
                    <div key={t.id} className={d.ticket}>
                      <div className={d.billWho}>
                        <strong>{t.title}</strong>
                        <span>
                          Room {t.room} · <em className={t.priority === 'High' ? d.red : undefined}>{t.priority}</em>
                        </span>
                      </div>
                      <button
                        type="button"
                        className={`${d.actBtn} ${t.status === 'Resolved' ? d.actDone : ''}`}
                        onClick={() => doTicket(t.id)}
                        title="Tap to move to the next status"
                      >
                        {t.status} →
                      </button>
                    </div>
                  ))}
                </div>
                <p className={d.hint}>Tap a status to move it along. Caretakers can do this from their own login.</p>
              </section>
            ) : null}
          </div>
        </div>

        {reminderFor ? (
          <ReminderModal
            tenant={tenantById.get(reminderFor)!}
            bill={bills.find((b) => b.tenantId === reminderFor)!}
            onClose={() => setReminderFor(null)}
            onSend={() => doRemind(reminderFor)}
          />
        ) : null}

        <div className={d.toastSlot} aria-live="polite">
          {toast ? <div className={d.toast}>{toast}</div> : null}
        </div>
      </div>
    </div>
  );
}

/* ── pieces ── */

function Stat({
  label,
  value,
  tone,
  onClick,
}: {
  label: string;
  value: string;
  tone?: 'green' | 'red' | 'ochre';
  onClick?: () => void;
}) {
  const cls = tone === 'green' ? d.green : tone === 'red' ? d.red : tone === 'ochre' ? d.ochre : '';
  const inner = (
    <>
      <small>{label}</small>
      <strong className={cls}>{value}</strong>
    </>
  );
  return onClick ? (
    <button type="button" className={`${d.stat} ${d.statBtn}`} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className={d.stat}>{inner}</div>
  );
}

function CheckInForm({
  bedId,
  defaultName,
  onSubmit,
  onCancel,
}: {
  bedId: string;
  defaultName: string;
  onSubmit: (f: { name: string; phone: string; rent: number; deposit: number }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState('98765 43210');
  const [rent, setRent] = useState('8000');
  const [deposit, setDeposit] = useState('8000');
  const rentN = Number(rent) || 0;
  const valid = name.trim().length > 1 && rentN > 0;

  return (
    <form
      className={d.panel}
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit({ name: name.trim(), phone, rent: rentN, deposit: Number(deposit) || 0 });
      }}
    >
      <p className={d.panelTitle}>Check in to bed {bedId}</p>
      <div className={d.formGrid}>
        <label>
          Tenant name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Mobile
          <input value={phone} inputMode="numeric" onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label>
          Monthly rent (₹)
          <input value={rent} inputMode="numeric" onChange={(e) => setRent(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label>
          Security deposit (₹)
          <input value={deposit} inputMode="numeric" onChange={(e) => setDeposit(e.target.value.replace(/\D/g, ''))} />
        </label>
      </div>
      <div className={d.panelActions}>
        <button type="button" className={d.actBtn} onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className={`${d.actBtn} ${d.actPrimary}`} disabled={!valid}>
          Check in →
        </button>
      </div>
    </form>
  );
}

function TenantCard({
  tenant,
  bill,
  isOwner,
  onClose,
  onVacate,
}: {
  tenant: Tenant;
  bill?: Bill;
  isOwner: boolean;
  onClose: () => void;
  onVacate: () => void;
}) {
  return (
    <div className={d.panel}>
      <div className={d.tenantHead}>
        <span className={d.avatar}>{tenant.name[0]}</span>
        <div>
          <p className={d.panelTitle} style={{ margin: 0 }}>
            {tenant.name}
          </p>
          <span className={d.muted}>
            Bed {tenant.bedId} · since {tenant.since} · {tenant.phone}
          </span>
        </div>
      </div>
      {isOwner ? (
        <div className={d.tenantFacts}>
          <div>
            <small>Rent</small>
            <strong>{inr(tenant.rent)}</strong>
          </div>
          <div>
            <small>Deposit held</small>
            <strong>{inr(tenant.deposit)}</strong>
          </div>
          <div>
            <small>{MONTH.split(' ')[0]}</small>
            <strong className={bill?.status === 'paid' ? d.green : d.ochre}>{bill?.status === 'paid' ? 'Paid' : 'Due'}</strong>
          </div>
        </div>
      ) : (
        <p className={d.muted}>Rent and deposit are hidden in the caretaker login.</p>
      )}
      <div className={d.panelActions}>
        <button type="button" className={d.actBtn} onClick={onClose}>
          Close
        </button>
        <button type="button" className={d.actBtn} onClick={onVacate}>
          {isOwner ? 'Vacate & refund deposit' : 'Check out'}
        </button>
      </div>
    </div>
  );
}

function UnitsInput({ onSave, onCancel }: { onSave: (units: number) => void; onCancel: () => void }) {
  const [units, setUnits] = useState('45');
  const n = Number(units) || 0;
  return (
    <form
      className={d.payPick}
      onSubmit={(e) => {
        e.preventDefault();
        if (n > 0) onSave(n);
      }}
    >
      <input
        className={d.unitsInput}
        value={units}
        inputMode="numeric"
        aria-label="Electricity units"
        autoFocus
        onChange={(e) => setUnits(e.target.value.replace(/\D/g, '').slice(0, 4))}
      />
      units × ₹{UNIT_RATE} = <strong>{inr(n * UNIT_RATE)}</strong>
      <button type="submit" className={d.chip} disabled={n <= 0}>
        Add
      </button>
      <button type="button" className={d.linkBtn} onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}

function ReminderModal({
  tenant,
  bill,
  onClose,
  onSend,
}: {
  tenant: Tenant;
  bill: Bill;
  onClose: () => void;
  onSend: () => void;
}) {
  const fee = lateFee(bill);
  const units = bill.units ? bill.units * UNIT_RATE : 0;
  const parts = [`rent ${inr(tenant.rent)}`];
  if (units) parts.push(`electricity ${inr(units)}`);
  if (fee) parts.push(`late fee ${inr(fee)}`);
  const message = `Hi ${tenant.name.split(' ')[0]}, your ${MONTH} bill at ${PG_NAME} is ${inr(billTotal(bill, tenant))} (${parts.join(' + ')}). Please pay by UPI to sharmapg@upi and share the screenshot. Thank you! — ${PG_NAME}`;

  return (
    <div className={d.modalBack} role="dialog" aria-modal="true" aria-label="WhatsApp reminder preview" onClick={onClose}>
      <div className={d.modal} onClick={(e) => e.stopPropagation()}>
        <p className={d.panelTitle}>WhatsApp reminder to {tenant.name}</p>
        <div className={d.waChat}>
          <div className={d.waBubble}>{message}</div>
        </div>
        <p className={d.muted}>Pre-filled from the bill. You review it and press send — nothing goes out automatically.</p>
        <div className={d.panelActions}>
          <button type="button" className={d.actBtn} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={`${d.actBtn} ${d.actWa}`} onClick={onSend}>
            Open in WhatsApp →
          </button>
        </div>
      </div>
    </div>
  );
}

/** Home-page / landing-page wrapper with heading copy. */
export function DemoSection({
  signupHref = '/signup',
  headingId = 'demo-heading',
  alt,
}: {
  signupHref?: string;
  headingId?: string;
  alt?: boolean;
}) {
  return (
    <section id="demo" className={alt ? c.sectionAlt : c.section} aria-labelledby={headingId}>
      <div className={c.inner}>
        <p className={c.kicker}>Interactive demo · no signup</p>
        <h2 id={headingId} className={c.title}>
          Try RunMyPG right here, with a sample PG.
        </h2>
        <p className={c.lead}>
          This is the real owner workflow on sample data: check a tenant into an empty bed, add electricity, send a
          WhatsApp reminder, mark rent paid and watch your profit update. Switch to the caretaker view to see what
          your staff can and can&apos;t see.
        </p>
        <InteractiveDemo signupHref={signupHref} />
      </div>
    </section>
  );
}
