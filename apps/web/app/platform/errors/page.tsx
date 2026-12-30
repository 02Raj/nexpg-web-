'use client';

import { fetchPlatformIssueTimeline, fetchPlatformIssues } from '@/api/platform-issues';
import { PageSkeleton } from '@/components/Loading';
import { useToastOnError } from '@/hooks/useToastOnError';
import { keys } from '@/lib/query';
import {
  classifyIssuePriority,
  ISSUE_SEVERITY_LABEL,
  ISSUE_SEVERITY_ORDER,
  issueFlowLabel,
  type IssueSeverity,
  type PlatformIssueEvent,
  type PlatformIssueUser,
} from '@nexpg/shared/issues';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import styles from '../platform.module.css';
import local from './errors.module.css';

type Filter = 'all' | 'critical' | 'warning' | 'low' | 'new' | 'signup' | 'setup';

function severityBadgeClass(severity: IssueSeverity) {
  if (severity === 'critical') return styles.badgeInactive;
  if (severity === 'warning') return styles.badgePending;
  return styles.badgeDownloaded;
}

const displayTime = (value: string) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));

function userLabel(row: Pick<PlatformIssueUser, 'full_name' | 'email' | 'session_id'>) {
  return row.full_name || row.email || (row.session_id ? `Session ${row.session_id.slice(0, 8)}` : 'Unknown user');
}

function matchesFilter(row: PlatformIssueUser, severity: IssueSeverity, filter: Filter) {
  if (filter === 'critical' || filter === 'warning' || filter === 'low') return severity === filter;
  if (filter === 'new') return row.is_new_owner;
  if (filter === 'signup') return ['signup', 'login', 'confirm_email', 'reset_password'].includes(row.last_flow);
  if (filter === 'setup') return ['first_property', 'setup_rooms', 'add_tenant'].includes(row.last_flow);
  return true;
}

