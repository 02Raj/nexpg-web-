'use client';

import { settleSecurityDeposit } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { inrExact, rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { DepositDeduction, PaymentMode, SecurityDeposit } from '@/types/database';
import { settlementText, settlementTotals, whatsAppUrl } from '@nexpg/shared/money-docs';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import s from './payments.module.css';

const COMMON = ['Pending rent', 'Electricity dues', 'Damage / repairs', 'Cleaning', 'Key not returned', 'Short notice'];
const MODES: { value: PaymentMode; label: string }[] = [
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
];

type Row = { label: string; amount: string };

/** Settle a refund-due deposit: list deductions, see the refund, then send the settlement slip. */
export function SettleDepositDialog({
  deposit,
  tenantName,
  tenantPhone,
  bedLabel,
  buildingName,
  onClose,
  onDone,
}: {
  deposit: SecurityDeposit;
  tenantName: string;
  tenantPhone: string;
  bedLabel?: string;
  buildingName: string;
  onClose: () => void;
  onDone: () => void | Promise<unknown>;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [mode, setMode] = useState<PaymentMode>('upi');
  const [note, setNote] = useState('');
  const [settled, setSettled] = useState<SecurityDeposit | null>(null);

  const amount = Number(deposit.amount);
  const deductions: DepositDeduction[] = rows
    .map((r) => ({ label: r.label.trim(), amount: Number(r.amount) }))
    .filter((d) => d.label && d.amount > 0);
  const incomplete = rows.some((r) => (r.label.trim() === '') !== (r.amount === '') || (r.amount !== '' && !(Number(r.amount) > 0)));
  const { deducted, refund } = settlementTotals(amount, deductions);
  const tooMuch = deducted > amount;

  const save = useMutation({
    mutationFn: () => settleSecurityDeposit({ depositId: deposit.id, deductions, refundMode: refund > 0 ? mode : null, note: note.trim() || null }),
    onSuccess: async (d) => {
      toast.success(`Deposit settled. Refund ${inrExact(Number(d.refund_amount ?? refund))}.`);
      setSettled(d);
      await onDone();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not settle the deposit')),
  });

  const update = (i: number, patch: Partial<Row>) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  if (settled) {
    const text = settlementText({
      buildingName,
      tenantName,
      bedLabel,
      amount,
      deductions: settled.deductions ?? deductions,
      refundAmount: settled.refund_amount,
      refundMode: settled.refund_mode,
      refundedOn: settled.refunded_at,
      note: settled.settlement_note,
    });
    const wa = whatsAppUrl(tenantPhone, text);
    return (
      <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="settle-done" onClick={onClose}>
        <div className={s.dialog} onClick={(e) => e.stopPropagation()}>
          <div className={s.done}>
            <div className={s.doneIcon}>✓</div>
            <h3 id="settle-done" className={s.doneTitle}>
              Refund {inrExact(Number(settled.refund_amount ?? refund))}
            </h3>
            <p className={s.hint} style={{ color: 'var(--ink-muted)' }}>
              Send {tenantName.split(' ')[0]} the settlement slip so the deductions are on record.
            </p>
            <div className={s.receiptBtns}>
              {wa ? (
                <a href={wa} target="_blank" rel="noopener noreferrer" className={s.waBtn}>
                  Send settlement on WhatsApp
                </a>
              ) : null}
              <button type="button" className={s.printBtn} onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Copied'))}>
                Copy text
              </button>
            </div>
            <Button label="Done" variant="secondary" onClick={onClose} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="settle-title" onClick={onClose}>
      <div className={s.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={s.head}>
          <div>
            <p className={s.kicker}>Security deposit</p>
            <h3 id="settle-title" className={s.title}>
              Settle {tenantName.split(' ')[0]}&apos;s deposit
            </h3>
          </div>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className={s.billLine}>
          <span>Deposit held</span>
          <strong>{inrExact(amount)}</strong>
        </div>

        <p className={s.label}>Deductions</p>
        {rows.length === 0 ? (
          <p className={s.hint} style={{ color: 'var(--ink-muted)', marginTop: 0 }}>
            No deductions: the full deposit is refunded. Add one only for something you can explain.
          </p>
        ) : null}
        {rows.map((r, i) => (
          <div key={i} className={s.deductRow}>
            <input
              className={s.input}
              placeholder="Reason"
              value={r.label}
              maxLength={80}
              onChange={(e) => update(i, { label: e.target.value })}
              aria-label={`Deduction ${i + 1} reason`}
            />
            <input
              className={s.input}
              placeholder="₹"
              inputMode="decimal"
              value={r.amount}
              onChange={(e) => update(i, { amount: e.target.value.replace(/[^\d.]/g, '') })}
              aria-label={`Deduction ${i + 1} amount`}
            />
            <button type="button" className={s.close} onClick={() => setRows((cur) => cur.filter((_, j) => j !== i))} aria-label="Remove deduction">
              ✕
            </button>
          </div>
        ))}
        {rows.length < 10 ? (
          <div className={s.chipRow}>
            {COMMON.map((label) => (
              <button key={label} type="button" className={s.chip} onClick={() => setRows((cur) => [...cur, { label, amount: '' }])}>
                + {label}
              </button>
            ))}
            <button type="button" className={s.chip} onClick={() => setRows((cur) => [...cur, { label: '', amount: '' }])}>
              + Other
            </button>
          </div>
        ) : null}

        <div className={s.billLine}>
          <span>Refund to tenant</span>
          <strong>{inrExact(tooMuch ? 0 : refund)}</strong>
        </div>
        {tooMuch ? <p className={s.error}>Deductions are more than the deposit.</p> : null}
        {incomplete ? <p className={s.error}>Give each deduction a reason and an amount.</p> : null}

        {refund > 0 && !tooMuch ? (
          <>
            <p className={s.label}>Refund paid by</p>
            <div className={s.modes}>
              {MODES.map((m) => (
                <button key={m.value} type="button" className={`${s.mode} ${mode === m.value ? s.modeOn : ''}`} onClick={() => setMode(m.value)} aria-pressed={mode === m.value}>
                  {m.label}
                </button>
              ))}
            </div>
          </>
        ) : null}

        <label className={s.label} htmlFor="settle-note">
          Note <span className={s.optional}>(optional)</span>
        </label>
        <input id="settle-note" className={s.input} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Refund sent to the same UPI" />

        <div className={s.actions}>
          <Button label="Cancel" variant="secondary" onClick={onClose} />
          <Button
            label={save.isPending ? 'Saving…' : `Settle · refund ${inrExact(tooMuch ? 0 : refund)}`}
            variant="primary"
            disabled={tooMuch || incomplete || save.isPending}
            onClick={() => save.mutate()}
          />
        </div>
      </div>
    </div>
  );
}
