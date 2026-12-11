'use client';

import { fetchPlatformOwners, type PlatformOwnerRow } from '@/api/platform-admin';
import { deleteMarketingLead, fetchMarketing, saveMarketingLeads, saveMarketingSpend } from '@/api/marketing';
import { PageSkeleton } from '@/components/Loading';
import { useToastOnError } from '@/hooks/useToastOnError';
import { keys, queryClient } from '@/lib/query';
import { normalizeEmail, normalizePhone, parseMetaCsv, type MetaLeadInput } from '@/lib/meta-csv';
import { toast } from '@/lib/toast';
import type { PlatformMetaLead } from '@nexpg/shared/database';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Megaphone, MessageCircle, Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import css from './marketing.module.css';

type Status = 'signed_up' | 'existing' | 'pending';
type Matched = { lead: PlatformMetaLead; owner: PlatformOwnerRow | null; status: Status };

const DEMO_LEADS: PlatformMetaLead[] = [
  { id: 'demo-1', external_id: 'demo-1', source: 'csv', full_name: 'Demo converted lead', email: 'demo.owner@example.com', phone: '9876543210', campaign: 'Example PG owner campaign', submitted_at: '2026-12-10T10:00:00Z', created_at: '2026-12-10T10:00:00Z', created_by: null },
  { id: 'demo-2', external_id: 'demo-2', source: 'csv', full_name: 'Demo pending lead', email: 'demo.pending@example.com', phone: '9876543211', campaign: 'Example PG owner campaign', submitted_at: '2026-12-11T10:00:00Z', created_at: '2026-12-11T10:00:00Z', created_by: null },
];

function matchLeads(leads: PlatformMetaLead[], owners: PlatformOwnerRow[]): Matched[] {
  return leads.map((lead) => {
    const email = normalizeEmail(lead.email);
    const phone = normalizePhone(lead.phone);
    const emailMatches = email ? owners.filter((o) => normalizeEmail(o.email) === email) : [];
    const phoneMatches = phone ? owners.filter((o) => normalizePhone(o.phone) === phone) : [];
    const owner = emailMatches.length === 1 ? emailMatches[0] : phoneMatches.length === 1 ? phoneMatches[0] : null;
    const status: Status = !owner ? 'pending' : new Date(owner.created_at).getTime() >= new Date(lead.submitted_at).getTime() ? 'signed_up' : 'existing';
    return { lead, owner, status };
  });
}

const formatTime = (value: string) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

