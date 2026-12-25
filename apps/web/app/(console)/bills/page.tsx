'use client';

import {
  addInvoiceCharge,
  amountPaidOf,
  applyLateFees,
  balanceOf,
  fetchInvoiceCharges,
  fetchInvoicePayments,
  fetchInvoices,
  fetchOlderUnpaid,
  generateInvoices,
  waiveLateFee,
} from '@/api/nexpg';
import { PaymentDialog, ReceiptLinks } from '@/components/payments/PaymentDialog';
import type { Building } from '@/types/database';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { PageSkeleton } from '@/components/Loading';
import { NoBuilding } from '@/components/NoBuilding';
import { inrExact, monthLabel, rpcMessage, todayIST } from '@/lib/format';
import { toast } from '@/lib/toast';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { MessageCircle, Receipt, Search } from 'lucide-react';
import { rentReminderUrl } from '@nexpg/shared/reminder';
import { billPayUrl, matchesBillTenant } from '@nexpg/shared/money-docs';
import Link from 'next/link';
import styles from './bills.module.css';

type Row = Awaited<ReturnType<typeof fetchInvoices>>[number];

export default function BillsPage() {
  const { building } = useBuilding();
  const period = `${todayIST().slice(0, 8)}01`;
  if (!building) return <NoBuilding />;
  return <PropertyBills key={`${building.id}:${period}`} building={building} period={period} />;
}

