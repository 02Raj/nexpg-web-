'use client';

import { prettyDateTime } from '@/lib/format';
import { buildOwnerEmail, PRODUCTION_SITE_URL } from '@/lib/owner-email';
import { getSupabase } from '@/lib/supabase/client';
import { toast } from '@/lib/toast';
import type { PlatformOwnerEmail } from '@/types/database';
import type { CheckinDraft, OwnerCheckinContext } from '@nexpg/shared/owner-checkin';
import { useQuery } from '@tanstack/react-query';
import { Mail, RotateCcw, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import styles from './checkin-email.module.css';

type DraftResponse = {
  context: OwnerCheckinContext;
  facts: { label: string; value: string }[];
  stageLabel: string;
  stageTone: 'red' | 'ochre' | 'green';
  draft: CheckinDraft;
  warning: string | null;
};

const CTA_OPTIONS: { path: string; label: string }[] = [
  { path: '/dashboard', label: 'Open your dashboard' },
  { path: '/setup/building', label: 'Add your PG' },
  { path: '/setup/rooms', label: 'Add rooms & beds' },
  { path: '/tenant/new', label: 'Add your first tenant' },
  { path: '/tools', label: 'Import tenants from Excel' },
  { path: '/bills', label: 'Open rent bills' },
  { path: '/enquiries', label: 'Open enquiries' },
  { path: '/download', label: 'Get the Android app' },
  { path: '/feedback', label: 'Tell us what’s missing' },
];

async function postJson<T>(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  return { ok: res.ok, status: res.status, data };
}

function ago(iso: string) {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3600000);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function CheckinEmailDialog({
  ownerId,
  ownerLabel,
  onClose,
  onSent,
}: {
  ownerId: string;
  ownerLabel: string;
  onClose: () => void;
  onSent: () => void;
}) {
  const [info, setInfo] = useState<DraftResponse | null>(null);
  const [loading, setLoading] = useState<'draft' | 'ai' | null>('draft');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [ctaPath, setCtaPath] = useState('/dashboard');
  const [ctaLabel, setCtaLabel] = useState('');
  const [sending, setSending] = useState(false);
  const [view, setView] = useState<'edit' | 'preview'>('edit');

  const history = useQuery({
    queryKey: ['owner-emails', ownerId],
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from('platform_owner_emails')
        .select('*')
        .eq('owner_id', ownerId)
        .order('sent_at', { ascending: false })
        .limit(10);
      if (error) return [] as PlatformOwnerEmail[];
      return (data ?? []) as PlatformOwnerEmail[];
    },
  });

  const apply = (d: CheckinDraft) => {
    setSubject(d.subject);
    setHeadline(d.headline);
    setBody(d.body);
    setCtaPath(d.ctaPath);
    setCtaLabel(d.ctaLabel);
  };

  const load = async (ai: boolean) => {
    setLoading(ai ? 'ai' : 'draft');
    setLoadError(null);
    const res = await postJson<DraftResponse>('/api/platform/owner-checkin/draft', { ownerId, ai });
    setLoading(null);
    if (!res.ok) {
      setLoadError(res.data.error ?? 'Could not build a draft');
      return;
    }
    setInfo(res.data);
    if (ai) {
      // AI rewrites subject and body only; keep the admin's headline and button.
      setSubject(res.data.draft.subject);
      setBody(res.data.draft.body);
      if (res.data.warning) toast.error(res.data.warning);
      else toast.success('AI draft ready — read it before sending.');
    } else {
      apply(res.data.draft);
    }
  };

  useEffect(() => {
    void load(false);
  }, [ownerId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sending) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, sending]);

  const preview = useMemo(
    () => buildOwnerEmail({ headline, body, ctaLabel, ctaPath, siteUrl: PRODUCTION_SITE_URL }).html,
    [headline, body, ctaLabel, ctaPath],
  );

  const canSend = subject.trim().length > 0 && body.trim().length >= 10 && !sending && Boolean(info);

  const send = async (force = false) => {
    setSending(true);
    const res = await postJson<{ needsConfirm?: boolean; lastSent?: string; to?: string }>('/api/platform/owner-checkin/send', {
      ownerId,
      subject,
      headline,
      body,
      ctaLabel,
      ctaPath,
      stage: info?.draft.stage ?? 'custom',
      force,
    });
    setSending(false);
    if (res.status === 409 && res.data.needsConfirm) {
      if (window.confirm(`This owner was already emailed ${res.data.lastSent ? ago(res.data.lastSent) : 'today'}. Send this one too?`)) {
        void send(true);
      }
      return;
    }
    if (!res.ok) {
      toast.error(res.data.error ?? 'Could not send email');
      return;
    }
    toast.success(`Email sent to ${res.data.to ?? ownerLabel}.`);
    onSent();
    onClose();
  };

  const ctx = info?.context;
  const past = history.data ?? [];

  return (
    <div className={styles.backdrop} onClick={() => !sending && onClose()}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="checkin-title" onClick={(e) => e.stopPropagation()}>
        <header className={styles.head}>
          <div>
            <h2 id="checkin-title">Check-in email</h2>
            <p>
              To <strong>{ctx?.email ?? ownerLabel}</strong>. Draft from their usage — edit anything before you send.
            </p>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close" disabled={sending}>
            <X size={18} />
          </button>
        </header>

        {loadError ? (
          <div className={styles.errorBox}>
            <p>{loadError}</p>
            <button type="button" className={styles.secondary} onClick={() => load(false)}>
              Try again
            </button>
          </div>
        ) : !info ? (
          <p className={styles.loading}>Reading {ownerLabel}’s usage…</p>
        ) : (
          <div className={styles.scroll}>
            <section className={styles.insight}>
              <div className={styles.stageRow}>
                <span className={styles.stage} data-tone={info.stageTone}>
                  {info.stageLabel}
                </span>
                <span className={styles.reason}>{info.draft.reason}</span>
              </div>
              <dl className={styles.facts}>
                {info.facts.map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
              {ctx && !ctx.is_active ? <p className={styles.warn}>This account is deactivated — they cannot sign in right now.</p> : null}
              {past[0] ? (
                <p className={styles.warn}>
                  Last emailed {ago(past[0].sent_at)}: “{past[0].subject}”
                </p>
              ) : null}
            </section>

            <div className={styles.tabs} role="tablist">
              <button type="button" role="tab" aria-selected={view === 'edit'} className={view === 'edit' ? styles.tabOn : styles.tab} onClick={() => setView('edit')}>
                Edit
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'preview'}
                className={view === 'preview' ? styles.tabOn : styles.tab}
                onClick={() => setView('preview')}
              >
                Preview
              </button>
            </div>

            <div className={styles.split} data-view={view}>
              <div className={styles.editor}>
                <label className={styles.field}>
                  <span>Subject</span>
                  <input value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} />
                </label>
                <label className={styles.field}>
                  <span>Greeting</span>
                  <input value={headline} maxLength={200} onChange={(e) => setHeadline(e.target.value)} />
                </label>
                <label className={styles.field}>
                  <span>Body</span>
                  <textarea value={body} rows={9} maxLength={5000} onChange={(e) => setBody(e.target.value)} />
                  <small>Leave a blank line between paragraphs.</small>
                </label>
                <div className={styles.grid2}>
                  <label className={styles.field}>
                    <span>Button opens</span>
                    <select
                      value={ctaPath}
                      onChange={(e) => {
                        setCtaPath(e.target.value);
                        setCtaLabel(CTA_OPTIONS.find((o) => o.path === e.target.value)?.label ?? ctaLabel);
                      }}
                    >
                      {CTA_OPTIONS.map((o) => (
                        <option key={o.path} value={o.path}>
                          {o.path}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.field}>
                    <span>Button text</span>
                    <input value={ctaLabel} maxLength={60} onChange={(e) => setCtaLabel(e.target.value)} placeholder="No button" />
                  </label>
                </div>
                <div className={styles.row}>
                  <button type="button" className={styles.secondary} disabled={loading !== null} onClick={() => load(true)}>
                    <Sparkles size={14} /> {loading === 'ai' ? 'Writing…' : 'Rewrite with AI'}
                  </button>
                  <button type="button" className={styles.ghost} disabled={loading !== null} onClick={() => apply(info.draft) }>
                    <RotateCcw size={14} /> Reset draft
                  </button>
                </div>
              </div>

              <div className={styles.previewCol}>
                <p className={styles.previewLabel}>
                  How it reads · <strong>{subject || '(no subject)'}</strong>
                </p>
                <iframe className={styles.preview} title="Email preview" srcDoc={preview} sandbox="" />
              </div>
            </div>

            {past.length > 0 ? (
              <details className={styles.history}>
                <summary>Emails sent to this owner ({past.length})</summary>
                <ul>
                  {past.map((e) => (
                    <li key={e.id}>
                      <strong>{e.subject}</strong>
                      <span>{prettyDateTime(e.sent_at)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>
        )}

        <footer className={styles.foot}>
          <button type="button" className={styles.ghost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="button" className={styles.primary} disabled={!canSend} onClick={() => send(false)}>
            <Mail size={15} /> {sending ? 'Sending…' : 'Send this email'}
          </button>
        </footer>
      </div>
    </div>
  );
}
