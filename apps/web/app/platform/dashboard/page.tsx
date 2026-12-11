'use client';

import { fetchPlatformActivity, fetchPlatformDashboard } from '@/api/platform-admin';
import Link from 'next/link';
import { PageSkeleton } from '@/components/Loading';
import { keys } from '@/lib/query';
import { useToastOnError } from '@/hooks/useToastOnError';
import { useQuery } from '@tanstack/react-query';
import layout from '../platform.module.css';

function StatCard({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className={layout.statCard}>
      <p className={layout.statLabel}>{label}</p>
      <p className={layout.statValue}>{value}</p>
      {hint ? <p className={layout.statHint}>{hint}</p> : null}
    </div>
  );
}

export default function PlatformDashboardPage() {
  const q = useQuery({
    queryKey: keys.platformDashboard,
    queryFn: fetchPlatformDashboard,
  });
  const activity = useQuery({ queryKey: keys.platformActivity, queryFn: fetchPlatformActivity, refetchInterval: 30_000 });

  useToastOnError(q.error, 'Could not load dashboard');

  if (q.isLoading) return <PageSkeleton variant="stats" />;

  const d = q.data;
  if (!d) return null;

  const days = d.signups_by_day ?? [];
  const max = Math.max(1, ...days.map((x) => x.count));

  return (
    <div className={layout.dashboard}>
      <section className={layout.panel}>
        <h2 className="section">Visitor activity <Link href="/platform/activity" style={{ float: 'right', fontSize: 14 }}>View details →</Link></h2>
        {activity.data ? <div className={layout.statGrid}>
          <StatCard label="Live visitors" value={activity.data.live_visitors} hint="Last 2 minutes" />
          <StatCard label="Live web owners" value={activity.data.live_owners} />
          <StatCard label="Visitors today" value={activity.data.visitors_today} />
          <StatCard label="New today" value={activity.data.new_visitors_today} />
          <StatCard label="Returning today" value={activity.data.returning_visitors_today} />
          <StatCard label="Yesterday" value={activity.data.visitors_yesterday} />
        </div> : <p className="bodyMuted">Activity data will appear after the database migration is applied and visitors opt in.</p>}
      </section>
      <div className={layout.statGrid}>
        <StatCard label="Total PG owners" value={d.total_owners} />
        <StatCard label="Active owners" value={d.active_owners} hint="Can use web & app" />
        <StatCard label="Inactive (soft)" value={d.inactive_owners} hint="Deactivated by admin" />
        <StatCard label="New sign-ups (7d)" value={d.new_owners_7d} />
        <StatCard label="New sign-ups (30d)" value={d.new_owners_30d} />
        <StatCard label="Properties" value={d.total_buildings} />
        <StatCard label="Active tenants (beds)" value={d.active_pg_tenants} />
        <StatCard label="APK pending" value={d.apk_pending} />
        <StatCard label="New contact messages" value={d.contact_new ?? 0} />
        <StatCard label="New owner feedback" value={d.feedback_new ?? 0} />
      </div>

      <section className={layout.panel}>
        <h2 className="section">New owner sign-ups — last 14 days</h2>
        {days.length === 0 ? (
          <p className="bodyMuted">No sign-ups in this period yet.</p>
        ) : (
          <div className={layout.chart} role="img" aria-label="Sign-ups bar chart">
            {days.map((row) => (
              <div key={row.day} className={layout.chartCol}>
                <div
                  className={layout.chartBar}
                  style={{ height: `${Math.max(8, (row.count / max) * 100)}%` }}
                  title={`${row.day}: ${row.count}`}
                />
                <span className={layout.chartCount}>{row.count}</span>
                <span className={layout.chartDay}>{row.day.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
