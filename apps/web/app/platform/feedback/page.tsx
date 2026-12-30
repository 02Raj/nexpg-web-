'use client';

import {
  feedbackKindLabel,
  fetchPlatformFeedback,
  updatePlatformFeedback,
  type PlatformFeedback,
} from '@/api/feedback';
import { PageSkeleton } from '@/components/Loading';
import { prettyDate, prettyDateTime, rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useToastOnError } from '@/hooks/useToastOnError';
import {
  FEEDBACK_PRIORITIES,
  FEEDBACK_STATUSES,
  feedbackReplyMailto,
  feedbackStatusLabel,
  isOpenFeedback,
  type FeedbackPriority,
  type FeedbackStatus,
} from '@nexpg/shared/feedback';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bug, Lightbulb, LifeBuoy, Mail, Search, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import styles from './feedback-inbox.module.css';

type StatusFilter = 'open' | Exclude<FeedbackStatus, 'read'> | 'all';
type KindFilter = 'all' | PlatformFeedback['kind'];

const KIND_ICON = { bug: Bug, problem: LifeBuoy, ux: Shuffle, feature: Lightbulb } as const;

function norm(s: FeedbackStatus): Exclude<FeedbackStatus, 'read'> {
  return s === 'read' ? 'in_progress' : s;
}

function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins || 1}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return days < 30 ? `${days}d ago` : prettyDate(iso.slice(0, 10));
}

