'use client';

import { fetchPlatformOwners, type PlatformOwnerRow } from '@/api/platform-admin';
import { Button } from '@/components/Button';
import { PageSkeleton } from '@/components/Loading';
import { useToastOnError } from '@/hooks/useToastOnError';
import { prettyDate } from '@/lib/format';
import { keys } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Megaphone, MessageCircle, Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import layout from '../platform.module.css';

interface MetaLead {
  id: string;
  name: string;
  email: string;
  phone: string;
  campaign: string;
  createdAt: string;
}

const STORAGE_KEY = 'runmypg_meta_leads_v1';
const SPEND_KEY = 'runmypg_meta_spend_v1';

function normalizePhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

function parseMetaCsv(text: string): MetaLead[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
  const idx = (names: string[]) => headers.findIndex((h) => names.some((n) => h.includes(n)));

  const nameIdx = idx(['full_name', 'full name', 'name']);
  const emailIdx = idx(['email']);
  const phoneIdx = idx(['phone_number', 'phone', 'mobile']);
  const campIdx = idx(['campaign_name', 'campaign', 'ad_name']);
  const dateIdx = idx(['created_time', 'created', 'date']);

  const parsed: MetaLead[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const name = (nameIdx >= 0 ? cols[nameIdx] : '') || 'Meta Lead';
    const email = emailIdx >= 0 ? cols[emailIdx] : '';
    const phone = phoneIdx >= 0 ? cols[phoneIdx] : '';
    if (!email && !phone) continue;
    parsed.push({
      id: `meta_${Date.now()}_${i}`,
      name,
      email,
      phone,
      campaign: (campIdx >= 0 ? cols[campIdx] : '') || 'Meta Lead Ad',
      createdAt: (dateIdx >= 0 ? cols[dateIdx] : '') || new Date().toISOString(),
    });
  }
  return parsed;
}

