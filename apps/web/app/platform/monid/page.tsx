'use client';

import {
  cancelMonidJob,
  deleteMonidLead,
  fetchMonidJobs,
  fetchMonidLeads,
  fetchMonidUsage,
  monidExportUrl,
  saveMonidLimits,
  startMonidJob,
  stepMonidJob,
  updateMonidLead,
  type MonidJobSummary,
  type MonidLead,
  type MonidLeadStatus,
  type MonidLimits,
  type MonidStepJob,
  type MonidUsage,
} from '@/api/monid';
import { MONID_CATEGORIES, RESULT_LIMITS, type MonidCategory } from '@/lib/monid/extract';
import { toast } from '@/lib/toast';
import { Check, Copy, Download, ExternalLink, Globe, Loader2, Mail, MapPin, MessageCircle, Phone, Square, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import platform from '../platform.module.css';
import s from './monid.module.css';

type Tab = 'find' | 'leads' | 'usage';
type TierFilter = 'premium' | 'potential' | 'basic' | 'all';

const STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const STATUS_LABEL: Record<MonidLeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  interested: 'Interested',
  follow_up: 'Follow up',
  demo_scheduled: 'Demo scheduled',
  signed_up: 'Signed up',
  not_interested: 'Not interested',
  invalid_contact: 'Invalid contact',
};

const PHASE_LABEL: Record<string, string> = {
  discover: 'Finding PGs on Google Maps',
  enrich_home: 'Reading business websites',
  enrich_contact: 'Reading contact and about pages',
  finalize: 'Sorting and saving leads',
  done: 'Done',
};

const JOB_STATUS_LABEL: Record<string, string> = {
  running: 'Running',
  completed: 'Completed',
  cancelled: 'Cancelled',
  failed: 'Failed',
  limit_reached: 'Stopped at limit',
};

const usd = (n: number | null | undefined, digits = 4) => (n == null ? '—' : `$${Number(n).toFixed(digits)}`);
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function waText(lead: MonidLead) {
  return `Hi ${lead.business_name} team, I am from RunMyPG. It is a free app for PG owners to track rent, tenants, beds and receipts in one place. Would you like a quick demo? https://www.runmypg.in`;
}

function copy(text: string, what: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success(`${what} copied`),
    () => toast.error('Could not copy'),
  );
}

