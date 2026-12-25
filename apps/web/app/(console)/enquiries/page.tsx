'use client';

import { addEnquiry, deleteEnquiry, fetchEnquiries, updateEnquiry } from '@/api/nexpg';
import { NoBuilding } from '@/components/NoBuilding';
import { useToastOnError } from '@/hooks/useToastOnError';
import { inr, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useBuilding } from '@/providers/BuildingProvider';
import type { Enquiry, EnquirySource, EnquiryStatus } from '@/types/database';
import {
  ENQUIRY_SOURCES,
  addDaysISO,
  enquiryCounts,
  enquiryDue,
  enquirySourceLabel,
  enquiryStatusLabel,
  enquiryWhatsAppUrl,
  isOpenEnquiry,
  quickDates,
} from '@nexpg/shared/frontdesk';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MessageCircle, Phone, Trash2, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import styles from '../frontdesk.module.css';

type Filter = 'open' | 'converted' | 'lost' | 'all';
type Patch = Parameters<typeof updateEnquiry>[1];

export default function EnquiriesPage() {
  const router = useRouter();
  const { building } = useBuilding();
  const buildingId = building?.id ?? '';
  const today = todayIST();
  const [filter, setFilter] = useState<Filter>('open');

  const q = useQuery({
    queryKey: keys.enquiries(buildingId),
    queryFn: () => fetchEnquiries(buildingId),
    enabled: Boolean(buildingId),
  });
  useToastOnError(q.error, 'Could not load enquiries');

  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.enquiries(buildingId) });

  const update = useMutation({
    mutationFn: (v: { id: string; patch: Patch; done?: string }) => updateEnquiry(v.id, v.patch),
    onSuccess: async (_, v) => {
      if (v.done) toast.success(v.done);
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not update enquiry')),
  });
  const remove = useMutation({
    mutationFn: deleteEnquiry,
    onSuccess: async () => {
      toast.success('Enquiry deleted.');
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not delete enquiry')),
  });

  const all = useMemo(() => q.data ?? [], [q.data]);
  const counts = enquiryCounts(all);
  const rows = useMemo(() => {
    const list = all.filter((e) => (filter === 'all' ? true : filter === 'open' ? isOpenEnquiry(e) : e.status === filter));
    if (filter !== 'open') return list;
    const rank = (e: Enquiry) => {
      const due = enquiryDue(e, today);
      return due?.tone === 'overdue' ? 0 : due?.tone === 'today' ? 1 : due ? 2 : 3;
    };
    return [...list].sort((a, b) => rank(a) - rank(b));
  }, [all, filter, today]);

  if (!building) return <NoBuilding />;

  const convert = (e: Enquiry) => {
    const p = new URLSearchParams({ name: e.full_name, phone: e.phone, enquiryId: e.id });
    if (e.budget) p.set('rent', String(Math.round(e.budget)));
    router.push(`/tenant/new?${p.toString()}`);
  };

  return (
    <div className={styles.page}>
      <section className={styles.summary} aria-label="Enquiry summary">
        <div className={styles.card}>
          <span>Open enquiries</span>
          <strong>{counts.open}</strong>
          <small>
            {counts.new} new · {counts.visit_booked} visits booked · {counts.visited} visited
          </small>
        </div>
        <div className={styles.card}>
          <span>Joined</span>
          <strong className={styles.green}>{counts.converted}</strong>
          <small>{counts.lost} lost</small>
        </div>
        <div className={styles.card}>
          <span>Conversion</span>
          <strong>{counts.conversion === null ? '—' : `${counts.conversion}%`}</strong>
          <small>Joined out of closed enquiries</small>
        </div>
      </section>

      <div className={styles.layout}>
        <AddEnquiryForm buildingId={buildingId} today={today} onSaved={refresh} />

        <section className={styles.panel}>
          <div className={styles.tabs} role="tablist" aria-label="Filter enquiries">
            {(
              [
                ['open', `Open · ${counts.open}`],
                ['converted', `Joined · ${counts.converted}`],
                ['lost', `Lost · ${counts.lost}`],
                ['all', `All · ${all.length}`],
              ] as [Filter, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={filter === v}
                className={filter === v ? styles.chipOn : styles.chip}
                onClick={() => setFilter(v)}
              >
                {label}
              </button>
            ))}
          </div>

          {q.isLoading ? (
            <p className={styles.empty}>Loading…</p>
          ) : rows.length === 0 ? (
            <p className={styles.empty}>
              {filter === 'open' ? 'No open enquiries. Add one when someone calls or walks in.' : 'Nothing here yet.'}
            </p>
          ) : (
            <ul className={styles.list}>
              {rows.map((e) => (
                <EnquiryCard
                  key={e.id}
                  e={e}
                  today={today}
                  buildingName={building.name}
                  busy={update.isPending || remove.isPending}
                  onPatch={(patch, done) => update.mutate({ id: e.id, patch, done })}
                  onConvert={() => convert(e)}
                  onOpenTenant={() => router.push(`/tenant/${e.converted_tenant_id}`)}
                  onDelete={() => {
                    if (window.confirm(`Delete the enquiry from ${e.full_name}?`)) remove.mutate(e.id);
                  }}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function EnquiryCard({
  e,
  today,
  buildingName,
  busy,
  onPatch,
  onConvert,
  onOpenTenant,
  onDelete,
}: {
  e: Enquiry;
  today: string;
  buildingName: string;
  busy: boolean;
  onPatch: (patch: Patch, done?: string) => void;
  onConvert: () => void;
  onOpenTenant: () => void;
  onDelete: () => void;
}) {
  const due = enquiryDue(e, today);
  const open = isOpenEnquiry(e);
  const statusTone = e.status === 'converted' ? styles.green : e.status === 'lost' ? '' : styles.ochre;

  return (
    <li className={styles.item}>
      <div className={styles.itemHead}>
        <div>
          <span className={styles.name}>{e.full_name}</span>
          <span className={styles.meta}>
            {e.phone} · {enquirySourceLabel(e.source)}
            {e.budget ? ` · ${inr(e.budget)}/mo` : ''}
            {e.sharing ? ` · ${e.sharing}-sharing` : ''}
            {e.move_in_on ? ` · moves ${prettyDate(e.move_in_on)}` : ''}
          </span>
        </div>
        <span className={`${styles.status} ${statusTone}`}>{enquiryStatusLabel(e.status)}</span>
      </div>
      {due ? (
        <span className={`${styles.due} ${due.tone === 'overdue' ? styles.red : due.tone === 'today' ? styles.ochre : ''}`}>
          {due.text}
        </span>
      ) : null}
      {e.note ? <p className={styles.note}>{e.note}</p> : null}
      <div className={styles.actions}>
        <a className={styles.action} href={`tel:${e.phone}`}>
          <Phone size={13} /> Call
        </a>
        <a className={styles.action} href={enquiryWhatsAppUrl(e, buildingName)} target="_blank" rel="noreferrer">
          <MessageCircle size={13} /> WhatsApp
        </a>
        {open ? (
          <>
            {e.status !== 'visit_booked' ? (
              <button
                type="button"
                className={styles.action}
                disabled={busy}
                onClick={() => onPatch({ status: 'visit_booked', visit_on: addDaysISO(today, 1) }, 'Visit booked for tomorrow.')}
              >
                Book visit
              </button>
            ) : null}
            {e.status !== 'visited' ? (
              <button
                type="button"
                className={styles.action}
                disabled={busy}
                onClick={() => onPatch({ status: 'visited', visit_on: e.visit_on ?? today }, 'Marked as visited.')}
              >
                Visited
              </button>
            ) : null}
            <button
              type="button"
              className={styles.action}
              disabled={busy}
              onClick={() => onPatch({ follow_up_on: addDaysISO(today, 1) }, 'Call-back set for tomorrow.')}
            >
              Call back tomorrow
            </button>
            <button
              type="button"
              className={`${styles.action} ${styles.dangerText}`}
              disabled={busy}
              onClick={() => onPatch({ status: 'lost', follow_up_on: null }, 'Marked as lost.')}
            >
              Lost
            </button>
            <button type="button" className={styles.actionPrimary} onClick={onConvert}>
              <UserPlus size={13} /> Joined → add tenant
            </button>
          </>
        ) : e.status === 'converted' && e.converted_tenant_id ? (
          <button type="button" className={styles.action} onClick={onOpenTenant}>
            Open tenant
          </button>
        ) : (
          <>
            <button type="button" className={styles.action} disabled={busy} onClick={() => onPatch({ status: 'new' }, 'Enquiry reopened.')}>
              Reopen
            </button>
            <button type="button" className={`${styles.action} ${styles.dangerText}`} disabled={busy} onClick={onDelete}>
              <Trash2 size={13} /> Delete
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function AddEnquiryForm({ buildingId, today, onSaved }: { buildingId: string; today: string; onSaved: () => Promise<unknown> }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState<EnquirySource>('call');
  const [budget, setBudget] = useState('');
  const [sharing, setSharing] = useState('');
  const [moveIn, setMoveIn] = useState('');
  const [visitOn, setVisitOn] = useState('');
  const [followUpOn, setFollowUpOn] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);

  const nameError = name.trim() ? null : 'Enter a name.';
  const phoneError = /^[6-9]\d{9}$/.test(phone) ? null : 'Enter a 10-digit mobile number.';
  const dates = quickDates(today);

  const save = useMutation({
    mutationFn: () =>
      addEnquiry(buildingId, {
        fullName: name,
        phone,
        source,
        budget: Number(budget) || null,
        sharing: Number(sharing) || null,
        moveInOn: moveIn || null,
        visitOn: visitOn || null,
        followUpOn: visitOn ? null : followUpOn || null,
        note,
      }),
    onSuccess: async (row) => {
      toast.success(`${row.full_name} saved${row.visit_on ? ` · visit ${prettyDate(row.visit_on)}` : ''}.`);
      setName('');
      setPhone('');
      setBudget('');
      setSharing('');
      setMoveIn('');
      setVisitOn('');
      setFollowUpOn('');
      setNote('');
      setTried(false);
      await onSaved();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save enquiry')),
  });

  const onSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    setTried(true);
    if (nameError || phoneError) return;
    save.mutate();
  };

  const statusPreview: EnquiryStatus = visitOn ? 'visit_booked' : 'new';

  return (
    <form className={styles.panel} onSubmit={onSubmit} noValidate>
      <h3>New enquiry</h3>
      <p className={styles.sub}>Someone called or walked in? Save them in 10 seconds so the lead is never lost.</p>

      <div className={styles.grid2}>
        <label className={styles.field}>
          <span>Name</span>
          <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-invalid={tried && Boolean(nameError)} placeholder="Who called?" />
          {tried && nameError ? <em className={styles.error}>{nameError}</em> : null}
        </label>
        <label className={styles.field}>
          <span>Phone</span>
          <input
            inputMode="numeric"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(-10))}
            aria-invalid={tried && Boolean(phoneError)}
            placeholder="98XXXXXXXX"
          />
          {tried && phoneError ? <em className={styles.error}>{phoneError}</em> : <small>10-digit mobile. You can paste +91.</small>}
        </label>
      </div>

      <span className={styles.label}>How did they find you?</span>
      <div className={styles.chips} role="radiogroup" aria-label="Source">
        {ENQUIRY_SOURCES.map((s) => (
          <button
            key={s.value}
            type="button"
            role="radio"
            aria-checked={source === s.value}
            className={source === s.value ? styles.chipOn : styles.chip}
            onClick={() => setSource(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className={styles.grid2}>
        <label className={styles.field}>
          <span>
            Budget / month <small>(optional)</small>
          </span>
          <input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))} placeholder="₹ 7000" />
        </label>
        <label className={styles.field}>
          <span>
            Sharing <small>(optional)</small>
          </span>
          <select value={sharing} onChange={(e) => setSharing(e.target.value)}>
            <option value="">Any</option>
            <option value="1">Single</option>
            <option value="2">2-sharing</option>
            <option value="3">3-sharing</option>
            <option value="4">4-sharing</option>
          </select>
        </label>
      </div>

      <label className={styles.field}>
        <span>
          Wants to move in <small>(optional)</small>
        </span>
        <input type="date" value={moveIn} min={today} onChange={(e) => setMoveIn(e.target.value)} />
      </label>

      <span className={styles.label}>Visit</span>
      <div className={styles.chips}>
        <button type="button" className={!visitOn ? styles.chipOn : styles.chip} onClick={() => setVisitOn('')}>
          Not yet
        </button>
        {dates.map((d) => (
          <button key={d.label} type="button" className={visitOn === d.value ? styles.chipOn : styles.chip} onClick={() => setVisitOn(d.value)}>
            {d.label}
          </button>
        ))}
      </div>

      {!visitOn ? (
        <>
          <span className={styles.label}>Call back</span>
          <div className={styles.chips}>
            <button type="button" className={!followUpOn ? styles.chipOn : styles.chip} onClick={() => setFollowUpOn('')}>
              No reminder
            </button>
            {dates.slice(1).map((d) => (
              <button
                key={d.label}
                type="button"
                className={followUpOn === d.value ? styles.chipOn : styles.chip}
                onClick={() => setFollowUpOn(d.value)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </>
      ) : null}

      <label className={styles.field}>
        <span>
          Note <small>(optional)</small>
        </span>
        <textarea value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Wants AC room, student, joins in Jan…" />
      </label>

      <button type="submit" className={styles.primary} disabled={save.isPending}>
        {save.isPending ? 'Saving…' : `Save as ${enquiryStatusLabel(statusPreview).toLowerCase()}`}
      </button>
    </form>
  );
}