export default function PlatformMarketingPage() {
  const marketing = useQuery({ queryKey: keys.platformMarketing, queryFn: fetchMarketing, refetchInterval: 60_000 });
  const owners = useQuery({ queryKey: keys.platformOwners, queryFn: fetchPlatformOwners, refetchInterval: 60_000 });
  useToastOnError(marketing.error, 'Could not load marketing data');
  useToastOnError(owners.error, 'Could not load owner signups');
  const [demo, setDemo] = useState(false);
  const [filter, setFilter] = useState<'all' | Status>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [metaConfigured, setMetaConfigured] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [spend, setSpend] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [campaign, setCampaign] = useState('');
  const migratingLegacy = useRef(false);

  useEffect(() => { if (marketing.data) setSpend(marketing.data.spend ? String(marketing.data.spend) : ''); }, [marketing.data]);
  useEffect(() => {
    void fetch('/api/platform/marketing/sync').then((response) => response.json()).then((data: { configured?: boolean }) => setMetaConfigured(Boolean(data.configured))).catch(() => {});
  }, []);
  useEffect(() => {
    if (!marketing.data || migratingLegacy.current) return;
    const old = localStorage.getItem('runmypg_meta_leads_v1');
    if (!old) return;
    migratingLegacy.current = true;
    try {
      const legacy = JSON.parse(old) as { id: string; name: string; email: string; phone: string; campaign: string; createdAt: string }[];
      if (!Array.isArray(legacy)) return;
      const items: MetaLeadInput[] = legacy.map((lead) => ({
        external_id: `legacy:${lead.id}`, source: 'manual' as const, full_name: lead.name || 'Meta lead',
        email: normalizeEmail(lead.email), phone: normalizePhone(lead.phone),
        campaign: lead.campaign || 'Unknown campaign',
        submitted_at: Number.isFinite(Date.parse(lead.createdAt)) ? new Date(lead.createdAt).toISOString() : new Date().toISOString(),
      })).filter((lead) => Boolean(lead.email || lead.phone));
      void (items.length ? saveMarketingLeads(items) : Promise.resolve()).then(() => {
        localStorage.removeItem('runmypg_meta_leads_v1');
        void queryClient.invalidateQueries({ queryKey: keys.platformMarketing });
      }).catch(() => { migratingLegacy.current = false; });
    } catch { migratingLegacy.current = false; }
  }, [marketing.data]);

  const demoOwner = useMemo(() => ({
    id: 'demo-owner', email: 'demo.owner@example.com', full_name: 'Demo Owner', phone: '9876543210',
    is_active: true, created_at: '2026-12-10T12:00:00Z', deactivated_at: null,
    building_count: 0, active_tenant_count: 0, latest_apk_status: null,
  } satisfies PlatformOwnerRow), []);
  const leadRows = demo ? DEMO_LEADS : (marketing.data?.leads ?? []);
  const ownerRows = demo ? [demoOwner] : (owners.data ?? []);
  const matched = useMemo(() => matchLeads(leadRows, ownerRows), [leadRows, ownerRows]);
  const signedUp = matched.filter((x) => x.status === 'signed_up').length;
  const existing = matched.filter((x) => x.status === 'existing').length;
  const pending = matched.filter((x) => x.status === 'pending').length;
  const filtered = matched.filter((x) => filter === 'all' || x.status === filter);
  const funnel = demo ? { ad_visitors: 24, ad_visitors_7d: 24, ad_owners: 1, ad_owners_7d: 1, ad_owner_rows: [] } : marketing.data?.funnel;
  const spendAmount = demo ? 300 : marketing.data?.spend ?? 0;

  const refresh = () => { void queryClient.invalidateQueries({ queryKey: keys.platformMarketing }); };

  const addLead = async (event: FormEvent) => {
    event.preventDefault();
    const em = normalizeEmail(email);
    const ph = normalizePhone(phone);
    if (!em && !ph) { toast.error('Enter a valid email or 10-digit phone number.'); return; }
    const item: MetaLeadInput = {
      external_id: `manual:${crypto.randomUUID()}`, source: 'manual',
      full_name: name.trim() || 'Meta lead', email: em, phone: ph,
      campaign: campaign.trim() || 'Unknown campaign', submitted_at: new Date().toISOString(),
    };
    setBusy(true);
    try {
      await saveMarketingLeads([item]); refresh(); setShowAdd(false);
      setName(''); setEmail(''); setPhone(''); setCampaign('');
      toast.success('Lead saved for all platform admins.');
    } catch { toast.error('Could not save lead. Apply the marketing database migration first.'); }
    finally { setBusy(false); }
  };

  const importCsv = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5_000_000) { toast.error('CSV must be under 5 MB.'); return; }
    const { leads, skipped } = parseMetaCsv(await file.text());
    if (!leads.length) { toast.error('No valid leads. Check Meta Leads Center CSV columns.'); return; }
    setBusy(true);
    try {
      await saveMarketingLeads(leads); refresh();
      toast.success(`Processed ${leads.length} leads${skipped ? `; skipped ${skipped} invalid rows` : ''}. Duplicate Meta IDs were ignored.`);
    } catch { toast.error('Could not import CSV. Apply the marketing database migration first.'); }
    finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Remove this imported lead?')) return;
    try { await deleteMarketingLead(id); refresh(); toast.success('Lead removed.'); }
    catch { toast.error('Could not remove lead.'); }
  };

  const saveSpend = async () => {
    const amount = Number(spend);
    if (!Number.isFinite(amount) || amount < 0) { toast.error('Enter a valid spend amount.'); return; }
    try { await saveMarketingSpend(amount); refresh(); toast.success('Ad spend saved.'); }
    catch { toast.error('Could not save spend.'); }
  };

  const syncMeta = async () => {
    setSyncing(true);
    try {
      const response = await fetch('/api/platform/marketing/sync', { method: 'POST' });
      const result = await response.json() as { processed?: number; hasMore?: boolean; error?: string };
      if (!response.ok) throw new Error(result.error || 'Meta sync failed');
      refresh();
      toast.success(`Processed ${result.processed ?? 0} Meta leads${result.hasMore ? '; more pages remain' : ''}.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Meta sync failed'); }
    finally { setSyncing(false); }
  };

  if (marketing.isLoading || owners.isLoading) return <PageSkeleton variant="stats" />;

  return <div className={css.page}>
    <div className={css.notice}>
      <div><strong>Meta connection: {metaConfigured ? 'Credentials configured' : 'CSV mode'}</strong><p>{metaConfigured ? 'Sync your Meta form leads on demand. Token access is checked during sync.' : 'Add server credentials later to enable Meta API sync. Import a Leads Center CSV now.'} Ad visits and signups appear only after analytics consent. Android installs and app opens are not measured here.</p></div>
      <div className={css.actions}>{metaConfigured && <button type="button" onClick={() => void syncMeta()} disabled={syncing || demo} className={css.primary}>{syncing ? 'Syncing…' : 'Sync Meta leads'}</button>}<button type="button" onClick={() => { setDemo((value) => !value); setFilter('all'); }} className={css.outline}>{demo ? 'Exit demo' : 'Preview demo'}</button></div>
    </div>
    {demo && <div className={css.demoBanner}>DEMO PREVIEW — all numbers and contacts below are examples. Nothing was added to the database.</div>}
    {marketing.error && !demo && <div className={css.error}>Marketing data is unavailable. Apply <code>20261211100000_marketing_attribution.sql</code> to Supabase and refresh.</div>}

    <section className={css.section}>
      <div className={css.sectionHead}><div><h2>Ad to signup journey</h2><p>First-party attribution from visitors who allowed optional analytics. A signup means account created, not Android app opened.</p></div></div>
      <div className={css.stats}>
        <div className={css.stat}><span>Meta-tagged visitors</span><strong>{funnel?.ad_visitors ?? '—'}</strong><small>Paid UTM or fbclid, all time</small></div>
        <div className={css.stat}><span>Meta-tagged · 7 days</span><strong>{funnel?.ad_visitors_7d ?? '—'}</strong><small>Unique consenting browsers</small></div>
        <div className={css.stat}><span>Attributed accounts</span><strong>{funnel?.ad_owners ?? '—'}</strong><small>Created from Meta tagged visit</small></div>
        <div className={css.stat}><span>Attributed accounts · 7 days</span><strong>{funnel?.ad_owners_7d ?? '—'}</strong><small>Account created, not app use</small></div>
      </div>
      {!demo && funnel?.ad_owner_rows.length ? <div className={css.signupList}><strong>Recent attributed signups</strong>{funnel.ad_owner_rows.slice(0, 5).map((row) => <span key={row.id}>{row.full_name || row.email} · {row.signup_utm_campaign || row.signup_utm_source || 'Meta'} · {formatTime(row.created_at)}</span>)}</div> : null}
    </section>

    <section className={css.section}>
      <div className={css.sectionHead}><div><h2>Meta Leads Center</h2><p>Imported form leads are matched to owner accounts by email, or by a unique phone number. Existing accounts are shown separately.</p></div></div>
      <div className={css.stats}>
        <div className={css.stat}><span>Imported leads</span><strong>{matched.length}</strong><small>Shared across admins</small></div>
        <div className={css.stat}><span>Created account after lead</span><strong>{signedUp}</strong><small>{matched.length ? `${Math.round(signedUp / matched.length * 100)}% of leads` : 'No leads yet'}</small></div>
        <div className={css.stat}><span>Already had account</span><strong>{existing}</strong><small>Before lead submission</small></div>
        <div className={css.stat}><span>Awaiting signup</span><strong>{pending}</strong><small>Eligible for follow-up</small></div>
      </div>
      <div className={css.toolbar}>
        <div className={css.actions}>
          <button type="button" className={css.primary} onClick={() => setShowAdd((value) => !value)} disabled={demo || busy}><Plus size={16} /> Add lead</button>
          <label className={css.outline}><Upload size={16} /> Import Meta CSV<input type="file" accept=".csv,text/csv" disabled={demo || busy} onChange={(e) => { void importCsv(e.target.files?.[0]); e.target.value = ''; }} hidden /></label>
        </div>
        <div className={css.spend}><label htmlFor="ad-spend">Actual ad spend (₹)</label><input id="ad-spend" type="number" min="0" step="0.01" placeholder="Enter amount" value={demo ? '300' : spend} disabled={demo} onChange={(e) => setSpend(e.target.value)} /><button type="button" className={css.outline} onClick={saveSpend} disabled={demo}>Save</button></div>
      </div>
      {spendAmount > 0 && <p className={css.costs}>Cost per imported lead: <strong>{matched.length ? money(spendAmount / matched.length) : '—'}</strong> · Cost per new account from leads: <strong>{signedUp ? money(spendAmount / signedUp) : '—'}</strong>. Spend is entered manually and is not synced from Meta.</p>}
      {showAdd && !demo && <form onSubmit={addLead} className={css.form}>
        <input aria-label="Lead name" placeholder="Owner name" value={name} onChange={(e) => setName(e.target.value)} />
        <input aria-label="Lead email" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input aria-label="Lead phone" type="tel" placeholder="Phone (10 digits)" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input aria-label="Campaign name" placeholder="Campaign name" value={campaign} onChange={(e) => setCampaign(e.target.value)} />
        <button type="submit" className={css.primary} disabled={busy}>Save lead</button>
      </form>}
      <div className={css.filters}>{(['all', 'signed_up', 'existing', 'pending'] as const).map((key) => <button key={key} type="button" className={filter === key ? css.filterActive : css.filter} onClick={() => setFilter(key)}>{key === 'all' ? `All (${matched.length})` : key === 'signed_up' ? `Signed up (${signedUp})` : key === 'existing' ? `Existing (${existing})` : `Pending (${pending})`}</button>)}</div>
      <div className={css.tableWrap}><table className={css.table}><thead><tr><th>Lead</th><th>Contact</th><th>Campaign</th><th>Account status</th><th>Action</th></tr></thead><tbody>
        {filtered.length === 0 ? <tr><td colSpan={5} className={css.empty}><Megaphone size={26} /><strong>No leads in this view</strong><span>Import a Meta Leads Center CSV or add a lead to check account creation.</span></td></tr> : filtered.map(({ lead, owner, status }) => {
          const phone10 = normalizePhone(lead.phone);
          const waText = encodeURIComponent(`Hi ${lead.full_name}, thanks for your interest in RunMyPG. You can create your free PG management account here: https://www.runmypg.in/signup?utm_source=meta&utm_medium=lead_followup&utm_campaign=${encodeURIComponent(lead.campaign)}`);
          return <tr key={lead.id}><td><strong>{lead.full_name}</strong><small>{formatTime(lead.submitted_at)} · {lead.source === 'api' ? 'Meta API' : lead.source === 'csv' ? 'CSV' : 'Manual'}</small></td><td>{lead.email || '—'}<small>{lead.phone || '—'}</small></td><td>{lead.campaign}</td><td>{status === 'signed_up' ? <span className={css.success}><CheckCircle2 size={14} /> Account created</span> : status === 'existing' ? <span className={css.neutral}><CheckCircle2 size={14} /> Existing account</span> : <span className={css.pending}><Clock size={14} /> Awaiting signup</span>}{owner && <small>{owner.email}</small>}</td><td><div className={css.rowActions}>{status === 'pending' && phone10 && <a href={`https://wa.me/91${phone10}?text=${waText}`} target="_blank" rel="noreferrer" className={css.whatsapp}><MessageCircle size={14} /> WhatsApp</a>}{!demo && <button type="button" aria-label={`Remove ${lead.full_name}`} onClick={() => void remove(lead.id)} className={css.delete}><Trash2 size={16} /></button>}</div></td></tr>;
        })}
      </tbody></table></div>
    </section>
  </div>;
}