export default function MonidLeadFinderPage() {
  const [tab, setTab] = useState<Tab>('find');
  const [jobs, setJobs] = useState<MonidJobSummary[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [active, setActive] = useState<MonidStepJob | null>(null);
  const [jobFilter, setJobFilter] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      const r = await fetchMonidJobs();
      setJobs(r.jobs);
      setConfigured(r.configured);
      setLoadError(null);
      return r.jobs;
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load searches');
      return [];
    }
  }, []);

  useEffect(() => {
    void loadJobs().then((list) => {
      const running = list.find((j) => j.status === 'running');
      if (running) setActive(running);
    });
  }, [loadJobs]);

  return (
    <div className={s.page}>
      <div className={s.header}>
        <h2>Monid Lead Finder</h2>
        <p>
          Finds PGs and hostels on Google Maps, then reads each business&apos;s own website (home, contact and about pages) for an
          email and a published WhatsApp number. Separate from Growth &amp; Leads; nothing there is changed.
        </p>
      </div>

      <div className={s.tabs}>
        {(
          [
            ['find', 'Find leads'],
            ['leads', 'Leads'],
            ['usage', 'Usage & limits'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" className={`${platform.filterBtn} ${tab === k ? platform.filterBtnActive : ''}`} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {loadError && <p className={s.error}>{loadError}</p>}
      {!configured && <p className={s.error}>MONID_API_KEY is not set on the server, so searches cannot run.</p>}

      {tab === 'find' && (
        <FindTab
          jobs={jobs}
          active={active}
          setActive={setActive}
          reload={loadJobs}
          configured={configured}
          openLeads={(id) => {
            setJobFilter(id);
            setTab('leads');
          }}
        />
      )}
      {tab === 'leads' && <LeadsTab jobFilter={jobFilter} clearJob={() => setJobFilter(null)} jobs={jobs} />}
      {tab === 'usage' && <UsageTab />}
    </div>
  );
}

/* ───────────────────────── Find ───────────────────────── */

function FindTab(props: {
  jobs: MonidJobSummary[];
  active: MonidStepJob | null;
  setActive: (j: MonidStepJob | null) => void;
  reload: () => Promise<MonidJobSummary[]>;
  configured: boolean;
  openLeads: (jobId: string) => void;
}) {
  const { jobs, active, setActive, reload, configured, openLeads } = props;
  const [state, setState] = useState('Haryana');
  const [city, setCity] = useState('Gurgaon');
  const [locality, setLocality] = useState('');
  const [cats, setCats] = useState<MonidCategory[]>(['pg']);
  const [keyword, setKeyword] = useState('');
  const [limit, setLimit] = useState<number>(25);
  const [starting, setStarting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const driving = useRef<string | null>(null);

  // Drive a running search one step at a time (each step is at most one Monid call).
  useEffect(() => {
    if (!active || active.status !== 'running' || driving.current === active.id) return;
    const id = active.id;
    driving.current = id;
    let stop = false;
    (async () => {
      let failures = 0;
      while (!stop) {
        try {
          const r = await stepMonidJob(id);
          failures = 0;
          if (r.job) {
            setActive(r.job);
            if (r.job.status !== 'running') break;
          } else if (r.status && r.status !== 'running') {
            break;
          } else {
            await sleep(3000); // another tab or step holds the lock
          }
        } catch (err) {
          failures += 1;
          if (failures >= 3) {
            toast.error(err instanceof Error ? err.message : 'Search step failed');
            break;
          }
          await sleep(3000);
        }
      }
      driving.current = null;
      const list = await reload();
      const done = list.find((j) => j.id === id);
      if (done && done.status !== 'running') {
        setActive(done);
        if (done.status === 'completed') toast.success('Search finished');
        else if (done.status === 'limit_reached') toast.info(done.error ?? 'Search stopped at the spend limit');
        else if (done.status === 'failed') toast.error(done.error ?? 'Search failed');
      }
    })();
    return () => {
      stop = true;
      driving.current = null;
    };
  }, [active?.id, active?.status, reload, setActive]); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    if (cats.length === 0 && !keyword.trim()) {
      toast.error('Pick a category or type a keyword');
      return;
    }
    setStarting(true);
    try {
      const r = await startMonidJob({ state, city, locality: locality || undefined, categories: cats, keyword: keyword || undefined, limit });
      setActive(r.job);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not start the search');
    } finally {
      setStarting(false);
    }
  }

  async function cancel() {
    if (!active) return;
    setCancelling(true);
    try {
      await cancelMonidJob(active.id);
      toast.info('Search cancelled. Places found so far were saved.');
      const list = await reload();
      const j = list.find((x) => x.id === active.id);
      setActive(j ?? null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not cancel');
    } finally {
      setCancelling(false);
    }
  }

  const running = active?.status === 'running';
  const toggleCat = (c: MonidCategory) => setCats((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  return (
    <>
      <section className={s.box}>
        <h3 className={s.boxTitle}>New search</h3>
        <div className={s.grid}>
          <label className={s.field}>
            State
            <input className={s.input} list="monid-states" value={state} onChange={(e) => setState(e.target.value)} />
            <datalist id="monid-states">
              {STATES.map((x) => (
                <option key={x} value={x} />
              ))}
            </datalist>
          </label>
          <label className={s.field}>
            City
            <input className={s.input} value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Gurgaon" />
          </label>
          <label className={s.field}>
            Locality (optional)
            <input className={s.input} value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="e.g. Sector 14" />
          </label>
          <label className={s.field}>
            Keyword (optional)
            <input className={s.input} value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="e.g. PG near Cyber City" />
          </label>
          <label className={s.field}>
            Results
            <select className={s.select} value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
              {RESULT_LIMITS.map((n) => (
                <option key={n} value={n}>
                  Up to {n} businesses
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={s.field}>
          Business category
          <div className={s.chips}>
            {(Object.keys(MONID_CATEGORIES) as MonidCategory[]).map((c) => (
              <button key={c} type="button" className={`${s.chip} ${cats.includes(c) ? s.chipOn : ''}`} onClick={() => toggleCat(c)}>
                {MONID_CATEGORIES[c].label}
              </button>
            ))}
          </div>
        </div>
        <div className={s.locked}>
          <span className={s.badge}>Email: business website only</span>
          <span className={s.badge}>WhatsApp: as published on website</span>
          <span className={s.badge}>Hunter · Anymailfinder · Tilion: off</span>
        </div>
        <p className={s.note}>
          Each category is one Google Maps lookup (about $0.00013). Website reading is free. A search stops on its own at the spend and call
          limits in Usage &amp; limits.
        </p>
        <div className={s.row}>
          <button type="button" className={platform.btnPrimary} onClick={start} disabled={starting || running || !configured}>
            {starting ? <Loader2 size={14} className={s.spin} /> : null}
            {running ? 'A search is running' : 'Start search'}
          </button>
        </div>
      </section>

      {active && <ProgressBox job={active} cancelling={cancelling} onCancel={cancel} onOpen={() => openLeads(active.id)} />}

      <section className={s.box}>
        <h3 className={s.boxTitle}>Search history</h3>
        {jobs.length === 0 ? (
          <p className={s.note}>No searches yet.</p>
        ) : (
          <div className={platform.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Area</th>
                  <th>Status</th>
                  <th>Premium</th>
                  <th>Potential</th>
                  <th>Basic</th>
                  <th>Calls</th>
                  <th>Cost</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => {
                  const f = j.filters as { city?: string; locality?: string; state?: string; keyword?: string };
                  const p = j.progress ?? {};
                  return (
                    <tr key={j.id}>
                      <td className={s.num}>{when(j.created_at)}</td>
                      <td>
                        {[f.locality, f.city, f.state].filter(Boolean).join(', ')}
                        {f.keyword ? <div className={s.note}>“{f.keyword}”</div> : null}
                      </td>
                      <td>
                        {JOB_STATUS_LABEL[j.status] ?? j.status}
                        {j.error && j.status !== 'completed' ? <div className={s.note}>{j.error}</div> : null}
                      </td>
                      <td className={s.num}>{p.premium ?? 0}</td>
                      <td className={s.num}>{p.potential ?? 0}</td>
                      <td className={s.num}>{p.basic ?? 0}</td>
                      <td className={s.num}>
                        {j.calls_used}/{j.max_calls}
                      </td>
                      <td className={s.num}>{usd(j.actual_cost_usd, 5)}</td>
                      <td>
                        <button type="button" className={s.miniBtn} onClick={() => openLeads(j.id)}>
                          Leads
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function ProgressBox({ job, cancelling, onCancel, onOpen }: { job: MonidStepJob; cancelling: boolean; onCancel: () => void; onOpen: () => void }) {
  const p = job.progress ?? {};
  const running = job.status === 'running';
  const costPct = Math.min(100, (Number(job.actual_cost_usd) / Math.max(Number(job.cap_usd), 1e-9)) * 100);
  const items: [string, number | undefined][] = [
    ['Maps listings seen', p.listings_seen],
    ['PG businesses', p.discovered],
    ['Not a PG / other city', p.irrelevant],
    ['Duplicates skipped', p.duplicates],
    ['Websites read', p.sites_read],
    ['Contact pages read', p.contact_pages_read],
    ['Parked domains', p.parked],
    ['Sites not reachable', p.sites_failed],
    ['Premium', p.premium],
    ['Potential', p.potential],
    ['Basic', p.basic],
    ['Already saved', p.already_saved],
  ];
  return (
    <section className={s.box}>
      <div className={s.toolbar}>
        <span className={s.phase}>
          {running ? <Loader2 size={14} className={s.spin} /> : <Check size={14} />}
          {running ? PHASE_LABEL[job.phase] ?? job.phase : JOB_STATUS_LABEL[job.status] ?? job.status}
        </span>
        <div className={s.row}>
          {running ? (
            <button type="button" className={platform.btnSecondary} onClick={onCancel} disabled={cancelling}>
              <Square size={13} /> {cancelling ? 'Cancelling…' : 'Cancel'}
            </button>
          ) : (
            <button type="button" className={platform.btnSecondary} onClick={onOpen}>
              View leads
            </button>
          )}
        </div>
      </div>
      {job.error && !running ? <p className={s.note}>{job.error}</p> : null}
      <div className={s.counters}>
        {items.map(([label, v]) => (
          <div key={label} className={s.counter}>
            <span>{label}</span>
            <strong>{v ?? 0}</strong>
          </div>
        ))}
      </div>
      <div>
        <p className={s.note}>
          Spent {usd(job.actual_cost_usd, 5)} of {usd(job.cap_usd, 2)} · {job.calls_used} of {job.max_calls} calls
        </p>
        <div className={s.meter}>
          <i style={{ width: `${costPct}%` }} />
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Leads ───────────────────────── */

function LeadsTab({ jobFilter, clearJob, jobs }: { jobFilter: string | null; clearJob: () => void; jobs: MonidJobSummary[] }) {
  const [leads, setLeads] = useState<MonidLead[] | null>(null);
  const [tier, setTier] = useState<TierFilter>('premium');
  const [status, setStatus] = useState<string>('all');
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLeads(null);
    fetchMonidLeads({ status, job: jobFilter ?? undefined })
      .then((l) => {
        setLeads(l);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load leads'));
  }, [status, jobFilter]);

  const counts = useMemo(() => {
    const c = { premium: 0, potential: 0, basic: 0, all: 0 };
    for (const l of leads ?? []) {
      if (l.tier === 'premium' || l.tier === 'potential' || l.tier === 'basic') c[l.tier] += 1;
      c.all += 1;
    }
    return c;
  }, [leads]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (leads ?? []).filter(
      (l) =>
        (tier === 'all' || l.tier === tier) &&
        (!needle || [l.business_name, l.address, l.email, l.phone_e164, l.locality].some((v) => v?.toLowerCase().includes(needle))),
    );
  }, [leads, tier, q]);

  const replace = (l: MonidLead) => setLeads((cur) => (cur ?? []).map((x) => (x.id === l.id ? l : x)));
  const job = jobFilter ? jobs.find((j) => j.id === jobFilter) : null;

  return (
    <>
      <div className={s.toolbar}>
        <div className={s.tabs}>
          {(['premium', 'potential', 'basic', 'all'] as const).map((t) => (
            <button key={t} type="button" className={`${platform.filterBtn} ${tier === t ? platform.filterBtnActive : ''}`} onClick={() => setTier(t)}>
              {t === 'all' ? 'All' : t[0].toUpperCase() + t.slice(1)} ({counts[t]})
            </button>
          ))}
        </div>
        <div className={s.row}>
          <a className={platform.btnSecondary} href={monidExportUrl({ tier, job: jobFilter ?? undefined, format: 'csv' })}>
            <Download size={13} /> CSV
          </a>
          <a className={platform.btnSecondary} href={monidExportUrl({ tier, job: jobFilter ?? undefined, format: 'xlsx' })}>
            <Download size={13} /> Excel
          </a>
        </div>
      </div>
      <div className={s.row}>
        <input className={s.input} placeholder="Search name, area, email, phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={s.select} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        {jobFilter && (
          <button type="button" className={`${s.chip} ${s.chipOn}`} onClick={clearJob}>
            Search: {job ? `${(job.filters as { city?: string }).city ?? ''}, ${when(job.created_at)}` : 'selected'} ✕
          </button>
        )}
      </div>
      <p className={s.note}>
        Premium = email and a WhatsApp number published on the business&apos;s website. Potential = email and a mobile. Basic = mobile only.
        A website-published WhatsApp number is not proof that it is registered on WhatsApp.
      </p>

      {error && <p className={s.error}>{error}</p>}
      {leads === null && !error ? (
        <p className={s.empty}>Loading leads…</p>
      ) : shown.length === 0 ? (
        <p className={s.empty}>No leads here yet.</p>
      ) : (
        <div className={s.list}>
          {shown.map((l) => (
            <LeadCard key={l.id} lead={l} onChange={replace} onDelete={() => setLeads((cur) => (cur ?? []).filter((x) => x.id !== l.id))} />
          ))}
        </div>
      )}
    </>
  );
}

function LeadCard({ lead, onChange, onDelete }: { lead: MonidLead; onChange: (l: MonidLead) => void; onDelete: () => void }) {
  const [notes, setNotes] = useState(lead.notes ?? '');
  const [busy, setBusy] = useState(false);

  async function patch(p: Parameters<typeof updateMonidLead>[1], ok?: string) {
    setBusy(true);
    try {
      onChange(await updateMonidLead(lead.id, p));
      if (ok) toast.success(ok);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  const waNumber = (lead.whatsapp_number ?? lead.phone_e164 ?? '').replace(/\D/g, '');
  const canWa = /^91[6-9]\d{9}$/.test(waNumber);

  function openWhatsApp() {
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(waText(lead))}`, '_blank', 'noopener');
    // Records the contact time only. It does not mark the number as confirmed on WhatsApp.
    void patch(lead.status === 'new' ? { status: 'contacted' } : { contacted: true });
  }

  async function remove() {
    if (!window.confirm(`Delete ${lead.business_name} from Monid leads?`)) return;
    try {
      await deleteMonidLead(lead.id);
      onDelete();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete');
    }
  }

  return (
    <article className={s.card}>
      <div className={s.cardTop}>
        <div style={{ minWidth: 0 }}>
          <h3 className={s.cardTitle}>{lead.business_name}</h3>
          <p className={s.cardMeta}>
            <span className={s.tier} data-tier={lead.tier}>
              {lead.tier === 'no_contact' ? 'No contact' : lead.tier}
            </span>
            {lead.category ? <span>{lead.category.split(',')[0]}</span> : null}
            {lead.rating != null ? (
              <span>
                ★ {lead.rating} ({lead.review_count ?? 0})
              </span>
            ) : null}
            {lead.in_growth_leads ? <span className={`${s.badge} ${s.warn}`}>Also in Growth &amp; Leads</span> : null}
          </p>
        </div>
        <select
          className={s.statusSelect}
          value={lead.status}
          disabled={busy}
          onChange={(e) => patch({ status: e.target.value as MonidLeadStatus })}
          aria-label="Lead status"
        >
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div className={s.contacts}>
        <div className={s.contact}>
          <Mail size={14} className={s.contactIcon} />
          {lead.email ? (
            <>
              <a href={`mailto:${lead.email}`}>{lead.email}</a>
              {lead.emails.length > 1 ? <span className={s.badge}>+{lead.emails.length - 1}</span> : null}
              <span className={s.end}>
                {lead.email_source_url ? (
                  <a className={s.miniBtn} href={lead.email_source_url} target="_blank" rel="noopener noreferrer" title="Page where the email was published">
                    Source <ExternalLink size={11} />
                  </a>
                ) : null}
                <button type="button" className={s.miniBtn} onClick={() => copy(lead.email!, 'Email')} aria-label="Copy email">
                  <Copy size={11} />
                </button>
              </span>
            </>
          ) : (
            <span className={s.missing}>No email on website</span>
          )}
        </div>

        <div className={s.contact}>
          <Phone size={14} className={s.contactIcon} />
          {lead.phone_e164 ? (
            <>
              <a href={`tel:${lead.phone_e164}`}>{lead.phone_e164}</a>
              <span className={s.badge}>Maps listing</span>
              <span className={s.end}>
                <button type="button" className={s.miniBtn} onClick={() => copy(lead.phone_e164!, 'Phone')} aria-label="Copy phone">
                  <Copy size={11} />
                </button>
              </span>
            </>
          ) : (
            <span className={s.missing}>No phone on listing</span>
          )}
        </div>

        <div className={s.contact}>
          <MessageCircle size={14} className={s.contactIcon} />
          {lead.whatsapp_status === 'not_found' ? (
            <span className={s.missing}>No WhatsApp published on website</span>
          ) : (
            <>
              <span>{lead.whatsapp_number}</span>
              {lead.whatsapp_status === 'confirmed_by_admin' ? (
                <span className={`${s.badge} ${s.good}`}>Confirmed by admin</span>
              ) : (
                <span className={`${s.badge} ${s.warn}`} title="Found on the business website. Not checked against WhatsApp.">
                  Published on website · not a registration check
                </span>
              )}
              {lead.whatsapp_matches_listing === false ? <span className={s.badge}>Differs from Maps phone</span> : null}
              <span className={s.end}>
                {lead.whatsapp_source_url ? (
                  <a className={s.miniBtn} href={lead.whatsapp_source_url} target="_blank" rel="noopener noreferrer">
                    Source <ExternalLink size={11} />
                  </a>
                ) : null}
              </span>
            </>
          )}
        </div>

        <div className={s.contact}>
          <Globe size={14} className={s.contactIcon} />
          {lead.website ? (
            <a href={lead.website} target="_blank" rel="noopener noreferrer">
              {lead.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
            </a>
          ) : (
            <span className={s.missing}>No website</span>
          )}
          {lead.site_status && lead.site_status !== 'read' && lead.site_status !== 'no_website' ? (
            <span className={`${s.badge} ${s.warn}`}>
              {lead.site_status === 'parked' ? 'Parked domain' : lead.site_status === 'aggregator' ? 'Listing site' : 'Could not read'}
            </span>
          ) : null}
        </div>

        <div className={s.contact}>
          <MapPin size={14} className={s.contactIcon} />
          <span style={{ whiteSpace: 'normal' }}>{lead.address ?? [lead.locality, lead.city].filter(Boolean).join(', ')}</span>
          {lead.maps_url ? (
            <span className={s.end}>
              <a className={s.miniBtn} href={lead.maps_url} target="_blank" rel="noopener noreferrer">
                Maps <ExternalLink size={11} />
              </a>
            </span>
          ) : null}
        </div>
      </div>

      <div className={s.actions}>
        <button type="button" className={s.waBtn} onClick={openWhatsApp} disabled={!canWa || busy} title={canWa ? 'Opens WhatsApp with a message you can edit' : 'No mobile number'}>
          <MessageCircle size={14} /> WhatsApp
        </button>
        {lead.whatsapp_status === 'confirmed_by_admin' ? (
          <button type="button" className={s.miniBtn} disabled={busy} onClick={() => patch({ whatsapp_confirmed: false }, 'Confirmation removed')}>
            Undo confirmed
          </button>
        ) : (
          <button
            type="button"
            className={s.miniBtn}
            disabled={busy || !canWa}
            title="Use only after you have seen this number on WhatsApp yourself"
            onClick={() => patch({ whatsapp_confirmed: true }, 'Marked as confirmed on WhatsApp')}
          >
            <Check size={11} /> I saw it on WhatsApp
          </button>
        )}
        <label className={s.field} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          Follow up
          <input
            type="date"
            className={`${s.input} ${s.small}`}
            value={lead.follow_up_on ?? ''}
            disabled={busy}
            onChange={(e) => patch({ follow_up_on: e.target.value || null })}
          />
        </label>
        <button type="button" className={s.ghostBtn} onClick={remove} aria-label="Delete lead">
          <Trash2 size={13} />
        </button>
      </div>
      {lead.last_contacted_at ? <p className={s.note}>Last contacted {when(lead.last_contacted_at)}</p> : null}
      <textarea
        className={s.notes}
        placeholder="Notes (saved when you click outside)"
        value={notes}
        maxLength={2000}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => {
          if (notes !== (lead.notes ?? '')) void patch({ notes: notes || null }, 'Notes saved');
        }}
      />
    </article>
  );
}

/* ───────────────────────── Usage ───────────────────────── */

function UsageTab() {
  const [u, setU] = useState<MonidUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limits, setLimits] = useState<MonidLimits | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    fetchMonidUsage()
      .then((r) => {
        setU(r);
        setLimits(r.settings);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load usage'));
  }, []);
  useEffect(load, [load]);

  async function save() {
    if (!limits) return;
    setSaving(true);
    try {
      const r = await saveMonidLimits(limits);
      setLimits(r.settings);
      toast.success('Limits saved');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save limits');
    } finally {
      setSaving(false);
    }
  }

  if (error) return <p className={s.error}>{error}</p>;
  if (!u || !limits) return <p className={s.empty}>Loading usage…</p>;

  const cards: [string, string, string][] = [
    ['Total spent', usd(u.totalCostUsd, 5), `${u.calls} Monid calls, billed cost`],
    ['Spent today', usd(u.todayCostUsd, 5), `Daily limit ${usd(u.settings.daily_cap_usd, 2)}`],
    [
      'Monid balance',
      u.wallet ? usd(u.wallet.balanceUsd, 4) : '—',
      u.wallet ? `Held ${usd(u.wallet.heldUsd, 4)} · live from Monid` : u.walletError ?? 'Unavailable',
    ],
    ['Cost per qualified lead', usd(u.costPerQualifiedUsd, 5), `${u.qualifiedLeads} Premium + Potential leads`],
    ['Premium', String(u.tiers.premium ?? 0), 'Email + website WhatsApp'],
    ['Potential', String(u.tiers.potential ?? 0), 'Email + mobile'],
    ['Basic', String(u.tiers.basic ?? 0), 'Mobile only'],
  ];

  return (
    <>
      <div className={platform.statGrid}>
        {cards.map(([label, value, hint]) => (
          <div key={label} className={platform.statCard}>
            <p className={platform.statLabel}>{label}</p>
            <p className={platform.statValue}>{value}</p>
            <p className={platform.statHint}>{hint}</p>
          </div>
        ))}
      </div>

      <section className={s.box}>
        <h3 className={s.boxTitle}>Spend by tool</h3>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Tool</th>
              <th>Calls</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(u.byProvider).map(([k, v]) => (
              <tr key={k}>
                <td>{k === 'discover' ? 'Google Maps places (crawl4ai)' : k === 'fetch' ? 'Website reader (TinyFish, free)' : k}</td>
                <td className={s.num}>{v.calls}</td>
                <td className={s.num}>{usd(v.costUsd, 5)}</td>
              </tr>
            ))}
            {Object.keys(u.byProvider).length === 0 ? (
              <tr>
                <td colSpan={3} className={s.note}>
                  No calls yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>

      <section className={s.box}>
        <h3 className={s.boxTitle}>Spend limits</h3>
        <div className={s.grid}>
          <label className={s.field}>
            Per search (USD, max 0.05)
            <input className={s.input} type="number" step="0.001" min={0} max={0.05} value={limits.per_search_cap_usd}
              onChange={(e) => setLimits({ ...limits, per_search_cap_usd: Number(e.target.value) })} />
          </label>
          <label className={s.field}>
            Per day (USD, max 0.50)
            <input className={s.input} type="number" step="0.01" min={0} max={0.5} value={limits.daily_cap_usd}
              onChange={(e) => setLimits({ ...limits, daily_cap_usd: Number(e.target.value) })} />
          </label>
          <label className={s.field}>
            Calls per search (max 40)
            <input className={s.input} type="number" step="1" min={1} max={40} value={limits.max_calls_per_search}
              onChange={(e) => setLimits({ ...limits, max_calls_per_search: Number(e.target.value) })} />
          </label>
        </div>
        <div className={s.locked}>
          <span className={`${s.badge} ${s.good}`}>Auto-reload: off</span>
          <span className={`${s.badge} ${s.good}`}>Wallet recharge: never from RunMyPG</span>
          <span className={`${s.badge} ${s.good}`}>Hunter, Anymailfinder, Tilion sessions: disabled</span>
        </div>
        <p className={s.note}>Every paid call is checked against these limits and the live balance before it runs.</p>
        <div className={s.row}>
          <button type="button" className={platform.btnPrimary} onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save limits'}
          </button>
        </div>
      </section>
    </>
  );
}
