'use client';

import {
  deletePlatformOwner,
  fetchPlatformOwners,
  setOwnerActive,
  type PlatformOwnerRow,
} from '@/api/platform-admin';
import { Button } from '@/components/Button';
import { PageSkeleton } from '@/components/Loading';
import { prettyDate, rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useToastOnError } from '@/hooks/useToastOnError';
import { useAuth } from '@/providers/AuthProvider';
import { setupFunnel, setupStep } from '@nexpg/shared/setup';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getSupabase } from '@/lib/supabase/client';
import { Fragment, useEffect, useMemo, useState } from 'react';
import layout from '../platform.module.css';
import { CheckinEmailDialog } from './CheckinEmailDialog';
import { WhatsAppDialog } from './WhatsAppDialog';
import { markWhatsAppSent, readWhatsAppSent, whatsappNumber, type OwnerWhatsAppInput } from '@/lib/owner-whatsapp';

/** Latest check-in email per owner (empty until the migration is applied). */
async function fetchLastEmails(): Promise<Map<string, string>> {
  const { data, error } = await getSupabase()
    .from('platform_owner_emails')
    .select('owner_id, sent_at')
    .order('sent_at', { ascending: false })
    .limit(1000);
  const map = new Map<string, string>();
  if (error) return map;
  for (const row of (data ?? []) as { owner_id: string; sent_at: string }[]) {
    if (!map.has(row.owner_id)) map.set(row.owner_id, row.sent_at);
  }
  return map;
}

