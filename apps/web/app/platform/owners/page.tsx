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
import { useMutation, useQuery } from '@tanstack/react-query';
import { getSupabase } from '@/lib/supabase/client';
import { Fragment, useMemo, useState } from 'react';
import layout from '../platform.module.css';
import { CheckinEmailDialog } from './CheckinEmailDialog';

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

function emailedAgo(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d}d ago`;
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <span className={[layout.badge, active ? layout.badgeReady : layout.badgeInactive].join(' ')}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function formatAddress(p: { address: string | null; city: string; state: string | null }) {
  const parts = [p.address, p.city, p.state].filter(Boolean);
  return parts.length ? parts.join(', ') : 'Address not filled yet';
}

export default function PlatformOwnersPage() {
  const { user: currentUser } = useAuth();
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive' | 'new'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [emailFor, setEmailFor] = useState<PlatformOwnerRow | null>(null);
  const lastEmails = useQuery({ queryKey: ['platform-owner-last-emails'], queryFn: fetchLastEmails });

  const list = useQuery({
    queryKey: keys.platformOwners,
    queryFn: fetchPlatformOwners,
  });

  useToastOnError(list.error, 'Could not load owners');

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setOwnerActive(id, active),
    onSuccess: (_, { active }) => {
      toast.success(active ? 'Owner reactivated.' : 'Owner set inactive (soft — data kept).');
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
      `Permanently delete ${label}?\n\nThis removes the user account, ${row.building_count} properties, and ${row.active_tenant_count} active tenants. This cannot be undone.`
    );
    if (confirmed) {
      remove.mutate(row.id);
    }
  };

  const rows = useMemo(() => {
    const all = list.data ?? [];
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    if (filter === 'active') return all.filter((r) => r.is_active);
    if (filter === 'inactive') return all.filter((r) => !r.is_active);
    if (filter === 'new') return all.filter((r) => new Date(r.created_at).getTime() >= weekAgo);
    return all;
  }, [list.data, filter]);

  if (list.isLoading) return <PageSkeleton variant="table" />;

  return (
    <div className={layout.panel}>
      <p className={layout.hint}>
        Click a row for PG address and contact. <strong>Check-in email</strong> drafts a personal email from the
        owner’s usage (where they are stuck) — you edit and preview it before it goes. <strong>Deactivate</strong> is soft only — login blocked, data kept.
        Phone shows only if the owner entered it at signup (this user may only have email).
      </p>

      <p className={layout.hint}>
        Logged in as <strong>{currentUser?.email ?? 'unknown'}</strong>
      </p>

      <div className={layout.filterRow}>
        {(
          [
            ['all', 'All'],
            ['active', 'Active'],
            ['inactive', 'Inactive'],
            ['new', 'New (7d)'],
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
                  No owners match this filter.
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
                        {lastEmails.data?.get(row.id) ? (
                          <>
                            <br />
                            <span className="small" style={{ color: 'var(--green)' }}>
                              ✉ Emailed {emailedAgo(lastEmails.data.get(row.id)!)}
                            </span>
                          </>
                        ) : null}
                      </td>
                      <td className="small">{prettyDate(row.created_at.slice(0, 10))}</td>
                      <td>{row.building_count}</td>
                      <td>{row.active_tenant_count}</td>
                      <td className="small">{row.latest_apk_status ?? '—'}</td>
                      <td>
                        <StatusPill active={row.is_active} />
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Button label="Check-in email" variant="secondary" onClick={() => setEmailFor(row)} />
                          {row.is_active ? (
                            <Button
                              label={toggle.isPending ? '…' : 'Deactivate'}
                              variant="ghost"
                              disabled={toggle.isPending || remove.isPending}
                              onClick={() => toggle.mutate({ id: row.id, active: false })}
                            />
                          ) : (
                            <Button
                              label={toggle.isPending ? '…' : 'Reactivate'}
                              variant="success"
                              disabled={toggle.isPending || remove.isPending}
                              onClick={() => toggle.mutate({ id: row.id, active: true })}
                            />
                          )}
                          {currentUser?.id !== row.id ? (
                            <Button
                              label={deletingId === row.id ? 'Deleting…' : 'Delete'}
                              variant="danger"
                              disabled={toggle.isPending || remove.isPending}
                              onClick={() => confirmAndDelete(row)}
                            />
                          ) : null}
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
    </div>
  );
}
