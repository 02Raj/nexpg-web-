'use client';

import { fetchPlatformActivity, type PlatformVisitSession } from '@/api/platform-admin';
import { PageSkeleton } from '@/components/Loading';
import { useToastOnError } from '@/hooks/useToastOnError';
import { keys } from '@/lib/query';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import styles from '../platform.module.css';

type Filter = 'live' | 'today' | 'previous' | 'all';
const live = (row: PlatformVisitSession, now: number) => now - new Date(row.last_seen_at).getTime() <= 120_000;
const displayTime = (value: string) => new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
}).format(new Date(value));

export default function PlatformActivityPage() {
  const [filter, setFilter] = useState<Filter>('live');
  const q = useQuery({ queryKey: keys.platformActivity, queryFn: fetchPlatformActivity, refetchInterval: 30_000 });
  useToastOnError(q.error, 'Could not load activity');
  const data = q.data;
  const now = data ? new Date(data.as_of).getTime() : Date.now();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  const rows = useMemo(() => (data?.sessions ?? []).filter((row) => {
    const isToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(row.last_seen_at)) === today;
    if (filter === 'live') return live(row, now);
    if (filter === 'today') return isToday;
    if (filter === 'previous') return !isToday;
    return true;
  }), [data, filter, now, today]);

  if (q.isLoading) return <PageSkeleton variant="stats" />;
  if (!data) return <p className="bodyMuted">Activity is unavailable. Apply the latest database migration, then refresh.</p>;

  const stats = [
    ['Live visitors', data.live_visitors, 'Active in the last 2 minutes'],
    ['Live web owners', data.live_owners, 'Signed in and active on web'],
    ['Visitors today', data.visitors_today, 'Unique browsers, India time'],
    ['New today', data.new_visitors_today, 'First recorded visit today'],
    ['Returning today', data.returning_visitors_today, 'First recorded before today'],
    ['Yesterday', data.visitors_yesterday, 'Unique browsers'],
    ['Web owners today', data.active_owners_today, 'Signed in owners on web'],
  ] as const;

  return <div className={styles.dashboard}>
    <p className={styles.hint} style={{ marginBottom: 0 }}>Updates every 30 seconds. Counts include only browsers that accepted optional analytics. Times use India Standard Time. A visitor is one browser ID; live means a visible tab checked in within 2 minutes.</p>
    <div className={styles.statGrid}>{stats.map(([label, value, hint]) => <div className={styles.statCard} key={label}>
      <p className={styles.statLabel}>{label}</p><p className={styles.statValue}>{value}</p><p className={styles.statHint}>{hint}</p>
    </div>)}</div>
    <section className={styles.panel}>
      <h2 className="section">Visitors over the last 14 days</h2>
      {data.visitors_by_day.length === 0 ? <p className="bodyMuted">No visits recorded yet.</p> : <div className={styles.chart} role="img" aria-label="Daily unique visitor counts">
        {data.visitors_by_day.map((day) => <div key={day.day} className={styles.chartCol}>
          <div className={styles.chartBar} style={{ height: `${Math.max(8, day.count / Math.max(1, ...data.visitors_by_day.map((x) => x.count)) * 100)}%` }} title={`${day.day}: ${day.count}`} />
          <span className={styles.chartCount}>{day.count}</span><span className={styles.chartDay}>{day.day.slice(5)}</span>
        </div>)}
      </div>}
    </section>
    <section className={styles.panel}>
      <h2 className="section">Recent sessions</h2>
      <div className={styles.filterRow}>
        {([['live', 'Live'], ['today', 'Today'], ['previous', 'Previous 7 days'], ['all', 'All recent']] as const).map(([key, label]) => <button type="button" key={key} onClick={() => setFilter(key)} className={[styles.filterBtn, filter === key ? styles.filterBtnActive : ''].join(' ')}>{label}</button>)}
      </div>
      <div className={styles.tableWrap}><table className="dataTable"><thead><tr><th>Visitor</th><th>Status</th><th>Last page</th><th>Session started</th><th>Last seen</th><th>Pages</th></tr></thead><tbody>
        {rows.length === 0 ? <tr><td colSpan={6} className={styles.empty}>No sessions in this view.</td></tr> : rows.map((row) => <tr key={row.id}>
          <td><strong>{row.full_name || row.email || 'Anonymous visitor'}</strong><br /><span className="small">{row.email || row.visitor_id.slice(0, 8)}</span></td>
          <td>{live(row, now) ? <span className={[styles.badge, styles.badgeReady].join(' ')}>Live</span> : <span className={[styles.badge, styles.badgeInactive].join(' ')}>Offline</span>}{' '}<span className="small">{row.returning ? 'Returning' : 'New'}</span></td>
          <td className="small">{row.last_path}</td><td className="small">{displayTime(row.started_at)}</td><td className="small">{displayTime(row.last_seen_at)}</td><td>{row.page_views}</td>
        </tr>)}
      </tbody></table></div>
      <p className={styles.statHint}>Showing up to 100 most recent sessions. Sessions older than 7 days are excluded here.</p>
    </section>
  </div>;
}