/** Owners who asked "help me add my tenants" from their dashboard (empty until the migration is applied). */
async function fetchHelpRequests(): Promise<Map<string, string>> {
  const { data, error } = await getSupabase()
    .from('owner_profiles')
    .select('id, setup_help_requested_at')
    .not('setup_help_requested_at', 'is', null);
  const map = new Map<string, string>();
  if (error) return map;
  for (const row of (data ?? []) as { id: string; setup_help_requested_at: string }[]) map.set(row.id, row.setup_help_requested_at);
  return map;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Beds and bills come from a newer migration; until then only property and tenant steps are known. */
const hasSetupCounts = (row: PlatformOwnerRow) => row.bed_count !== undefined && row.invoice_count !== undefined;

const setupCounts = (row: PlatformOwnerRow) => ({
  buildings: row.building_count,
  beds: row.bed_count ?? (row.building_count ? 1 : 0),
  tenants: row.active_tenant_count,
  bills: row.invoice_count ?? (row.active_tenant_count ? 1 : 0),
});

const STUCK_LABEL = {
  property: 'No property added',
  rooms: 'PG added, no rooms or beds',
  tenants: 'No tenants added',
  bills: 'Tenants added, no bill created',
  done: null,
} as const;

/** The setup step an owner stopped at, or null. New signups get one day before they count as stuck. */
function stuckReason(row: PlatformOwnerRow): string | null {
  if (!row.is_active) return null;
  if (Date.now() - new Date(row.created_at).getTime() < DAY_MS) return null;
  return STUCK_LABEL[setupStep(setupCounts(row))];
}

/** Stuck and not emailed in the last 7 days. */
function nudgeReason(row: PlatformOwnerRow, lastEmailed: string | undefined): string | null {
  if (lastEmailed && Date.now() - new Date(lastEmailed).getTime() < 7 * DAY_MS) return null;
  return stuckReason(row);
}

/** Latest thing the account itself did: a sign-in or a saved record. Works without analytics consent. */
function lastActivity(row: PlatformOwnerRow): string | null {
  const times = [row.last_sign_in_at, row.last_record_at].filter(Boolean) as string[];
  return times.sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? null;
}

function emailedAgo(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d}d ago`;
}

function whatsappInput(row: PlatformOwnerRow): OwnerWhatsAppInput {
  return {
    fullName: row.full_name,
    pgName: row.properties?.[0]?.name ?? null,
    counts: setupCounts(row),
    lastActiveAt: lastActivity(row),
  };
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <span className={[layout.badge, active ? layout.badgeReady : layout.badgeInactive].join(' ')}>
      {active ? 'Active' : 'In trash'}
    </span>
  );
}

function formatAddress(p: { address: string | null; city: string; state: string | null }) {
  const parts = [p.address, p.city, p.state].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Address not filled yet';
}

export default function PlatformOwnersPage() {
  const { user: currentUser } = useAuth();
  const [filter, setFilter] = useState<'all' | 'stuck' | 'nudge' | 'new' | 'trash'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [emailFor, setEmailFor] = useState<PlatformOwnerRow | null>(null);
  const [whatsappFor, setWhatsappFor] = useState<PlatformOwnerRow | null>(null);
  const [whatsappSent, setWhatsappSent] = useState<Record<string, string>>({});
  useEffect(() => setWhatsappSent(readWhatsAppSent()), []);
  const lastEmails = useQuery({ queryKey: ['platform-owner-last-emails'], queryFn: fetchLastEmails });
  const helpRequests = useQuery({ queryKey: ['platform-owner-help-requests'], queryFn: fetchHelpRequests });

  const list = useQuery({
    queryKey: keys.platformOwners,
    queryFn: fetchPlatformOwners,
  });

  useToastOnError(list.error, 'Could not load owners');

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setOwnerActive(id, active),
    onSuccess: (_, { active }) => {
      toast.success(active ? 'Owner restored — they can sign in again.' : 'Moved to trash. Login blocked, data kept — restore anytime from Trash.');
      queryClient.invalidateQueries({ queryKey: keys.platformOwners });
      queryClient.invalidateQueries({ queryKey: keys.platformDashboard });
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not update owner')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deletePlatformOwner(id),
    onMutate: (id) => setDeletingId(id),
    onSuccess: (_, id) => {
      toast.success('Owner permanently deleted.');
      if (openId === id) setOpenId(null);
      queryClient.invalidateQueries({ queryKey: keys.platformOwners });
      queryClient.invalidateQueries({ queryKey: keys.platformDashboard });
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not delete owner')),
    onSettled: () => setDeletingId(null),
  });

  const confirmAndDelete = (row: PlatformOwnerRow) => {
    const label = row.full_name ? `${row.full_name} (${row.email})` : row.email;
    const confirmed = window.confirm(
      `Delete ${label} forever?\n\nThis removes the user account, ${row.building_count} properties, ${row.active_tenant_count} active tenants and all their bills. This cannot be undone.`
    );
    if (confirmed) {
      remove.mutate(row.id);
    }
  };

  const rows = useMemo(() => {
    const all = list.data ?? [];
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    // Trashed (deactivated) owners live only in the Trash tab.
    if (filter === 'trash') return all.filter((r) => !r.is_active);
    const live = all.filter((r) => r.is_active);
    if (filter === 'new') return live.filter((r) => new Date(r.created_at).getTime() >= weekAgo);
    if (filter === 'stuck') return live.filter((r) => stuckReason(r));
    if (filter === 'nudge') {
      // Stuck at the very first step first: no property, then no tenants; newest signups first within each.
      return live
        .filter((r) => nudgeReason(r, lastEmails.data?.get(r.id)))
        .sort((a, b) => a.building_count - b.building_count || b.created_at.localeCompare(a.created_at));
    }
    // Owners who asked for setup help come first: they are waiting for a message.
    const asked = helpRequests.data;
    return asked?.size ? [...live].sort((a, b) => Number(asked.has(b.id)) - Number(asked.has(a.id))) : live;
  }, [list.data, filter, lastEmails.data, helpRequests.data]);

  const nudgeCount = useMemo(
    () => (list.data ?? []).filter((r) => nudgeReason(r, lastEmails.data?.get(r.id))).length,
    [list.data, lastEmails.data]
  );

  const live = (list.data ?? []).filter((r) => r.is_active);
  const stuckCount = live.filter((r) => stuckReason(r)).length;
  const funnel = setupFunnel(live.map(setupCounts)).filter(
    (step) => live.every(hasSetupCounts) || !['Added beds', 'Created a bill'].includes(step.label),
  );

  if (list.isLoading) return <PageSkeleton variant="table" />;

  return (
    <div className={layout.panel}>
      <p className={layout.hint}>
        Click a row for PG address and contact. <strong>Check-in email</strong> drafts a personal email from the
        owner’s usage (where they are stuck) — you edit and preview it before it goes. <strong>Move to trash</strong> blocks login but keeps all data — restore or delete forever from the <strong>Trash</strong> tab.
        <strong>WhatsApp</strong> (only when a valid phone exists) drafts an English (or Hinglish) message for where they
        stopped — or asks for feedback if they use it — and opens WhatsApp; you press send there.
        Phone shows only if the owner entered it at signup (this user may only have email).
      </p>

      <p className={layout.hint}>
        Logged in as <strong>{currentUser?.email ?? 'unknown'}</strong>
      </p>

      <div className={layout.statGrid} style={{ marginBottom: 20 }}>
        {funnel.map((step, i) => {
          const lost = i ? funnel[i - 1].count - step.count : 0;
          return (
            <div key={step.label} className={layout.statCard}>
              <span className="small">{step.label}</span>
              <br />
              <strong style={{ fontSize: 24 }}>{step.count}</strong>
              {lost > 0 ? <span className="small" style={{ color: 'var(--red)' }}> · {lost} stopped before this</span> : null}
            </div>
          );
        })}
      </div>

      <div className={layout.filterRow}>
        {(
          [
            ['all', `Owners · ${(list.data ?? []).filter((r) => r.is_active).length}`],
            ['stuck', `Stuck in setup · ${stuckCount}`],
            ['nudge', `Stuck, not emailed in 7 days · ${nudgeCount}`],
            ['new', 'New (7d)'],
            ['trash', `Trash · ${(list.data ?? []).filter((r) => !r.is_active).length}`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={[layout.filterBtn, filter === key ? layout.filterBtnActive : ''].filter(Boolean).join(' ')}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={[layout.tableWrap, 'tableWrap'].join(' ')}>
        <table className="dataTable">
          <thead>
            <tr>
              <th>Owner</th>
              <th>Joined</th>
              <th>Properties</th>
              <th>Tenants</th>
              <th>APK</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className={layout.empty}>
                  {filter === 'trash' ? 'Trash is empty.' : 'No owners match this filter.'}
                </td>
              </tr>
            ) : (
              rows.map((row: PlatformOwnerRow) => {
                const open = openId === row.id;
                const props = row.properties ?? [];
                return (
                  <Fragment key={row.id}>
                    <tr
                      onClick={() => setOpenId(open ? null : row.id)}
                      style={{ cursor: 'pointer', background: open ? 'var(--paper)' : undefined }}
                    >
                      <td>
                        <strong>{row.full_name || '—'}</strong>
                        <br />
                        <span className="small">{row.email}</span>
                        {row.phone ? (
                          <>
                            <br />
                            <span className="small">{row.phone}</span>
                          </>
                        ) : null}
                        {helpRequests.data?.get(row.id) ? (
                          <>
                            <br />
                            <span className="small" style={{ color: 'var(--red)', fontWeight: 700 }}>
                              🙋 Asked for setup help {emailedAgo(helpRequests.data.get(row.id)!)} — WhatsApp them
                            </span>
                          </>
                        ) : null}
                        {stuckReason(row) ? (
                          <>
                            <br />
                            <span className="small" style={{ color: 'var(--ochre-deep, #a8621f)', fontWeight: 600 }}>
                              ⚠ {stuckReason(row)}
                              {nudgeReason(row, lastEmails.data?.get(row.id)) ? ' · send a check-in' : ''}
                            </span>
                          </>
                        ) : null}
                        {lastEmails.data?.get(row.id) ? (
                          <>
                            <br />
                            <span className="small" style={{ color: 'var(--green)' }}>
                              ✉ Emailed {emailedAgo(lastEmails.data.get(row.id)!)}
                            </span>
                          </>
                        ) : null}
                        {whatsappSent[row.id] ? (
                          <>
                            <br />
                            <span className="small" style={{ color: 'var(--green)' }}>
                              💬 WhatsApp opened {emailedAgo(whatsappSent[row.id])}
                            </span>
                          </>
                        ) : null}
                      </td>
                      <td className="small">
                        {prettyDate(row.created_at.slice(0, 10))}
                        {lastActivity(row) ? (
                          <>
                            <br />
                            Last active {emailedAgo(lastActivity(row)!)}
                          </>
                        ) : null}
                      </td>
                      <td>{row.building_count}</td>
                      <td>{row.active_tenant_count}</td>
                      <td className="small">{row.latest_apk_status ?? '—'}</td>
                      <td>
                        <StatusPill active={row.is_active} />
                        {!row.is_active && row.deactivated_at ? (
                          <>
                            <br />
                            <span className="small">since {prettyDate(row.deactivated_at.slice(0, 10))}</span>
                          </>
                        ) : null}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          {row.is_active && whatsappNumber(row.phone) ? (
                            <Button label="WhatsApp" variant="success" onClick={() => setWhatsappFor(row)} />
                          ) : null}
                          <Button label="Check-in email" variant="secondary" onClick={() => setEmailFor(row)} />
                          {row.is_active ? (
                            <Button
                              label="Move to trash"
                              variant="ghost"
                              disabled={toggle.isPending || remove.isPending}
                              onClick={() => {
                                const label = row.full_name ? `${row.full_name} (${row.email})` : row.email;
                                if (
                                  window.confirm(
                                    `Move ${label} to trash?\n\nThey can't sign in while in trash. All their data is kept and you can restore them anytime from the Trash tab.`
                                  )
                                ) {
                                  toggle.mutate({ id: row.id, active: false });
                                }
                              }}
                            />
                          ) : (
                            <>
                              <Button
                                label={toggle.isPending ? '…' : 'Restore'}
                                variant="success"
                                disabled={toggle.isPending || remove.isPending}
                                onClick={() => toggle.mutate({ id: row.id, active: true })}
                              />
                              {currentUser?.id !== row.id ? (
                                <Button
                                  label={deletingId === row.id ? 'Deleting…' : 'Delete forever'}
                                  variant="danger"
                                  disabled={toggle.isPending || remove.isPending}
                                  onClick={() => confirmAndDelete(row)}
                                />
                              ) : null}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    {open ? (
                      <tr>
                        <td colSpan={7}>
                          <div className={layout.releaseCard} style={{ margin: '8px 0 12px' }}>
                            <h2 className={layout.releaseTitle}>Contact &amp; properties</h2>
                            <p className="small" style={{ margin: '0 0 12px' }}>
                              Email:{' '}
                              <a href={`mailto:${row.email}?subject=${encodeURIComponent('RunMyPG — hello')}`}>
                                {row.email}
                              </a>
                              {row.phone ? (
                                <>
                                  {' · '}
                                  Phone: <a href={`tel:${row.phone.replace(/\s/g, '')}`}>{row.phone}</a>
                                  {' · '}
                                  <a
                                    href={`https://wa.me/91${row.phone.replace(/\D/g, '').slice(-10)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    WhatsApp
                                  </a>
                                </>
                              ) : (
                                <span> · Phone: not provided at signup — use email for now</span>
                              )}
                            </p>
                            {props.length === 0 ? (
                              <p className="small" style={{ margin: 0 }}>
                                No properties saved yet (or address fields empty).
                              </p>
                            ) : (
                              <ul style={{ margin: 0, paddingLeft: 18 }}>
                                {props.map((p) => (
                                  <li key={p.id} style={{ marginBottom: 8 }}>
                                    <strong>{p.name}</strong>
                                    <br />
                                    <span className="small">{formatAddress(p)}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {emailFor ? (
        <CheckinEmailDialog
          ownerId={emailFor.id}
          ownerLabel={emailFor.full_name || emailFor.email}
          onClose={() => setEmailFor(null)}
          onSent={() => queryClient.invalidateQueries({ queryKey: ['platform-owner-last-emails'] })}
        />
      ) : null}
      {whatsappFor && whatsappNumber(whatsappFor.phone) ? (
        <WhatsAppDialog
          ownerLabel={whatsappFor.full_name || whatsappFor.email}
          phone10={whatsappNumber(whatsappFor.phone)!}
          input={whatsappInput(whatsappFor)}
          onClose={() => setWhatsappFor(null)}
          onOpened={() => setWhatsappSent(markWhatsAppSent(whatsappFor.id))}
        />
      ) : null}
    </div>
  );
}
