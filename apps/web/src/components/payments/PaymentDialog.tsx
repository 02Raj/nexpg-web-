'use client';

import { balanceOf, fetchReceipt, recordPayment } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { inrExact, monthLabel, rpcMessage, todayIST } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { MonthlyInvoice, PaymentMode } from '@/types/database';
import { receiptNumber, receiptWhatsAppUrl } from '@nexpg/shared/receipt';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import s from './payments.module.css';

const MODES: { id: PaymentMode; label: string }[] = [
  { id: 'upi', label: 'UPI' },
  { id: 'cash', label: 'Cash' },
  { id: 'bank', label: 'Bank' },
];

/**
 * Record a full or part payment on one bill, then offer the receipt
 * (WhatsApp text or printable page).
 */
export function PaymentDialog({
  invoice,
  tenantName,
  onClose,
  onRecorded,
  initialPaymentId = null,
}: {
  invoice: Pick<MonthlyInvoice, 'id' | 'amount' | 'amount_paid' | 'status' | 'billing_period'>;
  tenantName: string;
  onClose: () => void;
  onRecorded: () => void | Promise<unknown>;
  /** Open straight on the receipt of a payment recorded elsewhere (one-tap "paid in full"). */
  initialPaymentId?: string | null;
}) {
  const balance = balanceOf(invoice);
  const alreadyPaid = Number(invoice.amount) - balance;
  const [amount, setAmount] = useState(String(balance));
  const [mode, setMode] = useState<PaymentMode>('upi');
  const [paidOn, setPaidOn] = useState(todayIST());
  const [note, setNote] = useState('');
  const [paymentId, setPaymentId] = useState<string | null>(initialPaymentId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const value = Number(amount);
  const invalid = !Number.isFinite(value) || value <= 0 || value > balance + 0.001;
  const isPart = !invalid && value < balance;

  const save = useMutation({
    mutationFn: () => recordPayment({ invoiceId: invoice.id, amount: value, mode, paidOn, note }),
    onSuccess: async (id) => {
      setPaymentId(id);
      toast.success(isPart ? 'Part payment recorded.' : 'Payment recorded — bill fully paid.');
      await onRecorded();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not record payment')),
  });

  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="pay-title" onClick={onClose}>
      <div className={s.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={s.head}>
          <div>
            <p className={s.kicker}>{monthLabel(invoice.billing_period)}</p>
            <h3 id="pay-title" className={s.title}>
              {paymentId ? 'Payment recorded' : `Record payment · ${tenantName}`}
            </h3>
          </div>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {paymentId ? (
          <ReceiptReady paymentId={paymentId} onClose={onClose} />
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!invalid && !save.isPending) save.mutate();
            }}
          >
            <div className={s.billLine}>
              <span>Bill {inrExact(invoice.amount)}</span>
              {alreadyPaid > 0 ? <span>Paid {inrExact(alreadyPaid)}</span> : null}
              <strong>Due {inrExact(balance)}</strong>
            </div>

            <label className={s.label} htmlFor="pay-amount">
              Amount received (₹)
            </label>
            <div className={s.amountRow}>
              <input
                id="pay-amount"
                className={s.input}
                inputMode="decimal"
                value={amount}
                autoFocus
                onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              />
              <button type="button" className={s.chip} onClick={() => setAmount(String(balance))}>
                Full {inrExact(balance)}
              </button>
              {balance >= 200 ? (
                <button type="button" className={s.chip} onClick={() => setAmount(String(Math.round(balance / 2)))}>
                  Half
                </button>
              ) : null}
            </div>
            {invalid && amount ? (
              <p className={s.error}>Enter an amount between ₹1 and {inrExact(balance)}.</p>
            ) : isPart ? (
              <p className={s.hint}>Part payment — {inrExact(balance - value)} will stay due on this bill.</p>
            ) : (
              <p className={s.hint}>Type the amount received, or tap Full if they paid the whole due.</p>
            )}

            <p className={s.label}>Paid by</p>
            <div className={s.modes} role="radiogroup" aria-label="Payment mode">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.id}
                  className={`${s.mode} ${mode === m.id ? s.modeOn : ''}`}
                  onClick={() => setMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className={s.grid2}>
              <div>
                <label className={s.label} htmlFor="pay-date">
                  Date received
                </label>
                <input
                  id="pay-date"
                  type="date"
                  className={s.input}
                  value={paidOn}
                  max={todayIST()}
                  onChange={(e) => setPaidOn(e.target.value)}
                />
              </div>
              <div>
                <label className={s.label} htmlFor="pay-note">
                  Note <span className={s.optional}>(optional)</span>
                </label>
                <input
                  id="pay-note"
                  className={s.input}
                  value={note}
                  maxLength={120}
                  placeholder="UPI ref, cheque no…"
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>

            <div className={s.actions}>
              <Button label="Cancel" variant="secondary" onClick={onClose} />
              <Button
                type="submit"
                label={save.isPending ? 'Saving…' : isPart ? `Record ${inrExact(value)} part payment` : 'Record full payment'}
                variant="primary"
                disabled={invalid || save.isPending}
              />
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/** After saving: receipt number, WhatsApp and print. */
function ReceiptReady({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const r = useQuery({ queryKey: ['receipt', paymentId], queryFn: () => fetchReceipt(paymentId) });
  return (
    <div className={s.done}>
      <div className={s.doneIcon} aria-hidden="true">
        ✓
      </div>
      {r.data ? (
        <>
          <p className={s.doneTitle}>
            Receipt {receiptNumber(r.data.payment.receipt_no)} · {inrExact(r.data.payment.amount)}
          </p>
          <ReceiptButtons data={r.data} />
        </>
      ) : (
        <p className={s.hint}>Preparing receipt…</p>
      )}
      <button type="button" className={s.linkBtn} onClick={onClose}>
        Done
      </button>
    </div>
  );
}

type ReceiptData = Awaited<ReturnType<typeof fetchReceipt>>;

export function receiptInput(data: ReceiptData) {
  return {
    receiptNo: data.payment.receipt_no,
    buildingName: data.building.name,
    tenantName: data.tenant.full_name,
    bedLabel: data.bedLabel,
    period: data.invoice.billing_period,
    amount: Number(data.payment.amount),
    mode: data.payment.payment_mode,
    paidOn: data.payment.paid_on,
    billTotal: Number(data.invoice.amount),
    paidToDate: data.paidToDate,
  };
}

export function ReceiptButtons({ data, compact }: { data: ReceiptData; compact?: boolean }) {
  const wa = receiptWhatsAppUrl(data.tenant.phone, receiptInput(data));
  return (
    <div className={compact ? s.receiptBtnsCompact : s.receiptBtns}>
      {wa ? (
        <a href={wa} target="_blank" rel="noopener noreferrer" className={s.waBtn}>
          Send receipt on WhatsApp
        </a>
      ) : null}
      <Link href={`/receipt/${data.payment.id}`} target="_blank" className={s.printBtn}>
        View / print PDF
      </Link>
    </div>
  );
}

/** Small "#0007" links for a bill's payments; each opens the printable receipt. */
export function ReceiptLinks({ payments }: { payments: { id: string; receipt_no: number; amount: number }[] }) {
  if (!payments.length) return null;
  return (
    <span className={s.receiptLinks}>
      {payments.map((p) => (
        <Link key={p.id} href={`/receipt/${p.id}`} target="_blank" title={`Receipt for ${inrExact(p.amount)}`}>
          🧾 {receiptNumber(p.receipt_no)}
        </Link>
      ))}
    </span>
  );
}
