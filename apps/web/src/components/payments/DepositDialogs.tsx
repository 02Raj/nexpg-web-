'use client';

import { settleSecurityDeposit } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { inrExact, rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { PaymentMode, SecurityDeposit } from '@/types/database';
import { DEPOSIT_DEDUCTION_REASONS, reviewDepositDeductions, settlementText, settlementTotals, whatsAppUrl } from '@nexpg/shared/money-docs';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import s from './payments.module.css';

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
  const [mode, setMode] = useState<PaymentMode | null>(null);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<SecurityDeposit | null>(null);

  const settled = saved ?? (deposit.status === 'refunded' ? deposit : null);
  const amount = Number(deposit.amount);
  const { deductions, deducted, refund, error } = reviewDepositDeductions(amount, rows);
  const canSave = !error && (refund === 0 || mode !== null);

  const save = useMutation({
    mutationFn: () => settleSecurityDeposit({ depositId: deposit.id, deductions, refundMode: refund > 0 ? mode : null, note: note.trim() || null }),
    onSuccess: async (d) => {
      toast.success(`Deposit settled. Refund ${inrExact(Number(d.refund_amount ?? refund))}.`);
      setSaved(d);
      await onDone();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not settle the deposit')),
  });

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !save.isPending) onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose, save.isPending]);

  const close = () => { if (!save.isPending) onClose(); };

  const update = (i: number, patch: Partial<Row>) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  if (settled) {
    const savedDeductions = settled.deductions ?? [];
    const recordedRefund = Number(settled.refund_amount ?? settlementTotals(amount, savedDeductions).refund);
    const text = settlementText({
      buildingName,
      tenantName,
      bedLabel,
      amount,
      deductions: savedDeductions,
      refundAmount: settled.refund_amount,
      refundMode: settled.refund_mode,
      refundedOn: settled.refunded_at,
      note: settled.settlement_note,
    });
    const wa = whatsAppUrl(tenantPhone, text);
    return (
      <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="settle-done" onClick={onClose}>
        <div className={s.dialog} onClick={(e) => e.stopPropagation()}>
          <div className={s.head}>
            <div>
              <h3 id="settle-done" className={s.title}>Deposit settlement</h3>
              <p className={s.hint}>{tenantName} \u00b7 {bedLabel}</p>
            </div>
            <button type="button" className={s.close} onClick={onClose} aria-label="Close">\u2715</button>
          </div>
          <div className={s.billLine}><span>Deposit received</span><strong>{inrExact(amount)}</strong></div>
          {savedDeductions.length ? (
            <ul className={s.settlementItems}>
              {savedDeductions.map((item, index) => <li key={index}><span>{item.label}</span><strong>{inrExact(item.amount)}</strong></li>)}
            </ul>
          ) : <p className={s.hint}>No deductions</p>}
          <div className={s.billLine}>
            <span>{recordedRefund > 0 ? 'Refund recorded' : 'No refund due'}</span>
            <strong>{inrExact(recordedRefund)}</strong>
          </div>
          {settled.refund_mode ? <p className={s.hint}>Paid by {MODES.find((entry) => entry.value === settled.refund_mode)?.label}</p> : null}
          {settled.settlement_note ? <p className={s.settlementNote}>{settled.settlement_note}</p> : null}
          <div className={s.receiptBtns}>
            {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className={s.waBtn}>Share on WhatsApp</a> : null}
            <button type="button" className={s.printBtn} onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                toast.success('Settlement copied.');
              } catch {
                toast.error('Could not copy the settlement.');
              }
            }}>Copy settlement</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={s.backdrop} role="dialog" aria-modal="true" aria-labelledby="settle-title" onClick={close}>
      <div className={s.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={s.head}>
          <div>
            <p className={s.kicker}>Security deposit</p>
            <h3 id="settle-title" className={s.title}>
              Settle {tenantName.split(' ')[0]}&apos;s deposit
            </h3>
          </div>
          <button type="button" className={s.close} onClick={close} aria-label="Close" disabled={save.isPending}>
            ✕
          </button>
        </div>

        <div className={s.billLine}>
          <span>Deposit received</span>
          <strong>{inrExact(amount)}</strong>
        </div>

        <p className={s.label}>Deductions</p>
        {rows.length === 0 ? (
          <p className={s.hint} style={{ color: 'var(--ink-muted)', marginTop: 0 }}>
            Leave this empty for a full refund.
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
              onChange={(e) => update(i, { amount: e.target.value })}
              aria-label={`Deduction ${i + 1} amount`}
            />
            <button type="button" className={s.close} onClick={() => setRows((cur) => cur.filter((_, j) => j !== i))} aria-label="Remove deduction">
              ✕
            </button>
          </div>
        ))}
        {rows.length < 10 ? (
          <div className={s.chipRow}>
            {DEPOSIT_DEDUCTION_REASONS.map((label) => (
              <button key={label} type="button" className={s.chip} onClick={() => setRows((cur) => [...cur, { label, amount: '' }])}>
                + {label}
              </button>
            ))}
            <button type="button" className={s.chip} onClick={() => setRows((cur) => [...cur, { label: '', amount: '' }])}>
              + Other
            </button>
          </div>
        ) : null}

        {deducted > 0 ? <div className={s.billLine}><span>Total deductions</span><strong>{inrExact(deducted)}</strong></div> : null}
        <div className={s.billLine}>
          <span>Refund to tenant</span>
          <strong>{inrExact(refund)}</strong>
        </div>
        {error ? <p className={s.error} role="alert">{error}</p> : null}

        {refund > 0 && !error ? (
          <>
            <p className={s.label}>How did you refund the tenant?</p>
            <p className={s.hint}>Send the money first, then record it here.</p>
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
          <Button label="Cancel" variant="secondary" onClick={close} disabled={save.isPending} />
          <Button
            label={save.isPending ? 'Saving\u2026' : refund > 0 ? 'Record refund ' + inrExact(refund) : 'Close deposit'}
            variant="primary"
            disabled={!canSave || save.isPending}
            onClick={() => { if (canSave && !save.isPending) save.mutate(); }}
          />
        </div>
      </div>
    </div>
  );
}