export default function PlatformMarketingPage() {
  const ownersQuery = useQuery({
    queryKey: keys.platformOwners,
    queryFn: fetchPlatformOwners,
  });
  useToastOnError(ownersQuery.error, 'Could not load app signups');

  const [leads, setLeads] = useState<MetaLead[]>([]);
  const [adSpend, setAdSpend] = useState<string>('300');
  const [filter, setFilter] = useState<'all' | 'converted' | 'pending'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCampaign, setNewCampaign] = useState('RunMyPG - PG Owners Leads');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setLeads(JSON.parse(saved) as MetaLead[]);
      const savedSpend = localStorage.getItem(SPEND_KEY);
      if (savedSpend) setAdSpend(savedSpend);
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveLeads = (next: MetaLead[]) => {
    setLeads(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const owners = ownersQuery.data ?? [];

  const matchedLeads = useMemo(() => {
    const byEmail = new Map<string, PlatformOwnerRow>();
    const byPhone = new Map<string, PlatformOwnerRow>();
    for (const o of owners) {
      const em = normalizeEmail(o.email);
      if (em) byEmail.set(em, o);
      const ph = normalizePhone(o.phone);
      if (ph) byPhone.set(ph, o);
    }

    return leads.map((lead) => {
      const em = normalizeEmail(lead.email);
      const ph = normalizePhone(lead.phone);
      const matchedOwner = (em && byEmail.get(em)) || (ph && byPhone.get(ph)) || null;
      return { ...lead, matchedOwner };
    });
  }, [leads, owners]);

  const convertedCount = matchedLeads.filter((l) => l.matchedOwner !== null).length;
  const pendingCount = matchedLeads.length - convertedCount;
  const conversionRate = matchedLeads.length ? Math.round((convertedCount / matchedLeads.length) * 100) : 0;
  const spendNum = Number(adSpend) || 0;
  const costPerLead = matchedLeads.length && spendNum > 0 ? Math.round(spendNum / matchedLeads.length) : 0;
  const costPerSignup = convertedCount && spendNum > 0 ? Math.round(spendNum / convertedCount) : 0;

  const visible = matchedLeads.filter((l) => {
    if (filter === 'converted') return l.matchedOwner !== null;
    if (filter === 'pending') return l.matchedOwner === null;
    return true;
  });

  const handleAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() && !newPhone.trim()) {
      toast.error('Enter at least email or phone number.');
      return;
    }
    const item: MetaLead = {
      id: `meta_${Date.now()}`,
      name: newName.trim() || 'Meta Lead',
      email: newEmail.trim(),
      phone: newPhone.trim(),
      campaign: newCampaign.trim() || 'Meta Lead Ad',
      createdAt: new Date().toISOString(),
    };
    saveLeads([item, ...leads]);
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setShowAdd(false);
    toast.success('Meta lead added.');
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseMetaCsv(text);
    if (!parsed.length) {
      toast.error('No valid leads found in CSV. Export CSV from Meta Leads Center.');
      return;
    }
    saveLeads([...parsed, ...leads]);
    toast.success(`Imported ${parsed.length} Meta leads.`);
    e.target.value = '';
  };

  const handleDelete = (id: string) => {
    saveLeads(leads.filter((l) => l.id !== id));
  };

  if (ownersQuery.isLoading) {
    return <PageSkeleton variant="default" />;
  }

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* KPI Cards */}
      <div className={layout.kpiGrid}>
        <div className={layout.kpiCard}>
          <p className={layout.kpiLabel}>Total Meta Leads</p>
          <p className={layout.kpiValue}>{matchedLeads.length}</p>
          <p className={layout.kpiHint}>
            {costPerLead > 0 ? `~₹${costPerLead} / lead` : 'Import from Meta Leads Center'}
          </p>
        </div>
        <div className={layout.kpiCard}>
          <p className={layout.kpiLabel}>Converted to App</p>
          <p className={layout.kpiValue} style={{ color: '#166534' }}>{convertedCount}</p>
          <p className={layout.kpiHint}>
            {costPerSignup > 0 ? `~₹${costPerSignup} / signup` : 'Auto-matched by email & phone'}
          </p>
        </div>
        <div className={layout.kpiCard}>
          <p className={layout.kpiLabel}>Conversion Rate</p>
          <p className={layout.kpiValue}>{conversionRate}%</p>
          <p className={layout.kpiHint}>Meta Lead → App Signup</p>
        </div>
        <div className={layout.kpiCard}>
          <p className={layout.kpiLabel}>Pending Follow-up</p>
          <p className={layout.kpiValue} style={{ color: '#b45309' }}>{pendingCount}</p>
          <p className={layout.kpiHint}>Not signed up in app yet</p>
        </div>
      </div>

      {/* Controls */}
      <div className={layout.card} style={{ padding: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: 'none', background: '#16302B', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}
          >
            <Plus size={16} /> Add Meta Lead
          </button>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
            <Upload size={15} /> Import Meta CSV
            <input type="file" accept=".csv" onChange={handleCsvUpload} style={{ display: 'none' }} />
          </label>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 8, fontSize: 13 }}>
            <span style={{ color: 'var(--muted)' }}>Ad Spend (₹):</span>
            <input
              type="number"
              value={adSpend}
              onChange={(e) => {
                setAdSpend(e.target.value);
                try {
                  localStorage.setItem(SPEND_KEY, e.target.value);
                } catch {}
              }}
              style={{ width: 90, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)' }}
            />
          </div>
        </div>

        <div className={layout.filterBar} style={{ margin: 0 }}>
          {(['all', 'converted', 'pending'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={[layout.filterPill, filter === tab ? layout.filterPillActive : ''].filter(Boolean).join(' ')}
            >
              {tab === 'all' ? `All (${matchedLeads.length})` : tab === 'converted' ? `Converted (${convertedCount})` : `Pending (${pendingCount})`}
            </button>
          ))}
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAddLead} className={layout.card} style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <input placeholder="Owner Name" value={newName} onChange={(e) => setNewName(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)' }} />
          <input placeholder="Email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)' }} />
          <input placeholder="Phone (10 digits)" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)' }} />
          <input placeholder="Campaign Name" value={newCampaign} onChange={(e) => setNewCampaign(e.target.value)} style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border)' }} />
          <button
            type="submit"
            style={{ padding: '8px 14px', borderRadius: 8, border: 'none', background: '#16302B', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}
          >
            Save Lead
          </button>
        </form>
      )}

      {/* Leads Conversion Table */}
      <div className={layout.card} style={{ overflowX: 'auto' }}>
        {visible.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--muted)' }}>
            <Megaphone size={28} style={{ marginBottom: 8, opacity: 0.6 }} />
            <p style={{ margin: 0, fontWeight: 600 }}>No Meta leads yet</p>
            <p style={{ margin: '6px 0 0', fontSize: 13 }}>
              Meta Business Suite → Leads Center se CSV download karke yahan Import karein, ya &ldquo;Add Meta Lead&rdquo; se add karein. System automatically check karega ki user ne app mein signup kiya hai ya nahi.
            </p>
          </div>
        ) : (
          <table className={layout.table}>
            <thead>
              <tr>
                <th>Lead</th>
                <th>Contact</th>
                <th>Campaign</th>
                <th>App Conversion Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((lead) => {
                const owner = lead.matchedOwner;
                const phone10 = normalizePhone(lead.phone);
                const waText = encodeURIComponent(
                  `Hi ${lead.name}, thanks for your interest in RunMyPG! You can create your 100% free PG management account here in 30 seconds: https://www.runmypg.in/signup?utm_source=meta&utm_medium=lead_followup`
                );
                return (
                  <tr key={lead.id}>
                    <td>
                      <strong>{lead.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{prettyDate(lead.createdAt)}</div>
                    </td>
                    <td>
                      <div>{lead.email || '—'}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{lead.phone || '—'}</div>
                    </td>
                    <td>{lead.campaign}</td>
                    <td>
                      {owner ? (
                        <span className={[layout.badge, layout.badgeReady].join(' ')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle2 size={13} /> Converted ({owner.properties?.length ?? 0} PG)
                        </span>
                      ) : (
                        <span className={[layout.badge, layout.badgeInactive].join(' ')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={13} /> Not Signed Up Yet
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {!owner && phone10 && (
                          <a
                            href={`https://wa.me/91${phone10}?text=${waText}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '4px 10px', borderRadius: 6, background: '#166534', color: '#fff', textDecoration: 'none' }}
                          >
                            <MessageCircle size={13} /> WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(lead.id)}
                          title="Remove"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
