'use client';

import {
  addGrowthLead,
  fetchGrowthLeads,
  findLeadEmail,
  regenerateLeadEmail,
  regenerateLeadPitch,
  scrapeHubLeads,
  sendLeadEmail,
  updateGrowthLead,
  type GrowthLead,
  type ScrapeResult,
} from '@/api/leads';
import { PageSkeleton } from '@/components/Loading';
import {
  afterTouch,
  compareDue,
  dueReason,
  followUpMessage,
  adLeadMessage,
  hasOutdatedClaim,
  leadSignupUrl,
  withSignupLink,
  MAX_TOUCHES,
  todayIST,
} from '@/lib/lead-contacts';
import { toast } from '@/lib/toast';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  ExternalLink,
  Globe,
  Mail,
  MailSearch,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import platform from '../platform.module.css';
import s from './leads.module.css';

const HUBS = ['Kota', 'Bangalore', 'Delhi', 'Pune', 'Noida', 'Hyderabad', 'Indore', 'Jaipur', 'Patna'];
const STATUSES: GrowthLead['status'][] = ['new', 'contacted', 'interested', 'converted', 'rejected'];
const STATUS_LABEL: Record<GrowthLead['status'], string> = {
  new: 'New',
  contacted: 'Contacted',
  interested: 'Interested',
  converted: 'Converted',
  rejected: 'Not interested',
};
const EMAIL_SOURCE_LABEL: Record<string, string> = {
  website: 'from website',
  search: 'from Google',
  maps: 'from Maps',
  manual: 'added by you',
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BULK_FIND_LIMIT = 10;

type ContactFilter = 'today' | 'all' | 'email' | 'whatsapp' | 'both' | 'no_email';

function cleanOwnerName(owner: string | null | undefined): string {
  return (owner || '')
    .replace(/\s*(ji|garu|kaka|bhaiya|bhai|mr\.?|shri)\s*$/i, '')
    .replace(/^\s*(mr\.?|shri)\s*/i, '')
    .trim();
}

function phoneKeyOf(phone: string | null | undefined): string | null {
  const d = (phone ?? '').replace(/\D/g, '');
  return d.length >= 10 ? d.slice(-10) : null;
}

function isMobile(phone: string | null | undefined): boolean {
  const k = phoneKeyOf(phone);
  return !!k && /^[6-9]/.test(k);
}

function ratingOf(notes: string | null): string | null {
  const m = notes?.match(/⭐\s*[\d.]+\s*\(\d+ reviews\)/);
  return m ? m[0] : null;
}

function ago(iso: string | null | undefined): string {
  if (!iso) return '';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function defaultEmailBody(lead: GrowthLead): string {
  if (lead.source === 'meta_ads') return adLeadMessage(lead, 'email');
  const owner = cleanOwnerName(lead.owner_name);
  const location = lead.area ? `${lead.area}, ${lead.city}` : lead.city;
  return `Subject: Quick question about ${lead.name}\n\nHi ${owner ? `Mr. ${owner}` : 'there'},\n\nI came across ${lead.name} in ${location}.\n\nMost PG owners we talk to track rent, beds and electricity bills in a notebook or Excel. RunMyPG keeps all of it in one place: who has paid, who is due, which beds are empty, and rent reminders and receipts you send on WhatsApp in one tap. It is free to use.\n\nYou can set it up for ${lead.name} here: ${leadSignupUrl('email')}\n\nOr reply and I'll show you a 2-minute walkthrough.`;
}

function defaultWhatsApp(lead: GrowthLead): string {
  if (lead.source === 'meta_ads') return adLeadMessage(lead, 'whatsapp');
  const owner = cleanOwnerName(lead.owner_name);
  return `Hello ${owner ? `Mr. ${owner}` : 'Sir'}, reaching out about ${lead.name} in ${lead.city}.\n\nDo you still track rent and electricity in a diary? We built RunMyPG for PG owners: who has paid and who is due, empty beds on one screen, and rent reminders and receipts you send on WhatsApp in one tap. Free to use.\n\nStart here: ${leadSignupUrl('whatsapp')}\n\nOr reply and I'll share a 1-minute demo.`;
}

function splitSubject(raw: string, fallbackSubject: string): { subject: string; body: string } {
  const m = raw.match(/^\s*Subject:\s*(.+)\n+([\s\S]*)$/i);
  if (m) return { subject: m[1].trim(), body: m[2].trim() };
  return { subject: fallbackSubject, body: raw.trim() };
}

export default function PlatformLeadsPage() {
  const [leads, setLeads] = useState<GrowthLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Finder
  const [cityInput, setCityInput] = useState('Kota');
  const [findEmails, setFindEmails] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [lastRun, setLastRun] = useState<(ScrapeResult & { city: string }) | null>(null);

  // Filters
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | GrowthLead['status']>('all');
  const [contactFilter, setContactFilter] = useState<ContactFilter>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Per-lead UI
  const [openEditor, setOpenEditor] = useState<Record<string, 'whatsapp' | 'email' | undefined>>({});
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [findingIds, setFindingIds] = useState<Set<string>>(new Set());
  const [bulkFinding, setBulkFinding] = useState<{ done: number; total: number } | null>(null);
  const [editEmail, setEditEmail] = useState<{ id: string; value: string } | null>(null);
  const [editPhone, setEditPhone] = useState<{ id: string; value: string } | null>(null);
  // Follow-up drafts are edited locally (ai_pitch/email_body hold the first message).
  const [followDrafts, setFollowDrafts] = useState<Record<string, string>>({});

  // Modals
  const [showAdd, setShowAdd] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newLead, setNewLead] = useState({ name: '', owner_name: '', phone: '', email: '', city: 'Kota', area: '' });
  const [emailModal, setEmailModal] = useState<{
    lead: GrowthLead;
    to: string;
    subject: string;
    headline: string;
    body: string;
  } | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);

  const replaceLead = (updated: GrowthLead) =>
    setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  const patchLocal = (id: string, patch: Partial<GrowthLead>) =>
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const loadLeads = async () => {
    try {
      const data = await fetchGrowthLeads();
      setLeads(data);
      // Open on today's work when there is any.
      if (data.some((l) => dueReason(l))) setContactFilter('today');
      setLoadError(null);
    } catch {
      setLoadError('Could not load leads. Refresh to try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLeads();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [query, cityFilter, statusFilter, contactFilter, pageSize]);

  const cities = useMemo(
    () => Array.from(new Set(leads.map((l) => l.city.trim()).filter(Boolean))).sort(),
    [leads]
  );

  const today = todayIST();
  const stats = useMemo(
    () => ({
      due: leads.filter((l) => dueReason(l, today)).length,
      followUps: leads.filter((l) => dueReason(l, today) === 'follow_up').length,
      total: leads.length,
      email: leads.filter((l) => l.email).length,
      whatsapp: leads.filter((l) => isMobile(l.phone)).length,
      new: leads.filter((l) => l.status === 'new').length,
      contacted: leads.filter((l) => l.status === 'contacted').length,
      interested: leads.filter((l) => l.status === 'interested').length,
      converted: leads.filter((l) => l.status === 'converted').length,
    }),
    [leads, today]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const list = leads.filter((l) => {
      if (cityFilter !== 'all' && l.city.trim() !== cityFilter) return false;
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      const hasEmail = !!l.email;
      const hasWa = isMobile(l.phone);
      if (contactFilter === 'email' && !hasEmail) return false;
      if (contactFilter === 'whatsapp' && !hasWa) return false;
      if (contactFilter === 'both' && !(hasEmail && hasWa)) return false;
      if (contactFilter === 'no_email' && hasEmail) return false;
      if (contactFilter === 'today' && !dueReason(l, today)) return false;
      if (q) {
        const hay = `${l.name} ${l.area ?? ''} ${l.city} ${l.email ?? ''} ${l.owner_name ?? ''}`.toLowerCase();
        const phoneHit = qDigits.length >= 3 && (l.phone ?? '').includes(qDigits);
        if (!hay.includes(q) && !phoneHit) return false;
      }
      return true;
    });
    return contactFilter === 'today' ? [...list].sort(compareDue) : list;
  }, [leads, query, cityFilter, statusFilter, contactFilter, today]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const missingEmail = useMemo(
    () => filtered.filter((l) => !l.email && !l.email_checked_at && !l.do_not_contact && !l.id.startsWith('local_')),
    [filtered]
  );

  // ── Finder ──
  const onScrape = async (restart = false) => {
    const city = cityInput.trim();
    if (city.length < 2) {
      toast.error('Type a city name');
      return;
    }
    setScraping(true);
    try {
      const res = await scrapeHubLeads(city, { findEmails, restart });
      setLastRun({ ...res, city });
      if (res.leads.length > 0) {
        setLeads((prev) => [...res.leads, ...prev.filter((p) => !res.leads.some((n) => n.id === p.id))]);
        setCityFilter('all');
        setStatusFilter('all');
        setContactFilter('all');
        setQuery('');
        setPage(1);
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not fetch leads');
    } finally {
      setScraping(false);
    }
  };

  // ── Email discovery ──
  const runFindEmail = async (lead: GrowthLead, quiet = false) => {
    setFindingIds((prev) => new Set(prev).add(lead.id));
    try {
      const res = await findLeadEmail(lead.id);
      replaceLead(res.lead);
      if (!quiet) {
        if (res.found) toast.success(`Found ${res.email} (${EMAIL_SOURCE_LABEL[res.source ?? ''] ?? 'found'})`);
        else toast.info(`No public email found for ${lead.name}. You can add one by hand.`);
      }
      return res.found;
    } catch (err) {
      if (!quiet) toast.error(err instanceof Error ? err.message : 'Search failed');
      return false;
    } finally {
      setFindingIds((prev) => {
        const next = new Set(prev);
        next.delete(lead.id);
        return next;
      });
    }
  };

  const onBulkFind = async () => {
    const batch = missingEmail.slice(0, BULK_FIND_LIMIT);
    if (batch.length === 0) return;
    setBulkFinding({ done: 0, total: batch.length });
    let found = 0;
    for (let i = 0; i < batch.length; i++) {
      if (await runFindEmail(batch[i], true)) found += 1;
      setBulkFinding({ done: i + 1, total: batch.length });
    }
    setBulkFinding(null);
    toast.success(`Checked ${batch.length} leads, found ${found} email${found === 1 ? '' : 's'}.`);
  };

  const saveEmail = async (lead: GrowthLead, value: string) => {
    const email = value.trim().toLowerCase();
    if (email && !EMAIL_RE.test(email)) {
      toast.error('That email does not look right');
      return;
    }
    try {
      replaceLead(await updateGrowthLead(lead.id, { email: email || null }));
      setEditEmail(null);
      toast.success(email ? 'Email saved' : 'Email removed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save email');
    }
  };

  const savePhone = async (lead: GrowthLead, value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits && digits.length < 10) {
      toast.error('Enter a 10-digit number');
      return;
    }
    try {
      replaceLead(await updateGrowthLead(lead.id, { phone: digits ? digits.slice(-10) : null }));
      setEditPhone(null);
      toast.success('Phone saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save phone');
    }
  };

  // ── Outreach ──
  const markContacted = async (lead: GrowthLead) => {
    const patch: Partial<GrowthLead> = afterTouch(lead);
    setFollowDrafts((prev) => {
      const next = { ...prev };
      delete next[lead.id];
      return next;
    });
    patchLocal(lead.id, patch);
    try {
      replaceLead(await updateGrowthLead(lead.id, patch));
    } catch {
      // keep the optimistic update; it's only a label
    }
  };

  const isFollowUp = (lead: GrowthLead) => (lead.touch_count ?? 0) >= 1;
  const draftFor = (lead: GrowthLead, channel: 'whatsapp' | 'email'): string => {
    if (isFollowUp(lead)) return followDrafts[`${lead.id}:${channel}`] ?? followUpMessage(lead, channel);
    if (channel === 'email') return lead.email_body && !hasOutdatedClaim(lead.email_body) ? lead.email_body : defaultEmailBody(lead);
    return lead.ai_pitch && !hasOutdatedClaim(lead.ai_pitch) ? lead.ai_pitch : defaultWhatsApp(lead);
  };

  const onWhatsApp = (lead: GrowthLead) => {
    const key = phoneKeyOf(lead.phone);
    if (!key || !isMobile(lead.phone)) {
      toast.error('This number looks like a landline. Call it instead.');
      return;
    }
    const message = withSignupLink(draftFor(lead, 'whatsapp').trim() || defaultWhatsApp(lead), 'whatsapp');
    window.open(`https://wa.me/91${key}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    void markContacted(lead);
  };

  const onEmail = (lead: GrowthLead) => {
    const owner = cleanOwnerName(lead.owner_name);
    const { subject, body } = splitSubject(
      draftFor(lead, 'email').trim() || defaultEmailBody(lead),
      `Quick question about ${lead.name}`
    );
    const bodyWithLink = withSignupLink(body, 'email');
    setEmailModal({
      lead,
      to: lead.email ?? '',
      subject,
      headline: `Hello ${owner || lead.name}`,
      body: bodyWithLink,
    });
  };

  const onSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailModal) return;
    const to = emailModal.to.trim();
    if (!EMAIL_RE.test(to)) {
      toast.error('Enter a valid email address');
      return;
    }
    setSendingEmail(true);
    try {
      const { lead } = await sendLeadEmail({
        leadId: emailModal.lead.id,
        to,
        subject: emailModal.subject.trim(),
        headline: emailModal.headline.trim(),
        body: emailModal.body.trim(),
      });
      setFollowDrafts((prev) => {
        const next = { ...prev };
        delete next[`${emailModal.lead.id}:email`];
        return next;
      });
      if (lead) replaceLead(lead);
      else
        patchLocal(emailModal.lead.id, {
          email: to,
          status: emailModal.lead.status === 'new' ? 'contacted' : emailModal.lead.status,
          last_contacted_at: new Date().toISOString(),
        });
      toast.success(`Email sent to ${to}`);
      setEmailModal(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send email');
    } finally {
      setSendingEmail(false);
    }
  };

  const onDraftChange = (lead: GrowthLead, channel: 'whatsapp' | 'email', value: string) => {
    if (isFollowUp(lead)) setFollowDrafts((prev) => ({ ...prev, [`${lead.id}:${channel}`]: value }));
    else patchLocal(lead.id, channel === 'email' ? { email_body: value } : { ai_pitch: value });
  };

  const onDraftBlur = async (lead: GrowthLead, channel: 'whatsapp' | 'email', value: string) => {
    if (isFollowUp(lead)) return;
    const id = lead.id;
    try {
      await updateGrowthLead(id, channel === 'email' ? { email_body: value } : { ai_pitch: value });
    } catch {
      toast.error('Could not save the message');
    }
  };

  const onRegenerate = async (lead: GrowthLead, channel: 'whatsapp' | 'email') => {
    setGeneratingId(lead.id);
    try {
      if (channel === 'email') patchLocal(lead.id, { email_body: await regenerateLeadEmail(lead.id) });
      else patchLocal(lead.id, { ai_pitch: await regenerateLeadPitch(lead.id) });
      toast.success('New draft written');
    } catch {
      toast.error('AI could not write a draft right now');
    } finally {
      setGeneratingId(null);
    }
  };

  const onStatus = async (lead: GrowthLead, status: GrowthLead['status']) => {
    patchLocal(lead.id, { status });
    try {
      replaceLead(await updateGrowthLead(lead.id, { status }));
    } catch {
      patchLocal(lead.id, { status: lead.status });
      toast.error('Could not change status');
    }
  };

  const onToggleDnc = async (lead: GrowthLead) => {
    const next = !lead.do_not_contact;
    if (next && !window.confirm(`Mark ${lead.name} as "do not contact"? Email sending will be blocked for this lead.`)) return;
    try {
      replaceLead(await updateGrowthLead(lead.id, { do_not_contact: next }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update');
    }
  };

  const onAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const phoneDigits = newLead.phone.replace(/\D/g, '');
    const email = newLead.email.trim();
    if (!newLead.name.trim() || !newLead.city.trim()) {
      toast.error('PG name and city are required');
      return;
    }
    if (phoneDigits.length < 10 && !email) {
      toast.error('Add a 10-digit phone number or an email');
      return;
    }
    if (email && !EMAIL_RE.test(email)) {
      toast.error('That email does not look right');
      return;
    }
    setAdding(true);
    try {
      const lead = await addGrowthLead(
        {
          name: newLead.name.trim(),
          owner_name: newLead.owner_name.trim() || undefined,
          phone: phoneDigits || undefined,
          email: email || undefined,
          city: newLead.city.trim(),
          area: newLead.area.trim() || undefined,
        },
        true
      );
      setLeads((prev) => [lead, ...prev]);
      setShowAdd(false);
      setNewLead({ name: '', owner_name: '', phone: '', email: '', city: newLead.city, area: '' });
      toast.success('Lead added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add lead');
    } finally {
      setAdding(false);
    }
  };

  const statCards: Array<{ label: string; value: number; active: boolean; onClick: () => void }> = [
    { label: 'To do today', value: stats.due, active: contactFilter === 'today', onClick: () => { setContactFilter('today'); setStatusFilter('all'); } },
    { label: 'All leads', value: stats.total, active: contactFilter === 'all' && statusFilter === 'all', onClick: () => { setContactFilter('all'); setStatusFilter('all'); } },
    { label: 'With email', value: stats.email, active: contactFilter === 'email', onClick: () => setContactFilter('email') },
    { label: 'On WhatsApp', value: stats.whatsapp, active: contactFilter === 'whatsapp', onClick: () => setContactFilter('whatsapp') },
    { label: 'New', value: stats.new, active: statusFilter === 'new', onClick: () => setStatusFilter('new') },
    { label: 'Contacted', value: stats.contacted, active: statusFilter === 'contacted', onClick: () => setStatusFilter('contacted') },
    { label: 'Interested', value: stats.interested, active: statusFilter === 'interested', onClick: () => setStatusFilter('interested') },
    { label: 'Converted', value: stats.converted, active: statusFilter === 'converted', onClick: () => setStatusFilter('converted') },
  ];

  return (
    <div className={s.page}>
      <div className={s.header}>
        <h2>Growth &amp; Leads</h2>
        <p>
          Find PG and hostel owners from Google Maps, get their phone and a real public email, and reach out on
          WhatsApp or email. PGs already in your list are skipped automatically.
        </p>
      </div>

      {/* ── Finder ── */}
      <section className={s.finder} aria-label="Find new PG leads">
        <p className={s.finderTitle}>Find new PGs in a city</p>
        <div className={s.finderRow}>
          <input
            className={s.cityInput}
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !scraping) void onScrape();
            }}
            placeholder="Type any city, e.g. Dehradun"
            disabled={scraping}
            aria-label="City"
          />
          <button type="button" className={platform.btnPrimary} onClick={() => void onScrape()} disabled={scraping}>
            <Sparkles size={14} className={scraping ? s.spin : undefined} />
            {scraping ? 'Searching Google Maps…' : 'Find new PGs'}
          </button>
          <label className={s.check}>
            <input type="checkbox" checked={findEmails} onChange={(e) => setFindEmails(e.target.checked)} disabled={scraping} />
            Also look for emails
          </label>
        </div>
        <div className={s.hubChips}>
          {HUBS.map((hub) => (
            <button
              key={hub}
              type="button"
              className={`${s.hubChip} ${cityInput.trim().toLowerCase() === hub.toLowerCase() ? s.hubChipActive : ''}`}
              onClick={() => setCityInput(hub)}
              disabled={scraping}
            >
              {hub}
            </button>
          ))}
        </div>
        <p className={s.hint}>
          Each click searches the next areas and pages of that city (boys PG, girls PG, hostels, localities), so
          clicking again brings different PGs. Emails come only from the PG&apos;s own website or public Google
          results. Nothing is guessed. {scraping ? 'This can take up to a minute.' : ''}
        </p>
        {lastRun ? (
          <div className={s.result} role="status">
            <strong>{lastRun.city}:</strong>
            <span className={`${s.resultPill} ${lastRun.inserted > 0 ? s.pillGood : ''}`}>{lastRun.inserted} new</span>
            <span className={s.resultPill}>
              <Phone size={11} /> {lastRun.withPhone}
            </span>
            <span className={s.resultPill}>
              <Mail size={11} /> {lastRun.withEmail}
            </span>
            <span className={`${s.resultPill} ${s.pillMuted}`}>{lastRun.duplicates} duplicates skipped</span>
            {lastRun.noContact > 0 ? (
              <span className={`${s.resultPill} ${s.pillMuted}`}>{lastRun.noContact} without any contact</span>
            ) : null}
            <span className={s.hint}>
              Searched {lastRun.progress.step} of {lastRun.progress.total} searches for this city
            </span>
            {lastRun.exhausted ? (
              <button type="button" className={s.linkBtn} onClick={() => void onScrape(true)} disabled={scraping}>
                Search again from start
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* ── Stats (click to filter) ── */}
      <div className={s.stats}>
        {statCards.map((c) => (
          <button key={c.label} type="button" className={`${s.stat} ${c.active ? s.statActive : ''}`} onClick={c.onClick}>
            <p className={s.statLabel}>{c.label}</p>
            <p className={s.statValue}>{c.value}</p>
          </button>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div className={s.toolbar}>
        <div className={s.toolbarLeft}>
          <label className={s.search}>
            <Search size={14} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, area, phone, email" />
          </label>
          <select className={s.select} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} aria-label="City filter">
            <option value="all">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className={s.select}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            aria-label="Status filter"
          >
            <option value="all">Any status</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {STATUS_LABEL[st]}
              </option>
            ))}
          </select>
          <select
            className={s.select}
            value={contactFilter}
            onChange={(e) => setContactFilter(e.target.value as ContactFilter)}
            aria-label="Contact filter"
          >
            <option value="today">To do today</option>
            <option value="all">Any contact</option>
            <option value="email">Has email</option>
            <option value="whatsapp">Has WhatsApp number</option>
            <option value="both">Has both</option>
            <option value="no_email">Missing email</option>
          </select>
        </div>
        <div className={s.toolbarRight}>
          <button
            type="button"
            className={platform.btnSecondary}
            onClick={() => void onBulkFind()}
            disabled={!!bulkFinding || missingEmail.length === 0}
            title="Checks the PG website and Google for a public email"
          >
            <MailSearch size={14} />
            {bulkFinding
              ? `Finding emails ${bulkFinding.done}/${bulkFinding.total}…`
              : `Find emails (${Math.min(missingEmail.length, BULK_FIND_LIMIT)})`}
          </button>
          <button type="button" className={platform.btnSecondary} onClick={() => setShowAdd(true)}>
            <Plus size={14} /> Add lead
          </button>
        </div>
      </div>

      {/* ── List ── */}
      {loading ? (
        <PageSkeleton variant="default" />
      ) : loadError ? (
        <div className={s.empty}>{loadError}</div>
      ) : filtered.length === 0 ? (
        <div className={s.empty}>
          <p style={{ margin: '0 0 6px' }}>
            <strong>
              {leads.length === 0
                ? 'No leads yet.'
                : contactFilter === 'today'
                  ? 'All done for today.'
                  : 'No leads match these filters.'}
            </strong>
          </p>
          <p style={{ margin: 0, fontSize: 13 }}>
            {leads.length === 0
              ? 'Type a city above and click “Find new PGs”.'
              : 'Clear the search or pick another filter.'}
          </p>
        </div>
      ) : (
        <>
          <div className={s.list}>
            {visible.map((lead) => {
              const editor = openEditor[lead.id];
              const finding = findingIds.has(lead.id);
              const mobile = isMobile(lead.phone);
              const key = phoneKeyOf(lead.phone);
              const rating = ratingOf(lead.notes);
              const draft = editor ? draftFor(lead, editor) : '';
              const due = dueReason(lead, today);
              return (
                <article key={lead.id} className={`${s.card} ${lead.do_not_contact || lead.status === 'rejected' ? s.cardMuted : ''}`}>
                  <div className={s.cardTop}>
                    <div style={{ minWidth: 0 }}>
                      <h3 className={s.cardTitle}>{lead.name}</h3>
                      <p className={s.cardMeta}>
                        <span>
                          <MapPin size={11} /> {lead.area ? `${lead.area}, ` : ''}
                          {lead.city}
                        </span>
                        {rating ? <span>{rating}</span> : null}
                        {lead.website ? (
                          <a href={lead.website} target="_blank" rel="noopener noreferrer">
                            <Globe size={11} /> Website
                          </a>
                        ) : null}
                      </p>
                    </div>
                    {due ? (
                      <span className={`${s.badge} ${due === 'follow_up' ? s.badgeWarn : s.badgeGood}`} style={{ marginLeft: 'auto', alignSelf: 'center' }}>
                        {due === 'first' ? 'Send 1st message' : `Follow-up ${(lead.touch_count ?? 0) + 1} of ${MAX_TOUCHES}`}
                      </span>
                    ) : null}
                    <select
                      className={s.status}
                      data-status={lead.status}
                      value={lead.status}
                      onChange={(e) => void onStatus(lead, e.target.value as GrowthLead['status'])}
                      aria-label="Lead status"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_LABEL[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={s.contacts}>
                    {/* Phone */}
                    <div className={s.contact}>
                      <Phone size={14} className={s.contactIcon} />
                      {editPhone?.id === lead.id ? (
                        <form
                          className={s.inlineEdit}
                          onSubmit={(e) => {
                            e.preventDefault();
                            void savePhone(lead, editPhone.value);
                          }}
                        >
                          <input
                            autoFocus
                            inputMode="tel"
                            value={editPhone.value}
                            onChange={(e) => setEditPhone({ id: lead.id, value: e.target.value })}
                            placeholder="10-digit number"
                          />
                          <button type="submit" className={s.miniBtn}>Save</button>
                          <button type="button" className={s.miniBtn} onClick={() => setEditPhone(null)}>Cancel</button>
                        </form>
                      ) : key ? (
                        <>
                          <a href={`tel:+91${key}`}>+91 {key.slice(0, 5)} {key.slice(5)}</a>
                          <span className={s.contactEnd}>
                            <span className={`${s.badge} ${mobile ? s.badgeGood : s.badgeWarn}`}>
                              {mobile ? 'WhatsApp' : 'Landline'}
                            </span>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className={s.contactMissing}>No phone</span>
                          <span className={s.contactEnd}>
                            <button type="button" className={s.miniBtn} onClick={() => setEditPhone({ id: lead.id, value: '' })}>
                              Add
                            </button>
                          </span>
                        </>
                      )}
                    </div>

                    {/* Email */}
                    <div className={s.contact}>
                      <Mail size={14} className={s.contactIcon} />
                      {editEmail?.id === lead.id ? (
                        <form
                          className={s.inlineEdit}
                          onSubmit={(e) => {
                            e.preventDefault();
                            void saveEmail(lead, editEmail.value);
                          }}
                        >
                          <input
                            autoFocus
                            type="email"
                            value={editEmail.value}
                            onChange={(e) => setEditEmail({ id: lead.id, value: e.target.value })}
                            placeholder="owner@example.com"
                          />
                          <button type="submit" className={s.miniBtn}>Save</button>
                          <button type="button" className={s.miniBtn} onClick={() => setEditEmail(null)}>Cancel</button>
                        </form>
                      ) : lead.email ? (
                        <>
                          <a href={`mailto:${lead.email}`} title={lead.email}>{lead.email}</a>
                          <span className={s.contactEnd}>
                            {lead.email_source ? (
                              <span className={`${s.badge} ${lead.email_source === 'manual' ? '' : s.badgeGood}`}>
                                {EMAIL_SOURCE_LABEL[lead.email_source] ?? lead.email_source}
                              </span>
                            ) : (
                              <span className={`${s.badge} ${s.badgeWarn}`} title="Added before email checking existed. Verify before sending.">
                                unverified
                              </span>
                            )}
                            <button
                              type="button"
                              className={s.miniBtn}
                              onClick={() => setEditEmail({ id: lead.id, value: lead.email ?? '' })}
                            >
                              Edit
                            </button>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className={s.contactMissing}>
                            {finding ? 'Searching website & Google…' : lead.email_checked_at ? 'No public email found' : 'No email yet'}
                          </span>
                          <span className={s.contactEnd}>
                            <button
                              type="button"
                              className={s.miniBtn}
                              onClick={() => void runFindEmail(lead)}
                              disabled={finding || lead.id.startsWith('local_')}
                            >
                              <MailSearch size={12} className={finding ? s.spin : undefined} />
                              {lead.email_checked_at ? 'Retry' : 'Find'}
                            </button>
                            <button type="button" className={s.miniBtn} onClick={() => setEditEmail({ id: lead.id, value: '' })}>
                              Add
                            </button>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className={s.actions}>
                    <button
                      type="button"
                      className={s.waBtn}
                      onClick={() => onWhatsApp(lead)}
                      disabled={!mobile || !!lead.do_not_contact}
                      title={mobile ? 'Open WhatsApp with your message' : 'Needs a mobile number'}
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </button>
                    <button
                      type="button"
                      className={s.mailBtn}
                      onClick={() => onEmail(lead)}
                      disabled={!lead.email || !!lead.do_not_contact}
                      title={lead.email ? 'Review and send the email' : 'Find or add an email first'}
                    >
                      <Mail size={14} /> Email
                    </button>
                    <button
                      type="button"
                      className={s.ghostBtn}
                      onClick={() =>
                        setOpenEditor((prev) => ({
                          ...prev,
                          [lead.id]: prev[lead.id] ? undefined : lead.email && !mobile ? 'email' : 'whatsapp',
                        }))
                      }
                    >
                      {editor ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      {editor ? 'Hide message' : 'Edit message'}
                    </button>
                  </div>

                  {editor ? (
                    <div className={s.editor}>
                      <div className={s.editorTabs}>
                        <button
                          type="button"
                          className={`${s.tab} ${editor === 'whatsapp' ? s.tabActive : ''}`}
                          onClick={() => setOpenEditor((prev) => ({ ...prev, [lead.id]: 'whatsapp' }))}
                        >
                          WhatsApp
                        </button>
                        <button
                          type="button"
                          className={`${s.tab} ${editor === 'email' ? s.tabActive : ''}`}
                          onClick={() => setOpenEditor((prev) => ({ ...prev, [lead.id]: 'email' }))}
                        >
                          Email
                        </button>
                        <span className={s.editorTools}>
                          <button
                            type="button"
                            className={s.iconBtn}
                            title="Copy"
                            onClick={() => {
                              void navigator.clipboard.writeText(draft);
                              toast.success('Copied');
                            }}
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            className={s.iconBtn}
                            title="Write a new draft with AI"
                            onClick={() => void onRegenerate(lead, editor)}
                            disabled={generatingId === lead.id || lead.id.startsWith('local_') || isFollowUp(lead)}
                          >
                            <RefreshCw size={13} className={generatingId === lead.id ? s.spin : undefined} />
                          </button>
                        </span>
                      </div>
                      {generatingId === lead.id ? (
                        <p className={s.generating}>Writing a new draft…</p>
                      ) : (
                        <textarea
                          className={s.textarea}
                          value={draft}
                          onChange={(e) => onDraftChange(lead, editor, e.target.value)}
                          onBlur={(e) => void onDraftBlur(lead, editor, e.target.value)}
                          aria-label={editor === 'email' ? 'Email draft' : 'WhatsApp draft'}
                        />
                      )}
                    </div>
                  ) : null}

                  <div className={s.footer}>
                    <span>
                      {lead.do_not_contact ? (
                        <span className={s.dnc}>Do not contact</span>
                      ) : lead.last_contacted_at ? (
                        `Contacted ${ago(lead.last_contacted_at)}${lead.touch_count ? ` (${lead.touch_count}×)` : ''}${
                          lead.next_follow_up_on && lead.next_follow_up_on > today
                            ? ` · next ${new Date(`${lead.next_follow_up_on}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                            : ''
                        }`
                      ) : (
                        `Added ${ago(lead.created_at)}`
                      )}
                      {lead.source === 'google_maps_serper' ? ' · Google Maps' : lead.source === 'manual' ? ' · Added by you' : lead.source === 'meta_ads' ? ' · Meta ad form' : ''}
                    </span>
                    <button type="button" className={s.linkBtn} onClick={() => void onToggleDnc(lead)}>
                      {lead.do_not_contact ? 'Allow contact' : 'Do not contact'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className={s.pager}>
            <span>
              {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
            </span>
            <div className={s.pagerBtns}>
              <select className={s.select} value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} aria-label="Per page">
                <option value={12}>12 per page</option>
                <option value={24}>24 per page</option>
                <option value={48}>48 per page</option>
              </select>
              <button type="button" className={s.pageBtn} disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} aria-label="Previous page">
                <ChevronLeft size={15} />
              </button>
              <span style={{ padding: '0 6px' }}>
                Page {safePage} / {totalPages}
              </span>
              <button type="button" className={s.pageBtn} disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)} aria-label="Next page">
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── Add lead ── */}
      {showAdd ? (
        <div className={s.overlay} onClick={() => !adding && setShowAdd(false)}>
          <div className={`${s.modal} ${s.modalSmall}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className={s.modalHead}>
              <div>
                <h3>Add a PG lead</h3>
                <p>Phone or email is enough. Duplicates are blocked.</p>
              </div>
              <button type="button" className={s.close} onClick={() => setShowAdd(false)} aria-label="Close">
                ×
              </button>
            </div>
            <form className={s.form} onSubmit={onAddLead}>
              <div className={s.field}>
                <label htmlFor="nl-name">PG / hostel name *</label>
                <input id="nl-name" required value={newLead.name} onChange={(e) => setNewLead({ ...newLead, name: e.target.value })} placeholder="e.g. Shree Balaji Residency" />
              </div>
              <div className={s.field}>
                <label htmlFor="nl-owner">Owner name</label>
                <input id="nl-owner" value={newLead.owner_name} onChange={(e) => setNewLead({ ...newLead, owner_name: e.target.value })} />
              </div>
              <div className={s.twoCol}>
                <div className={s.field}>
                  <label htmlFor="nl-phone">Mobile</label>
                  <input id="nl-phone" inputMode="tel" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} placeholder="10 digits" />
                </div>
                <div className={s.field}>
                  <label htmlFor="nl-email">Email</label>
                  <input id="nl-email" type="email" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} />
                </div>
              </div>
              <div className={s.twoCol}>
                <div className={s.field}>
                  <label htmlFor="nl-city">City *</label>
                  <input id="nl-city" required value={newLead.city} onChange={(e) => setNewLead({ ...newLead, city: e.target.value })} />
                </div>
                <div className={s.field}>
                  <label htmlFor="nl-area">Area</label>
                  <input id="nl-area" value={newLead.area} onChange={(e) => setNewLead({ ...newLead, area: e.target.value })} />
                </div>
              </div>
              <div className={s.modalActions}>
                <button type="button" className={platform.btnSecondary} onClick={() => setShowAdd(false)} disabled={adding}>
                  Cancel
                </button>
                <button type="submit" className={platform.btnPrimary} disabled={adding}>
                  {adding ? 'Saving…' : 'Save lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* ── Send email ── */}
      {emailModal ? (
        <div className={s.overlay} onClick={() => !sendingEmail && setEmailModal(null)}>
          <div className={s.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className={s.modalHead}>
              <div>
                <h3>Email {emailModal.lead.name}</h3>
                <p>
                  Sent from <strong>hello@runmypg.in</strong> with your name and an unsubscribe line. Edit anything before
                  sending.
                </p>
              </div>
              <button type="button" className={s.close} onClick={() => !sendingEmail && setEmailModal(null)} aria-label="Close">
                ×
              </button>
            </div>
            <form className={s.form} onSubmit={onSendEmail}>
              <div className={s.field}>
                <label htmlFor="em-to">To</label>
                <input id="em-to" type="email" required value={emailModal.to} onChange={(e) => setEmailModal({ ...emailModal, to: e.target.value })} />
              </div>
              {emailModal.lead.email_source == null && emailModal.lead.email ? (
                <p className={s.note}>This email was not verified by the new finder. Check it, or use “Find” on the lead first.</p>
              ) : null}
              <div className={s.field}>
                <label htmlFor="em-subject">Subject</label>
                <input id="em-subject" required value={emailModal.subject} onChange={(e) => setEmailModal({ ...emailModal, subject: e.target.value })} />
              </div>
              <div className={s.field}>
                <label htmlFor="em-headline">Headline</label>
                <input id="em-headline" value={emailModal.headline} onChange={(e) => setEmailModal({ ...emailModal, headline: e.target.value })} />
              </div>
              <div className={s.field}>
                <label htmlFor="em-body">Message</label>
                <textarea id="em-body" rows={9} required value={emailModal.body} onChange={(e) => setEmailModal({ ...emailModal, body: e.target.value })} />
              </div>
              <div className={s.modalActions}>
                {emailModal.lead.website ? (
                  <a className={platform.btnSecondary} href={emailModal.lead.website} target="_blank" rel="noopener noreferrer" style={{ marginRight: 'auto' }}>
                    <ExternalLink size={14} /> Their website
                  </a>
                ) : null}
                <button type="button" className={platform.btnSecondary} onClick={() => setEmailModal(null)} disabled={sendingEmail}>
                  Cancel
                </button>
                <button type="submit" className={platform.btnPrimary} disabled={sendingEmail}>
                  <Mail size={14} /> {sendingEmail ? 'Sending…' : 'Send email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
