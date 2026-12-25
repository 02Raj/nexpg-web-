'use client';

import { fetchPlatformActivity, fetchPlatformDashboard } from '@/api/platform-admin';
import { fetchPlatformIssues } from '@/api/platform-issues';
import { PageSkeleton } from '@/components/Loading';
import { useToastOnError } from '@/hooks/useToastOnError';
import { keys } from '@/lib/query';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import layout from '../platform.module.css';

function StatCard({ label, value, hint }: { label: string; value: number | undefined; hint?: string }) {
  return <div className={layout.statCard}>
    <p className={layout.statLabel}>{label}</p>
    <p className={layout.statValue}>{value === undefined ? '—' : value.toLocaleString('en-IN')}</p>
    {hint ? <p className={layout.statHint}>{hint}</p> : null}
  </div>;
}

function SectionHeading({ title, href, link }: { title: string; href?: string; link?: string }) {
  return <div className={layout.sectionHeading}>
    <h2 className="section">{title}</h2>
    {href && link ? <Link href={href}>{link} →</Link> : null}
  </div>;
}

export default function PlatformDashboardPage() {
  const q = useQuery({ queryKey: keys.platformDashboard, queryFn: fetchPlatformDashboard, refetchInterval: 60_000 });
  const activity = useQuery({ queryKey: keys.platformActivity, queryFn: fetchPlatformActivity, refetchInterval: 30_000 });
  const issues = useQuery({ queryKey: keys.platformIssues, queryFn: fetchPlatformIssues, refetchInterval: 30_000 });
  useToastOnError(q.error, 'Could not load dashboard');
  useToastOnError(activity.error, 'Could not load visitor activity');

  if (q.isLoading) return <PageSkeleton variant="stats" />;
  const d = q.data;
  if (!d) return <div className={layout.panel}><p className="bodyMuted">Dashboard is unavailable. Refresh after checking the database connection.</p></div>;

  const days = d.signups_by_day ?? [];
  const max = Math.max(1, ...days.map((x) => x.count));
  const adoption = d.owners_with_property === undefined || d.total_owners === 0
    ? undefined : Math.round(d.owners_with_property / d.total_owners * 100);

  return <div className={layout.dashboard}>
    <p className={layout.hint}>All dates use India Standard Time. Usage is unique signed-in PG owners across web and the native app; web activity requires optional analytics consent.</p>

    <section className={layout.panel}>
      <SectionHeading title="Today" href="/platform/activity" link="Live activity" />
      <div className={layout.statGrid}>
        <StatCard label="App users today" value={d.app_owners_today} hint="Unique web + mobile owners" />
        <StatCard label="Web owners today" value={d.web_owners_today} hint="Unique signed-in owners" />
        <StatCard label="Mobile owners today" value={d.mobile_owners_today} hint="Android and iOS" />
        <StatCard label="New sign-ups today" value={d.new_owners_today} hint={`Yesterday: ${d.new_owners_yesterday ?? '—'}`} />
        <StatCard label="Live web owners" value={activity.data?.live_owners} hint="Seen in the last 2 minutes" />
        <StatCard label="Visitors today" value={activity.data?.visitors_today} hint="Unique consenting browsers" />
        <StatCard label="User errors today" value={issues.data?.errors_today} hint="Open Error logs for who and which flow" />
        <StatCard label="New-user errors today" value={issues.data?.new_signup_errors_today} hint="Signup, confirm email, or first 7 days" />
      </div>
      <p className={layout.statHint}><Link href="/platform/errors">See which user hit which error →</Link></p>
    </section>

    <section className={layout.panel}>
      <SectionHeading title="Owners and engagement" href="/platform/owners" link="View owners" />
      <div className={layout.statGrid}>
        <StatCard label="Total users" value={d.total_owners} hint="Registered PG owners" />
        <StatCard label="Enabled accounts" value={d.active_owners} hint="Can sign in" />
        <StatCard label="Disabled accounts" value={d.inactive_owners} />
        <StatCard label="App users · 7 days" value={d.app_owners_7d} hint="Unique web + mobile owners" />
        <StatCard label="App users · 30 days" value={d.app_owners_30d} hint="Unique web + mobile owners" />
        <StatCard label="Consistent users" value={d.consistent_app_owners_7d} hint="Used on 2+ days in the last 7" />
        <StatCard label="Web owners · 7 days" value={d.web_owners_7d} hint="Unique active owners" />
        <StatCard label="Web owners · 30 days" value={d.web_owners_30d} hint="Unique active owners" />
        <StatCard label="Sign-ups · 7 days" value={d.new_owners_7d} />
        <StatCard label="Sign-ups · 30 days" value={d.new_owners_30d} />
        <StatCard label="Owners with a property" value={d.owners_with_property} hint={adoption === undefined ? undefined : `${adoption}% of all users`} />
      </div>
    </section>

    <div className={layout.overviewColumns}>
      <section className={layout.panel}>
        <SectionHeading title="Product and inbox" />
        <div className={layout.statGrid}>
          <StatCard label="Properties" value={d.total_buildings} />
          <StatCard label="Active tenants" value={d.active_pg_tenants} />
          <StatCard label="APK requests pending" value={d.apk_pending} />
          <StatCard label="New contact messages" value={d.contact_new} />
          <StatCard label="New owner feedback" value={d.feedback_new} />
        </div>
      </section>
      <section className={layout.panel}>
        <SectionHeading title="Recent sign-ups" href="/platform/owners" link="All owners" />
        {d.recent_owners === undefined ? <p className="bodyMuted">Apply the dashboard usage migration to see recent sign-ups.</p>
          : d.recent_owners.length === 0 ? <p className="bodyMuted">No owners have signed up yet.</p>
          : <ul className={layout.recentList}>{d.recent_owners.map((owner) => <li key={owner.id}>
            <div><strong>{owner.full_name || owner.email}</strong><span>{owner.full_name ? owner.email : owner.has_property ? 'Property added' : 'No property yet'}</span></div>
            <small>{new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }).format(new Date(owner.created_at))}</small>
          </li>)}</ul>}
      </section>
    </div>

    <section className={layout.panel}>
      <SectionHeading title="New owner sign-ups · last 14 days" />
      {days.length === 0 ? <p className="bodyMuted">No sign-ups in this period yet.</p> :
        <div className={layout.chart} role="img" aria-label="Daily owner sign-ups in India Standard Time">
          {days.map((row) => <div key={row.day} className={layout.chartCol}>
            <div className={layout.chartBar} style={{ height: `${Math.max(8, row.count / max * 100)}%` }} title={`${row.day}: ${row.count}`} />
            <span className={layout.chartCount}>{row.count}</span><span className={layout.chartDay}>{row.day.slice(5)}</span>
          </div>)}
        </div>}
    </section>
    <p className={layout.statHint}>Mobile usage begins when owners open an updated app. Web usage counts only owners who allowed optional analytics. Earlier untracked activity cannot be recovered.</p>
  </div>;
}