function PropertyBills({ building, period }: { building: Building; period: string }) {
  const buildingId = building.id;
  const [search, setSearch] = useState('');

  const q = useQuery({
    queryKey: keys.invoices(buildingId, period),
    queryFn: () => fetchInvoices(buildingId, period),
  });

  const older = useQuery({
    queryKey: [...keys.olderUnpaid(buildingId), period],
    queryFn: () => fetchOlderUnpaid(buildingId, period),
  });

  const invoiceIds = [...(q.data ?? []), ...(older.data ?? [])].map((r) => r.id);
  const charges = useQuery({
    queryKey: ['invoice-charges', buildingId, invoiceIds.join(',')],
    queryFn: () => fetchInvoiceCharges(invoiceIds),
    enabled: invoiceIds.length > 0,
  });

  const payments = useQuery({
    queryKey: ['invoice-payments', buildingId, invoiceIds.join(',')],
    queryFn: () => fetchInvoicePayments(invoiceIds),
    enabled: invoiceIds.length > 0,
  });

  const refreshBills = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.invoices(buildingId, period) }),
      queryClient.invalidateQueries({ queryKey: keys.olderUnpaid(buildingId) }),
      queryClient.invalidateQueries({ queryKey: ['invoice-charges', buildingId] }),
      queryClient.invalidateQueries({ queryKey: ['invoice-payments', buildingId] }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.profit(buildingId) }),
    ]);

  // Late fees are added on the server; run the check whenever Payments opens.
  useEffect(() => {
    if (!buildingId || !building?.late_fee_enabled) return;
    applyLateFees(buildingId)
      .then((n) => {
        if (n > 0) void refreshBills();
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildingId, building?.late_fee_enabled]);

  const waive = useMutation({
    mutationFn: (id: string) => waiveLateFee(id),
    onSuccess: async () => {
      toast.success('Late fee waived for this bill.');
      await refreshBills();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not waive late fee')),
  });

  const [payTarget, setPayTarget] = useState<Row | null>(null);

  const gen = useMutation({
    mutationFn: () => generateInvoices(buildingId),
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: keys.invoices(buildingId, period) });
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
      toast.success(
        count === 0
          ? 'All active tenants already have a bill for this month.'
          : `${count} new bill${count === 1 ? '' : 's'} generated.`,
      );
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not generate bills')),
  });

  const charge = useMutation({
    mutationFn: ({ id, label, amount }: { id: string; label: string; amount: number }) => addInvoiceCharge(id, label, amount),
    onSuccess: () => { toast.success('Charge added to invoice.'); void refreshBills(); },
    onError: (err) => toast.error(rpcMessage(err, 'Could not add charge')),
  });

  const [chargeModal, setChargeModal] = useState<{ id: string; tenantName: string } | null>(null);
  const [chargeType, setChargeType] = useState<'meter' | 'custom'>('meter');
  const [prevUnits, setPrevUnits] = useState('');
  const [currUnits, setCurrUnits] = useState('');
  const [ratePerUnit, setRatePerUnit] = useState('10');
  const [customLabel, setCustomLabel] = useState('Maintenance');
  const [customAmount, setCustomAmount] = useState('');

  const meterUnits = Math.max(0, (Number(currUnits) || 0) - (Number(prevUnits) || 0));
  const meterTotal = meterUnits * (Number(ratePerUnit) || 10);

  const handleAddCharge = () => {
    if (!chargeModal) return;
    if (chargeType === 'meter') {
      if (meterUnits <= 0) return toast.error('Current reading must be greater than previous reading.');
      const label = `Electricity (${meterUnits} units @ ₹${ratePerUnit || 10}/unit)`;
      charge.mutate({ id: chargeModal.id, label, amount: meterTotal });
    } else {
      const amt = Number(customAmount);
      if (!Number.isFinite(amt) || amt <= 0) return toast.error('Enter a valid charge amount.');
      charge.mutate({ id: chargeModal.id, label: customLabel.trim() || 'Extra charge', amount: amt });
    }
    setChargeModal(null);
    setPrevUnits('');
    setCurrUnits('');
    setCustomAmount('');
  };

  if (q.isLoading) return <PageSkeleton variant="table" />;
  if (q.isLoadingError) {
    return <EmptyState icon={<Receipt size={28} />} title="Could not load bills" message="Check your connection and try again." action={{ label: 'Retry', onClick: () => void q.refetch() }} />;
  }

  const chargeMap = charges.data ?? new Map();
  const olderRows = older.data ?? [];
  const paymentMap = payments.data ?? new Map();

  const notesFor = (inv: Row, allowWaive: boolean) => {
    const lateFee = (chargeMap.get(inv.id) ?? []).find((c: { kind?: string }) => c.kind === 'late_fee');
    const tags = [];
    if (inv.is_prorated) tags.push(<span key="pr" className={styles.tag}>Pro-rated</span>);
    if (lateFee) {
      tags.push(
        <span key="lf" className={styles.lateTag}>
          {lateFee.label} {inrExact(lateFee.amount)}
          {allowWaive ? (
            <button
              type="button"
              className={styles.waive}
              disabled={waive.isPending}
              onClick={() => {
                if (window.confirm(`Waive the ${inrExact(lateFee.amount)} late fee for ${inv.tenant?.full_name ?? 'this tenant'}?`))
                  waive.mutate(inv.id);
              }}
            >
              Waive
            </button>
          ) : null}
        </span>,
      );
    } else if (inv.late_fee_waived) {
      tags.push(<span key="wv" className={styles.tag}>Late fee waived</span>);
    }
    return tags.length ? <div className={styles.tags}>{tags}</div> : null;
  };

  const renderBills = (title: string, list: Row[], unpaid: boolean) => (
    <section className={styles.section}>
      <h2 className="panelTitle">{title} ({list.length})</h2>
      <div className={styles.billList}>
        {list.map((inv) => {
          const tenantName = inv.tenant?.full_name ?? 'Tenant';
          const balance = balanceOf(inv);
          const paidSoFar = amountPaidOf(inv);
          const reminder = unpaid && inv.tenant?.phone
            ? rentReminderUrl({
                phone: inv.tenant.phone,
                tenantName,
                amount: balance,
                period: inv.billing_period,
                buildingName: building.name,
                payUrl: billPayUrl(building, inv),
                upiId: building.upi_id,
              })
            : null;
          return (
            <article className={styles.billCard} key={inv.id}>
              <div className={styles.billHeading}>
                <Link href={'/tenant/' + inv.tenant_id} className={styles.name}>{tenantName}</Link>
                <span className={styles.amt}>{inrExact(unpaid ? balance : inv.amount)}</span>
              </div>
              <p className={styles.meta}>
                {monthLabel(inv.billing_period)}
                {unpaid
                  ? paidSoFar > 0 && (' \u00b7 ' + inrExact(paidSoFar) + ' already paid')
                  : ' \u00b7 ' + (inv.payment_mode === 'upi' ? 'UPI' : inv.payment_mode === 'bank' ? 'Bank transfer' : 'Cash')}
              </p>
              {notesFor(inv, unpaid)}
              {unpaid ? (
                <div className={styles.actions}>
                  <Button label="Record payment" variant="primary" onClick={() => setPayTarget(inv)} />
                  {reminder ? (
                    <a className={styles.reminder} href={reminder} target="_blank" rel="noopener noreferrer">
                      <MessageCircle size={16} /> WhatsApp reminder
                    </a>
                  ) : null}
                  <Button
                    label="Add charge"
                    variant="ghost"
                    onClick={() => setChargeModal({ id: inv.id, tenantName })}
                    disabled={charge.isPending}
                  />
                </div>
              ) : null}
              <ReceiptLinks payments={paymentMap.get(inv.id) ?? []} />
            </article>
          );
        })}
      </div>
    </section>
  );

  const rows = q.data ?? [];
  const pending = rows.filter((row) => row.status === 'pending');
  const paid = rows.filter((row) => row.status === 'paid');
  const matching = (list: Row[]) => list.filter((row) => matchesBillTenant(row.tenant, search));
  const visibleOlder = matching(olderRows);
  const visiblePending = matching(pending);
  const visiblePaid = matching(paid);
  const hasMatches = visibleOlder.length + visiblePending.length + visiblePaid.length > 0;
  const olderTotal = olderRows.reduce((sum, row) => sum + balanceOf(row), 0);
  const pendingTotal = pending.reduce((sum, row) => sum + balanceOf(row), 0);

  return (
    <div className={styles.page}>
      <div className={styles.summary}>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Earlier unpaid</p>
          <p className={styles.summaryValue}>{older.data ? inrExact(olderTotal) : (older.isError ? 'Unavailable' : 'Loading\u2026')}</p>
        </div>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Pending this month</p>
          <p className={styles.summaryValue}>{inrExact(pendingTotal)}</p>
        </div>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Paid on this month's bills</p>
          <p className={styles.summaryValue}>{inrExact(rows.reduce((sum, row) => sum + amountPaidOf(row), 0))}</p>
        </div>
      </div>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={17} aria-hidden="true" />
          <input type="search" aria-label="Find a tenant by name or phone" placeholder="Search name or phone" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <Button label={gen.isPending ? 'Generating\u2026' : 'Generate bills'} variant="secondary" onClick={() => gen.mutate()} disabled={gen.isPending} />
      </div>

      {older.isError ? (
        <div className={styles.toolbar} role="status">
          <p className={styles.meta}>Could not refresh earlier unpaid bills.</p>
          <Button label="Retry earlier bills" variant="secondary" onClick={() => void older.refetch()} />
        </div>
      ) : null}

      {search.trim() && !hasMatches && older.isSuccess ? <p className={styles.meta} role="status">No bills match this search.</p> : null}
      {visibleOlder.length ? renderBills('Unpaid from earlier months', visibleOlder, true) : null}
      {visiblePending.length ? renderBills('Pending for ' + monthLabel(period), visiblePending, true) : null}
      {visiblePaid.length ? renderBills('Paid for ' + monthLabel(period), visiblePaid, false) : null}
      {!search.trim() && rows.length === 0 ? (
        <EmptyState icon={<Receipt size={28} />} title={'No bills for ' + monthLabel(period)} message="Generate monthly rent bills for active tenants." />
      ) : null}

      {payTarget ? (
        <PaymentDialog
          key={payTarget.id}
          invoice={payTarget}
          tenantName={payTarget.tenant?.full_name ?? 'Tenant'}
          onClose={() => setPayTarget(null)}
          onRecorded={async () => {
            await Promise.all([
              refreshBills(),
              queryClient.invalidateQueries({ queryKey: keys.tenant(payTarget.tenant_id) }),
              queryClient.invalidateQueries({ queryKey: ['tenant-payments', payTarget.tenant_id] }),
              queryClient.invalidateQueries({ queryKey: keys.reports(buildingId) }),
            ]);
          }}
        />
      ) : null}

      {chargeModal ? (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'grid', placeItems: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ backgroundColor: 'var(--white, #ffffff)', color: 'var(--ink, #111)', borderRadius: '16px', padding: '24px', maxWidth: '440px', width: '100%', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Add Extra Charge</h3>
              <button type="button" onClick={() => setChargeModal(null)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#888' }}>✕</button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#666' }}>For tenant: <strong>{chargeModal.tenantName}</strong></p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <button
                type="button"
                onClick={() => setChargeType('meter')}
                style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: chargeType === 'meter' ? '2px solid #2563eb' : '1px solid #ddd', background: chargeType === 'meter' ? '#eff6ff' : '#fff', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
              >
                ⚡ Sub-meter (Electricity)
              </button>
              <button
                type="button"
                onClick={() => setChargeType('custom')}
                style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: chargeType === 'custom' ? '2px solid #2563eb' : '1px solid #ddd', background: chargeType === 'custom' ? '#eff6ff' : '#fff', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
              >
                ➕ Custom Charge
              </button>
            </div>

            {chargeType === 'meter' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Previous reading</label>
                    <p style={{ margin: '0 0 4px', fontSize: '11px', color: '#666' }}>Last month’s meter units</p>
                    <input
                      type="number"
                      placeholder="e.g. 120"
                      value={prevUnits}
                      onChange={(e) => setPrevUnits(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #ccc' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Current reading</label>
                    <p style={{ margin: '0 0 4px', fontSize: '11px', color: '#666' }}>Today’s meter units</p>
                    <input
                      type="number"
                      placeholder="e.g. 165"
                      value={currUnits}
                      onChange={(e) => setCurrUnits(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #ccc' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Rate per unit (₹)</label>
                  <p style={{ margin: '0 0 4px', fontSize: '11px', color: '#666' }}>What you charge for 1 electricity unit, for example 8 or 10.</p>
                  <input
                    type="number"
                    placeholder="e.g. 8"
                    value={ratePerUnit}
                    onChange={(e) => setRatePerUnit(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #ccc' }}
                  />
                </div>

                <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '13px', color: '#166534' }}>
                  Units consumed: <strong>{meterUnits} units</strong>
                  <br />
                  Electricity amount: <strong>{inrExact(meterTotal)}</strong>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Charge description</label>
                  <p style={{ margin: '0 0 4px', fontSize: '11px', color: '#666' }}>What this extra charge is for. Tenants will see this on the bill.</p>
                  <input
                    type="text"
                    placeholder="e.g. Maintenance / Deep cleaning"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #ccc' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Amount in Rupees (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 500"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #ccc' }}
                  />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '20px' }}>
              <Button label="Cancel" variant="secondary" onClick={() => setChargeModal(null)} />
              <Button label={charge.isPending ? 'Adding...' : 'Add to Bill'} variant="primary" onClick={handleAddCharge} disabled={charge.isPending} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
