'use client';

import {
  BadgeIndianRupee,
  BedDouble,
  BellRing,
  Briefcase,
  CalendarClock,
  CalendarDays,
  ChartNoAxesCombined,
  FileCheck2,
  FileSpreadsheet,
  HandCoins,
  PhoneIncoming,
  Receipt,
  ArrowRightLeft,
  ShieldCheck,
  Timer,
  UserCog,
  Users,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import s from './feature-suite.module.css';

type Feature = { icon: LucideIcon; title: string; line: string; slug: string };
type Group = { id: string; icon: LucideIcon; tab: string; tabLine: string; promise: string; features: Feature[] };

/** Every shipped feature, grouped by the job an owner is trying to do. Only list what is live. */
const GROUPS: Group[] = [
  {
    id: 'rent',
    icon: BadgeIndianRupee,
    tab: 'Collect rent',
    tabLine: 'Bills, reminders, receipts',
    promise: 'Know who has paid — and get the rest without chasing.',
    features: [
      { icon: Receipt, title: 'Monthly bills', slug: 'rent-bills', line: 'Rent bills for every tenant in one tap, plus electricity.' },
      { icon: Wallet, title: 'Part payments & receipts', slug: 'part-payments-receipts', line: 'UPI, cash or bank — full or part. Numbered receipt for each.' },
      { icon: BellRing, title: 'WhatsApp reminders & notices', slug: 'whatsapp-rent-reminders', line: 'Ready rent reminders and notices, sent from your own number.' },
      { icon: Timer, title: 'Automatic late fees', slug: 'late-fees', line: 'Grace days, a cap, and one-tap waive.' },
      { icon: ShieldCheck, title: 'Security deposits', slug: 'security-deposits', line: 'Kept apart from rent, refunded with deductions at move-out.' },
    ],
  },
  {
    id: 'beds',
    icon: BedDouble,
    tab: 'Fill beds',
    tabLine: 'Occupancy, enquiries, move-outs',
    promise: 'See every empty bed and fill it before it costs you a month.',
    features: [
      { icon: BedDouble, title: 'Live bed map', slug: 'bed-occupancy-map', line: 'Every room and bed — occupied, empty or leaving soon.' },
      { icon: PhoneIncoming, title: 'Enquiry tracker', slug: 'enquiry-tracker', line: 'Log calls and walk-ins, book visits, convert in one tap.' },
      { icon: CalendarClock, title: 'Move-out notice', slug: 'move-out-notice', line: 'Set a leaving date and line up the next tenant early.' },
      { icon: ArrowRightLeft, title: 'Room / bed transfer', slug: 'room-bed-transfer', line: 'Shift a tenant; bills and deposit move with them.' },
      { icon: CalendarDays, title: 'Guest & short stays', slug: 'guest-short-stays', line: 'Rent empty beds by the night, date-checked.' },
    ],
  },
  {
    id: 'tenants',
    icon: Users,
    tab: 'Tenants & paperwork',
    tabLine: 'Profiles, documents, requests',
    promise: 'Every tenant’s details and papers in one place — not in a file cabinet.',
    features: [
      { icon: Users, title: 'Tenant profiles', slug: 'tenant-management', line: 'Bed, rent, deposit, payments and room history.' },
      { icon: FileCheck2, title: 'Tenant documents', slug: 'tenant-documents', line: 'ID proof, photo, agreement, police verification — private.' },
      { icon: Wrench, title: 'Maintenance requests', slug: 'maintenance-tickets', line: 'Track repairs and complaints by priority and status.' },
      { icon: FileSpreadsheet, title: 'Excel import & export', slug: 'bulk-import-export', line: 'Bring your sheet in once, export anytime (web).' },
    ],
  },
  {
    id: 'business',
    icon: Briefcase,
    tab: 'Run the business',
    tabLine: 'Profit, staff, reports',
    promise: 'See real profit each month and let your team work without seeing the money.',
    features: [
      { icon: HandCoins, title: 'Expenses & profit', slug: 'expenses-profit', line: 'Log bills and spends; profit after expenses on your dashboard.' },
      { icon: Wallet, title: 'Staff salary', slug: 'staff-salary', line: 'See whose salary is due; paying records the expense.' },
      { icon: UserCog, title: 'Caretaker login', slug: 'caretaker-login', line: 'Beds, check-ins and enquiries — never rent or expenses.' },
      { icon: ChartNoAxesCombined, title: 'Reports', slug: 'reports', line: 'Collections and occupancy with CSV export (web).' },
    ],
  },
];

const TOTAL = GROUPS.reduce((n, g) => n + g.features.length, 0);

export function FeatureSuite({ primaryHref, primaryLabel }: { primaryHref: string; primaryLabel: string }) {
  const [active, setActive] = useState(GROUPS[0].id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + GROUPS.length) % GROUPS.length;
    setActive(GROUPS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className={s.suite}>
      <div className={s.intro}>
        <p className={s.kicker}>Everything live today</p>
        <h2 id="operations-heading">One app for the four jobs of running a PG.</h2>
        <p className={s.lead}>
          {TOTAL} tools on the same rooms, tenants and bills — on web and Android. Pick a job to see what it covers.
        </p>

        <div className={s.tabs} role="tablist" aria-label="What you want to do" aria-orientation="vertical">
          {GROUPS.map((g, i) => {
            const Icon = g.icon;
            const on = g.id === active;
            return (
              <button
                key={g.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`suite-tab-${g.id}`}
                aria-selected={on}
                aria-controls={`suite-panel-${g.id}`}
                tabIndex={on ? 0 : -1}
                className={on ? s.tabOn : s.tab}
                onClick={() => setActive(g.id)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className={s.tabIcon}>
                  <Icon size={18} />
                </span>
                <span className={s.tabText}>
                  <strong>{g.tab}</strong>
                  <small>{g.tabLine}</small>
                </span>
                <span className={s.tabCount}>{g.features.length}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={s.panels}>
        {GROUPS.map((g) => (
          <section
            key={g.id}
            id={`suite-panel-${g.id}`}
            role="tabpanel"
            aria-labelledby={`suite-tab-${g.id}`}
            hidden={g.id !== active}
            className={s.panel}
          >
            <h3 className={s.promise}>{g.promise}</h3>
            <ul className={s.list}>
              {g.features.map((f) => {
                const Icon = f.icon;
                return (
                  <li key={f.title} className={s.item}>
                    <span className={s.itemIcon}>
                      <Icon size={17} />
                    </span>
                    <span>
                      <strong>
                        <Link href={`/features/${f.slug}`}>{f.title}</Link>
                      </strong>
                      <span>{f.line}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className={s.actions}>
              <Link href={primaryHref} className={s.cta}>
                {primaryLabel}
              </Link>
              <a href="#demo" className={s.demo}>
                Try it in the live demo →
              </a>
              <Link href="/features" className={s.demo}>
                All features explained →
              </Link>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