export default function PlatformFeedbackPage() {
  const [status, setStatus] = useState<StatusFilter>('open');
  const [kind, setKind] = useState<KindFilter>('all');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useQuery({ queryKey: keys.userFeedback, queryFn: fetchPlatformFeedback });
  useToastOnError(list.error, 'Could not load feedback — apply migration 20261218100000_feedback_inbox.sql');

  const update = useMutation({
    mutationFn: (v: { id: string; patch: Parameters<typeof updatePlatformFeedback>[1]; done?: string }) =>
      updatePlatformFeedback(v.id, v.patch),
    onSuccess: async (_, v) => {
      if (v.done) toast.success(v.done);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.userFeedback }),
        queryClient.invalidateQueries({ queryKey: keys.platformDashboard }),
        queryClient.invalidateQueries({ queryKey: ['platform-alerts'] }),
      ]);
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not update feedback')),
  });

  const all = useMemo(() => list.data ?? [], [list.data]);

  const stats = useMemo(() => {
    const open = all.filter((f) => isOpenFeedback(f.status));
    const monthAgo = Date.now() - 30 * 86400000;
    return {
      open: open.length,
      fresh: all.filter((f) => f.status === 'new').length,
      high: open.filter((f) => f.priority === 'high').length,
      bugs: open.filter((f) => f.kind === 'bug').length,
      resolved30: all.filter((f) => f.status === 'resolved' && f.resolved_at && new Date(f.resolved_at).getTime() >= monthAgo).length,
    };
  }, [all]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const prio = { high: 0, normal: 1, low: 2 } as const;
    return all
      .filter((f) => (status === 'all' ? true : status === 'open' ? isOpenFeedback(f.status) : norm(f.status) === status))
      .filter((f) => (kind === 'all' ? true : f.kind === kind))
      .filter((f) =>
        !q
          ? true
          : [f.message, f.owner_email, f.owner_name, f.building_name, f.building_city]
              .filter(Boolean)
              .some((v) => String(v).toLowerCase().includes(q)),
      )
      .sort((a, b) =>
        status === 'open'
          ? prio[a.priority ?? 'normal'] - prio[b.priority ?? 'normal'] || b.created_at.localeCompare(a.created_at)
          : b.created_at.localeCompare(a.created_at),
      );
  }, [all, status, kind, search]);

  const open = all.find((f) => f.id === openId) ?? null;

  const select = (f: PlatformFeedback) => {
    setOpenId(f.id);
    if (typeof window !== 'undefined' && window.innerWidth < 1000) {
      requestAnimationFrame(() => document.getElementById('feedback-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
    // Opening a new note means someone is looking at it.
    if (f.status === 'new') update.mutate({ id: f.id, patch: { status: 'in_progress' } });
  };

  if (list.isLoading) return <PageSkeleton variant="table" />;

  const statusTabs: [StatusFilter, string][] = [
    ['open', `Open · ${stats.open}`],
    ['new', `New · ${stats.fresh}`],
    ['in_progress', 'In progress'],
    ['resolved', 'Resolved'],
    ['wont_fix', 'Won’t fix'],
    ['archived', 'Archived'],
    ['all', `All · ${all.length}`],
  ];

  return (
    <div className={styles.page}>
      <section className={styles.stats} aria-label="Feedback summary">
        <Stat label="Open" value={stats.open} tone={stats.open ? 'ochre' : undefined} />
        <Stat label="Not opened yet" value={stats.fresh} tone={stats.fresh ? 'red' : undefined} />
        <Stat label="High priority" value={stats.high} tone={stats.high ? 'red' : undefined} />
        <Stat label="Open bugs" value={stats.bugs} />
        <Stat label="Resolved (30 days)" value={stats.resolved30} tone="green" />
      </section>

      <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist" aria-label="Status">
          {statusTabs.map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={status === v}
              className={status === v ? styles.tabOn : styles.tab}
              onClick={() => setStatus(v)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.filters}>
          <select value={kind} onChange={(e) => setKind(e.target.value as KindFilter)} aria-label="Type" className={styles.select}>
            <option value="all">All types</option>
            <option value="bug">Bug</option>
            <option value="problem">Stuck</option>
            <option value="ux">Too hectic</option>
            <option value="feature">Feature idea</option>
          </select>
          <label className={styles.search}>
            <Search size={14} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search owner, PG or text" />
          </label>
        </div>
      </div>

      <div className={styles.split}>
        <ul className={styles.list} aria-label="Feedback">
          {rows.length === 0 ? (
            <li className={styles.empty}>Nothing here. {status === 'open' ? 'Inbox zero 🎉' : ''}</li>
          ) : (
            rows.map((f) => {
              const Icon = KIND_ICON[f.kind] ?? LifeBuoy;
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    className={[styles.item, openId === f.id ? styles.itemOn : '', f.status === 'new' ? styles.itemNew : '']
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => select(f)}
                  >
                    <span className={styles.itemTop}>
                      <span className={styles.kind} data-kind={f.kind}>
                        <Icon size={12} /> {feedbackKindLabel(f.kind)}
                      </span>
                      {f.priority === 'high' ? <span className={styles.high}>High</span> : null}
                      <span className={styles.itemStatus} data-status={norm(f.status)}>
                        {feedbackStatusLabel(f.status)}
                      </span>
                      <span className={styles.when}>{timeAgo(f.created_at)}</span>
                    </span>
                    <span className={styles.snippet}>{f.message}</span>
                    <span className={styles.who}>
                      {f.owner_name || f.owner_email || 'Owner'}
                      {f.building_name ? ` · ${f.building_name}` : ''} · {f.app_source}
                      {f.admin_reply ? ' · replied' : ''}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className={styles.detailCol} id="feedback-detail">
          {open ? (
            <Detail
              key={open.id}
              f={open}
              busy={update.isPending}
              onPatch={(patch, done) => update.mutate({ id: open.id, patch, done })}
            />
          ) : (
            <div className={styles.placeholder}>
              <p>Pick a note on the left to read it, reply to the owner and mark it resolved.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'red' | 'green' | 'ochre' }) {
  return (
    <div className={styles.stat}>
      <span>{label}</span>
      <strong data-tone={tone}>{value}</strong>
    </div>
  );
}

function Detail({
  f,
  busy,
  onPatch,
}: {
  f: PlatformFeedback;
  busy: boolean;
  onPatch: (patch: Parameters<typeof updatePlatformFeedback>[1], done?: string) => void;
}) {
  const [reply, setReply] = useState(f.admin_reply ?? '');
  const [note, setNote] = useState(f.admin_note ?? '');
  useEffect(() => setReply(f.admin_reply ?? ''), [f.admin_reply]);
  useEffect(() => setNote(f.admin_note ?? ''), [f.admin_note]);

  const current = norm(f.status);
  const replyChanged = reply.trim() !== (f.admin_reply ?? '');
  const noteChanged = note.trim() !== (f.admin_note ?? '');
  const mailto = reply.trim() ? feedbackReplyMailto(f, reply) : null;

  return (
    <article className={styles.detail}>
      <header className={styles.detailHead}>
        <div>
          <p className={styles.detailKicker}>
            {feedbackKindLabel(f.kind)} · {prettyDateTime(f.created_at)}
          </p>
          <h2>{f.owner_name || f.owner_email || 'Owner'}</h2>
        </div>
        <span className={styles.itemStatus} data-status={current}>
          {feedbackStatusLabel(f.status)}
        </span>
      </header>

      <blockquote className={styles.message}>{f.message}</blockquote>

      <dl className={styles.context}>
        <div>
          <dt>Email</dt>
          <dd>{f.owner_email ?? '—'}</dd>
        </div>
        <div>
          <dt>PG</dt>
          <dd>{f.building_name ? `${f.building_name}${f.building_city ? `, ${f.building_city}` : ''}` : '—'}</dd>
        </div>
        <div>
          <dt>App</dt>
          <dd>
            {f.app_source}
            {f.app_version ? ` v${f.app_version}` : ''}
            {f.page_path ? ` · ${f.page_path}` : ''}
          </dd>
        </div>
        <div>
          <dt>Owner</dt>
          <dd>
            {f.owner_buildings} PG{f.owner_buildings === 1 ? '' : 's'} · {f.owner_active_tenants} active tenants
            {f.owner_since ? ` · joined ${prettyDate(f.owner_since.slice(0, 10))}` : ''}
          </dd>
        </div>
        <div>
          <dt>History</dt>
          <dd>
            {f.owner_feedback_count} note{f.owner_feedback_count === 1 ? '' : 's'} from this owner
          </dd>
        </div>
        {f.resolved_at ? (
          <div>
            <dt>Closed</dt>
            <dd>{prettyDateTime(f.resolved_at)}</dd>
          </div>
        ) : null}
      </dl>

      <div className={styles.block}>
        <span className={styles.blockLabel}>Status</span>
        <div className={styles.segment}>
          {FEEDBACK_STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={current === s.value ? styles.segOn : styles.seg}
              disabled={busy || current === s.value}
              onClick={() => onPatch({ status: s.value }, `Marked ${s.label.toLowerCase()}.`)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.block}>
        <span className={styles.blockLabel}>Priority</span>
        <div className={styles.segment}>
          {FEEDBACK_PRIORITIES.map((p) => (
            <button
              key={p.value}
              type="button"
              className={(f.priority ?? 'normal') === p.value ? styles.segOn : styles.seg}
              disabled={busy || (f.priority ?? 'normal') === p.value}
              onClick={() => onPatch({ priority: p.value as FeedbackPriority })}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.block}>
        <label className={styles.blockLabel} htmlFor="fb-reply">
          Reply to owner <small>— shown in their app under Feedback</small>
        </label>
        <textarea
          id="fb-reply"
          className={styles.textarea}
          value={reply}
          maxLength={1000}
          rows={4}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Thanks! This is fixed now — refresh the page / update the app and try again."
        />
        {f.replied_at ? (
          <small className={styles.muted}>
            Sent {prettyDateTime(f.replied_at)} · {f.reply_seen_at ? `seen ${prettyDateTime(f.reply_seen_at)}` : 'not seen yet'}
          </small>
        ) : null}
        <div className={styles.row}>
          <button
            type="button"
            className={styles.primary}
            disabled={busy || !reply.trim() || (!replyChanged && current === 'resolved')}
            onClick={() => onPatch({ reply, status: 'resolved' }, 'Reply sent and marked resolved.')}
          >
            Reply & resolve
          </button>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy || !replyChanged}
            onClick={() => onPatch({ reply }, reply.trim() ? 'Reply saved.' : 'Reply removed.')}
          >
            Save reply only
          </button>
          {mailto ? (
            <a className={styles.secondary} href={mailto}>
              <Mail size={14} /> Email this reply
            </a>
          ) : null}
        </div>
      </div>

      <div className={styles.block}>
        <label className={styles.blockLabel} htmlFor="fb-note">
          Internal note <small>— only admins see this</small>
        </label>
        <textarea
          id="fb-note"
          className={styles.textarea}
          value={note}
          maxLength={1000}
          rows={2}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Root cause, PR link, steps to reproduce…"
        />
        <div className={styles.row}>
          <button type="button" className={styles.secondary} disabled={busy || !noteChanged} onClick={() => onPatch({ note }, 'Note saved.')}>
            Save note
          </button>
        </div>
      </div>
    </article>
  );
}
