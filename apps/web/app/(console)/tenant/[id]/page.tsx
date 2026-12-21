'use client';

import {
  amountPaidOf,
  balanceOf,
  fetchBedMoves,
  fetchTenantDetail,
  fetchTenantPayments,
  vacateTenant,
} from '@/api/nexpg';
import { SettleDepositDialog } from '@/components/payments/DepositDialogs';
import { depositReceiptText, settlementText, whatsAppUrl } from '@nexpg/shared/money-docs';
import { TenantDocuments } from '@/components/TenantDocuments';
import { PaymentDialog, ReceiptLinks } from '@/components/payments/PaymentDialog';
import { MoveOutDialog, TransferDialog } from '@/components/payments/TenantMoveDialogs';
import { monthLabel } from '@/lib/format';
import { paymentModeLabel, receiptNumber } from '@nexpg/shared/receipt';
import Link from 'next/link';
import { useState } from 'react';
import type { MonthlyInvoice } from '@/types/database';
import { Button } from '@/components/Button';
import { PageSkeleton } from '@/components/Loading';
import { inrExact, prettyDate, rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useToastOnError } from '@/hooks/useToastOnError';
import { EmptyState } from '@/components/EmptyState';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRightLeft, Calendar, CalendarClock, CheckCircle2, Clock, FileText, Phone, ShieldCheck, UserX, Wallet } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import styles from './tenant.module.css';