export default function PlatformErrorsPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [openKey, setOpenKey] = useState<string | null>(null);

  const q = useQuery({ queryKey: keys.platformIssues, queryFn: fetchPlatformIssues, refetchInterval: 30_000 });
  useToastOnError(q.error, 'Could not load error logs — apply migration 20261225100000_platform_issue_logs.sql');

  const prioritizedUsers = useMemo(
    () =>
      (q.data?.users ?? [])
        .map((row) => ({ row, priority: classifyIssuePriority(row.last_flow, row.last_message) }))
        .sort((a, b) => {
          const rankDiff = ISSUE_SEVERITY_ORDER[a.priority.severity] - ISSUE_SEVERITY_ORDER[b.priority.severity];
          if (rankDiff !== 0) return rankDiff;
          return Date.parse(b.row.last_error_at) - Date.parse(a.row.last_error_at);
        }),
    [q.data],
  );

  const prioritizedRecent = useMemo(
    () =>
      (q.data?.recent ?? [])
        .map((row) => ({ row, priority: classifyIssuePriority(row.flow, row.message) }))
        .sort((a, b) => {
          const rankDiff = ISSUE_SEVERITY_ORDER[a.priority.severity] - ISSUE_SEVERITY_ORDER[b.priority.severity];
          if (rankDiff !== 0) return rankDiff;
          return Date.parse(b.row.last_seen_at) - Date.parse(a.row.last_seen_at);
        }),
    [q.data],
  );

  const users = useMemo(() => {
    const term = search.trim().toLowerCase();
    return prioritizedUsers
      .filter(({ row, priority }) => matchesFilter(row, priority.severity, filter))
      .filter(({ row, priority }) =>
        !term
          ? true
          : [row.full_name, row.email, row.last_message, row.last_flow, row.last_path, priority.severity, priority.reason]
              .filter(Boolean)
              .some((value) => String(value).toLowerCase().includes(term)),
      );
  }, [prioritizedUsers, filter, search]);

  const criticalUsers = prioritizedUsers.filter(({ priority }) => priority.severity === 'critical').length;
  const lowUsers = prioritizedUsers.filter(({ priority }) => priority.severity === 'low').length;

  const selected =
    users.find(({ row }) => row.user_key === openKey)?.row ??
    q.data?.users.find((row) => row.user_key === openKey) ??
    null;

  const timeline = useQuery({
    queryKey: keys.platformIssueTimeline(selected?.user_key ?? ''),
    queryFn: () => fetchPlatformIssueTimeline(selected!),
    enabled: Boolean(selected),
  });
  useToastOnError(timeline.error, 'Could not load this user’s timeline');

  if (q.isLoading) return <PageSkeleton variant="stats" />;
  if (!q.data) {
    return <p className="bodyMuted">Error logs are unavailable. Apply migration 20261225100000_platform_issue_logs.sql, then refresh.</p>;
  }

  const stats = [
    ['Critical users', criticalUsers, 'Blocks signup, setup, or page load'],
    ['Low / non-blocking', lowUsers, 'Hydration/browser noise (auto-recovers)'],
    ['Errors today', q.data.errors_today, 'Messages owners actually saw, India time'],
    ['New-user errors today', q.data.new_signup_errors_today, 'Signup, confirm, or first 7 days'],
    ['Errors · 7 days', q.data.errors_7d, 'Same error repeated in 2 minutes counts extra'],
  ] as const;

  return (
    <div className={styles.dashboard}>
      <p className={styles.hint} style={{ marginBottom: 0 }}>
        Sorted by priority (Critical first, Low last). Open a user to see the flow they were in — sign up, confirm email, first PG setup — and
        the error they hit. Logs stay 30 days. Passwords, tokens, and page query strings are not stored.
      </p>

      <div className={styles.statGrid}>
        {stats.map(([label, value, hint]) => (
          <div className={styles.statCard} key={label}>
            <p className={styles.statLabel}>{label}</p>
            <p className={styles.statValue}>{value}</p>
            <p className={styles.statHint}>{hint}</p>
          </div>
        ))}
      </div>

      <section className={styles.panel}>
        <h2 className="section">Users who hit an error</h2>
        <div className={styles.filterRow}>
          {(
            [
              ['all', 'All users'],
              ['critical', 'Critical'],
              ['warning', 'Warning'],
              ['low', 'Low'],
              ['new', 'New signups'],
              ['signup', 'Auth flow'],
              ['setup', 'First setup'],
            ] as const
          ).map(([key, label]) => (
            <button
              type="button"
              key={key}
              onClick={() => setFilter(key)}
              className={[styles.filterBtn, filter === key ? styles.filterBtnActive : ''].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          className={local.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, flow, priority, or error"
          aria-label="Search error logs"
        />
        <div className={styles.tableWrap}>
          <table className="dataTable">
            <thead>
              <tr>
                <th>Priority</th>
                <th>User</th>
                <th>Last flow</th>
                <th>Last error</th>
                <th>When</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className={styles.empty}>
                    No user errors in this view yet.
                  </td>
                </tr>
              ) : (
                users.map(({ row, priority }) => (
                  <tr
                    key={row.user_key}
                    className={openKey === row.user_key ? local.selectedRow : local.clickRow}
                    onClick={() => setOpenKey(row.user_key)}
                  >
                    <td>
                      <span className={[styles.badge, severityBadgeClass(priority.severity)].join(' ')} title={priority.reason}>
                        {ISSUE_SEVERITY_LABEL[priority.severity]}
                      </span>
                      <br />
                      <span className="small">{priority.reason}</span>
                    </td>
                    <td>
                      <strong>{userLabel(row)}</strong>
                      <br />
                      <span className="small">{row.email || 'No email yet'}</span>{' '}
                      {row.is_new_owner ? <span className={[styles.badge, styles.badgePending].join(' ')}>New</span> : null}
                    </td>
                    <td>
                      {issueFlowLabel(row.last_flow)}
                      <br />
                      <span className="small">{row.last_path}</span>
                    </td>
                    <td className={local.message}>{row.last_message}</td>
                    <td className="small">{displayTime(row.last_error_at)}</td>
                    <td>{row.error_count}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected ? (
        <section className={styles.panel} id="issue-timeline">
          <h2 className="section">What happened for {userLabel(selected)}</h2>
          <p className={styles.statHint}>
            Flow steps and errors in order. Use this to see whether a new owner failed at signup, email confirmation, or first PG setup.
          </p>
          {timeline.isLoading ? (
            <p className="bodyMuted">Loading this user’s steps…</p>
          ) : (
            <ol className={local.timeline}>
              {(timeline.data ?? []).map((event) => (
                <TimelineItem key={event.id} event={event} />
              ))}
            </ol>
          )}
        </section>
      ) : null}

      <section className={styles.panel}>
        <h2 className="section">Recent errors</h2>
        <div className={styles.tableWrap}>
          <table className="dataTable">
            <thead>
              <tr>
                <th>Priority</th>
                <th>User</th>
                <th>Flow</th>
                <th>Error</th>
                <th>Platform</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {prioritizedRecent.length === 0 ? (
                <tr>
                  <td colSpan={6} className={styles.empty}>
                    No errors recorded yet.
                  </td>
                </tr>
              ) : (
                prioritizedRecent.map(({ row, priority }) => (
                  <tr key={row.id}>
                    <td>
                      <span className={[styles.badge, severityBadgeClass(priority.severity)].join(' ')} title={priority.reason}>
                        {ISSUE_SEVERITY_LABEL[priority.severity]}
                      </span>
                    </td>
                    <td>
                      <strong>{row.full_name || row.email || 'Anonymous'}</strong>
                      <br />
                      <span className="small">{row.email || row.session_id.slice(0, 8)}</span>
                    </td>
                    <td>
                      {issueFlowLabel(row.flow)}
                      <br />
                      <span className="small">{row.path}</span>
                    </td>
                    <td className={local.message}>
                      {row.message}
                      {row.occurrence_count > 1 ? <span className="small"> · {row.occurrence_count} times</span> : null}
                    </td>
                    <td className="small">{row.platform}{row.browser ? ` · ${row.browser}` : ''}</td>
                    <td className="small">{displayTime(row.last_seen_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function TimelineItem({ event }: { event: PlatformIssueEvent }) {
  const isError = event.kind === 'error';
  const priority = isError ? classifyIssuePriority(event.flow, event.message) : null;
  const itemClass =
    priority?.severity === 'critical' ? local.errorItem : local.flowItem;
  return (
    <li className={itemClass}>
      <div className={local.timelineMeta}>
        <span className={[styles.badge, priority ? severityBadgeClass(priority.severity) : styles.badgeReady].join(' ')}>
          {priority ? ISSUE_SEVERITY_LABEL[priority.severity] : 'Step'}
        </span>
        <span>{issueFlowLabel(event.flow)}</span>
        <span className="small">{event.path}</span>
        <span className="small">{displayTime(event.created_at)}</span>
      </div>
      <p className={local.timelineMessage}>{event.message}</p>
      {priority ? <p className="small">{priority.reason}</p> : null}
      {event.detail && event.detail !== event.message ? <p className="small">{event.detail}</p> : null}
    </li>
  );
}