export default function TenantPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { building, isOwner } = useBuilding();

  const q = useQuery({
    queryKey: keys.tenant(id),
    queryFn: () => fetchTenantDetail(id),
    enabled: Boolean(id),
  });

  const payments = useQuery({
    queryKey: ['tenant-payments', id],
    queryFn: () => fetchTenantPayments(id),
    enabled: Boolean(id) && isOwner,
  });
  const moves = useQuery({ queryKey: ['tenant-moves', id], queryFn: () => fetchBedMoves(id), enabled: Boolean(id) });

  const [payInvoice, setPayInvoice] = useState<MonthlyInvoice | null>(null);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showMoveOut, setShowMoveOut] = useState(false);
  const [showSettle, setShowSettle] = useState(false);

  const invalidate = async () => {
    const b = building?.id ?? '';
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.tenant(id) }),
      queryClient.invalidateQueries({ queryKey: ['tenant-payments', id] }),
      queryClient.invalidateQueries({ queryKey: ['tenant-moves', id] }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(b) }),
      queryClient.invalidateQueries({ queryKey: keys.occupancy(b) }),
      queryClient.invalidateQueries({ queryKey: keys.tenants(b) }),
      queryClient.invalidateQueries({ queryKey: ['invoices', b] }),
    ]);
  };

  const vacate = useMutation({
    mutationFn: () => vacateTenant(id),
    onSuccess: async () => {
      toast.success('Tenant vacated. Bed is now empty.');
      await invalidate();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not vacate tenant')),
  });
  useToastOnError(q.error, 'Tenant not found');

  if (q.isLoading) return <PageSkeleton variant="profile" />;
  if (q.error || !q.data) {
    return (
      <EmptyState
        icon={<UserX size={28} />}
        title="Tenant not found"
        message="This profile may have been removed or you may not have access."
        action={{ label: 'Back to beds', onClick: () => router.push('/beds') }}
      />
    );
  }

  const { tenant, deposit, invoices, bedLabel } = q.data;

  const confirmVacate = () => {
    if (
      window.confirm(
        'Vacate this tenant? The bed will be freed. Future rent invoices will stop. Security deposit will move to Refund due.',
      )
    ) {
      vacate.mutate();
    }
  };

  const buildingName = building?.name ?? 'PG';
  function depositActions() {
    if (!deposit) return null;
    if (deposit.status === 'refund_due') {
      return <Button label="Settle deposit" variant="secondary" onClick={() => setShowSettle(true)} className={styles.mtFull} />;
    }
    if (deposit.status === 'refunded') {
      const wa = whatsAppUrl(
        tenant.phone,
        settlementText({
          buildingName,
          tenantName: tenant.full_name,
          bedLabel,
          amount: Number(deposit.amount),
          deductions: deposit.deductions ?? [],
          refundAmount: deposit.refund_amount,
          refundMode: deposit.refund_mode,
          refundedOn: deposit.refunded_at,
          note: deposit.settlement_note,
        }),
      );
      return (
        <>
          <p className={styles.depNote}>
            Refunded {inrExact(Number(deposit.refund_amount ?? deposit.amount))}
            {deposit.refunded_at ? ` on ${prettyDate(deposit.refunded_at.slice(0, 10))}` : ''}
            {(deposit.deductions ?? []).length ? ` · ${(deposit.deductions ?? []).length} deduction(s)` : ''}
          </p>
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className={styles.depLink}>
              Send settlement slip
            </a>
          ) : null}
        </>
      );
    }
    const wa = whatsAppUrl(
      tenant.phone,
      depositReceiptText({
        buildingName,
        tenantName: tenant.full_name,
        bedLabel,
        amount: Number(deposit.amount),
        receivedOn: deposit.received_on ?? tenant.join_date,
      }),
    );
    return wa && Number(deposit.amount) > 0 ? (
      <a href={wa} target="_blank" rel="noopener noreferrer" className={styles.depLink}>
        Send deposit receipt
      </a>
    ) : null;
  }

  return (
    <div className={styles.page}>
      <div className={styles.appBar}>
        <button type="button" onClick={() => router.back()} className={styles.backBtn}>
          <ArrowLeft size={18} />
          <span>Back</span>
        </button>
      </div>

      <div className={styles.headerCard}>
        <div className={styles.headerTop}>
          <span className={styles.bedLabel}>{bedLabel}</span>
          {tenant.status === 'active' ? (
            <span className={styles.statusActive}>Active</span>
          ) : (
            <span className={styles.statusVacated}>Vacated</span>
          )}
        </div>
        <h1 className={styles.tenantName}>{tenant.full_name}</h1>
        <div className={styles.headerMeta}>
          <span className={styles.metaItem}>
            <Phone size={14} /> {tenant.phone}
          </span>
          <span className={styles.metaItem}>
            <Calendar size={14} /> Joined {prettyDate(tenant.join_date)}
          </span>
          {tenant.status === 'active' && tenant.move_out_on ? (
            <span className={`${styles.metaItem} ${styles.leaving}`}>
              <CalendarClock size={14} /> Leaving {prettyDate(tenant.move_out_on)}
            </span>
          ) : null}
        </div>
        {(tenant.status === 'active' && building) || isOwner ? (
          <div className={styles.quickActions}>
            {isOwner ? (
              <Link href={`/statement/${tenant.id}`} target="_blank" className={styles.quickBtn}>
                <FileText size={15} /> Account statement
              </Link>
            ) : null}
            {tenant.status === 'active' && building ? (
              <>
                <button type="button" className={styles.quickBtn} onClick={() => setShowTransfer(true)}>
                  <ArrowRightLeft size={15} /> Change room / bed
                </button>
                <button type="button" className={styles.quickBtn} onClick={() => setShowMoveOut(true)}>
                  <CalendarClock size={15} /> {tenant.move_out_on ? 'Edit move-out date' : 'Set move-out date'}
                </button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className={styles.financialGrid}>
        <div className={styles.finCard}>
          <div className={styles.finHeader}>
            <Wallet size={16} className={styles.finIcon} />
            <span className="kicker">Monthly rent</span>
          </div>
          <div className={styles.finAmount}>{inrExact(tenant.monthly_rent)}</div>
        </div>

        {isOwner ? (
        <div className={styles.finCard} id="deposit">
          <div className={styles.finHeader}>
            <ShieldCheck size={16} className={styles.finIcon} />
            <span className="kicker">Security</span>
            {deposit ? <span className={styles.secStatus} data-status={deposit.status}>{deposit.status.replace('_', ' ')}</span> : null}
          </div>
          <div className={styles.finAmount}>{inrExact(deposit?.amount ?? 0)}</div>
          {deposit ? depositActions() : null}
        </div>
        ) : null}
      </div>

      <TenantDocuments tenant={tenant} />

      {isOwner ? (
      <div className={styles.billsSection}>
        <h2 className="section">Bills</h2>
        {invoices.length === 0 ? (
          <p className="bodyMuted">No rent invoices yet.</p>
        ) : (
          <div className={styles.invoiceList}>
            {invoices.map((inv) => {
              const due = balanceOf(inv);
              const paidSoFar = amountPaidOf(inv);
              const invPayments = (payments.data ?? []).filter((p) => p.invoice_id === inv.id);
              return (
                <div key={inv.id} className={styles.invoiceCard}>
                  <div className={styles.invInfo}>
                    <div className={styles.invAmount}>{inrExact(inv.amount)}</div>
                    <div className={styles.invPeriod}>
                      {monthLabel(inv.billing_period)}
                      {inv.status === 'pending' && paidSoFar > 0 ? ` · ${inrExact(paidSoFar)} paid` : ''}
                    </div>
                    <ReceiptLinks payments={invPayments} />
                  </div>

                  <div className={styles.invAction}>
                    {inv.status === 'pending' ? (
                      <div className={styles.invPending}>
                        <Clock size={14} className={styles.iconPending} />
                        <span className={styles.dueText}>Due {inrExact(due)}</span>
                        <Button label="Record payment" variant="success" onClick={() => setPayInvoice(inv)} />
                      </div>
                    ) : (
                      <div className={styles.invPaid}>
                        <CheckCircle2 size={16} className={styles.iconPaid} />
                        <span>Paid · {inv.payment_mode ? paymentModeLabel(inv.payment_mode) : ''}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {(payments.data ?? []).length > 0 ? (
          <>
            <h3 className={styles.subTitle}>Payment history</h3>
            <ul className={styles.history}>
              {(payments.data ?? []).map((p) => (
                <li key={p.id}>
                  <span>{prettyDate(p.paid_on)}</span>
                  <span>{paymentModeLabel(p.payment_mode)}</span>
                  <strong>{inrExact(p.amount)}</strong>
                  <Link href={`/receipt/${p.id}`} target="_blank">
                    Receipt {receiptNumber(p.receipt_no)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      ) : null}

      {(moves.data ?? []).length > 0 ? (
        <div className={styles.billsSection}>
          <h2 className="section">Room history</h2>
          <ul className={styles.history}>
            {(moves.data ?? []).map((m) => (
              <li key={m.id}>
                <span>{prettyDate(m.moved_at.slice(0, 10))}</span>
                <span>
                  {m.from_label || 'Old bed'} → {m.to_label || 'New bed'}
                </span>
                {isOwner && Number(m.old_rent) !== Number(m.new_rent) ? (
                  <strong>
                    {inrExact(m.old_rent)} → {inrExact(m.new_rent)}
                  </strong>
                ) : (
                  <span />
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tenant.status === 'active' ? (
        <div className={styles.dangerZone}>
          <Button label={vacate.isPending ? 'Checking out…' : isOwner ? 'Vacate tenant' : 'Check out tenant'} variant="danger" onClick={confirmVacate} className={styles.fullWidth} />
        </div>
      ) : null}

      {payInvoice ? (
        <PaymentDialog
          invoice={payInvoice}
          tenantName={tenant.full_name}
          onClose={() => setPayInvoice(null)}
          onRecorded={invalidate}
        />
      ) : null}
      {showTransfer && building ? (
        <TransferDialog
          tenantId={tenant.id}
          tenantName={tenant.full_name}
          buildingId={building.id}
          currentBedId={tenant.bed_id}
          currentRent={Number(tenant.monthly_rent)}
          canChangeRent={isOwner}
          onClose={() => setShowTransfer(false)}
          onDone={invalidate}
        />
      ) : null}
      {showSettle && deposit ? (
        <SettleDepositDialog
          deposit={deposit}
          tenantName={tenant.full_name}
          tenantPhone={tenant.phone}
          bedLabel={bedLabel}
          buildingName={buildingName}
          onClose={() => setShowSettle(false)}
          onDone={invalidate}
        />
      ) : null}
      {showMoveOut ? (
        <MoveOutDialog
          tenantId={tenant.id}
          tenantName={tenant.full_name}
          current={tenant.move_out_on}
          onClose={() => setShowMoveOut(false)}
          onDone={invalidate}
        />
      ) : null}
    </div>
  );
}
