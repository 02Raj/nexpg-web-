'use client';

import { applyLateFees, updateLateFeeRules } from '@/api/nexpg';
import { rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import type { Building } from '@/types/database';
import {
  describeLateFee,
  lateFeeExample,
  lateFeeRulesOf,
  validateLateFeeRules,
  type LateFeeRules,
} from '@nexpg/shared/operations';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import styles from './late-fee-settings.module.css';

type Draft = { enabled: boolean; type: LateFeeRules['type']; amount: string; graceDays: string; cap: string };

function toDraft(building: Building): Draft {
  const r = lateFeeRulesOf(building);
  return {
    enabled: r.enabled,
    type: r.type,
    amount: r.amount ? String(r.amount) : '',
    graceDays: String(r.graceDays),
    cap: r.cap == null ? '' : String(r.cap),
  };
}

function toRules(d: Draft): LateFeeRules {
  return {
    enabled: d.enabled,
    type: d.type,
    amount: Number(d.amount) || 0,
    graceDays: d.graceDays === '' ? NaN : Number(d.graceDays),
    cap: d.type === 'per_day' && d.cap !== '' ? Number(d.cap) : null,
  };
}

/** Owner sets the late-fee rule once; the system adds it to unpaid bills automatically. */
export function LateFeeSettings({ building }: { building: Building }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(building));
  const [tried, setTried] = useState(false);

  useEffect(() => {
    setDraft(toDraft(building));
    // Reset only when switching property or after a save refreshes the row.
  }, [building.id, building.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const rules = toRules(draft);
  const error = validateLateFeeRules(rules);
  const saved = lateFeeRulesOf(building);
  const dirty = JSON.stringify(rules) !== JSON.stringify({ ...saved, cap: saved.type === 'per_day' ? saved.cap : null });

  const save = useMutation({
    mutationFn: async () => {
      await updateLateFeeRules(building.id, rules);
      return rules.enabled ? applyLateFees(building.id).catch(() => 0) : 0;
    },
    onSuccess: async (applied) => {
      setTried(false);
      toast.success(
        rules.enabled
          ? applied > 0
            ? `Late fee rule saved. Added to ${applied} overdue bill${applied === 1 ? '' : 's'}.`
            : 'Late fee rule saved. It will apply automatically to bills that become overdue.'
          : 'Late fees turned off.',
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.buildings }),
        queryClient.invalidateQueries({ queryKey: ['invoices', building.id] }),
        queryClient.invalidateQueries({ queryKey: keys.olderUnpaid(building.id) }),
        queryClient.invalidateQueries({ queryKey: keys.dashboard(building.id) }),
      ]);
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save late fee rule')),
  });

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const example = lateFeeExample(rules, building.billing_date);

  return (
    <section className="panel">
      <div className={styles.head}>
        <div>
          <h2 className="panelTitle">Automatic late fee</h2>
          <p className="panelMuted">Added to unpaid rent bills by itself. You can waive it on any bill.</p>
        </div>
        <label className={styles.switch}>
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(e) => set('enabled', e.target.checked)}
            aria-label="Charge late fee automatically"
          />
          <span aria-hidden="true" />
        </label>
      </div>

      {draft.enabled ? (
        <div className={styles.body}>
          <div className={styles.segment} role="radiogroup" aria-label="Late fee type">
            <button
              type="button"
              role="radio"
              aria-checked={draft.type === 'flat'}
              className={draft.type === 'flat' ? styles.segOn : styles.seg}
              onClick={() => set('type', 'flat')}
            >
              One-time fee
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={draft.type === 'per_day'}
              className={draft.type === 'per_day' ? styles.segOn : styles.seg}
              onClick={() => set('type', 'per_day')}
            >
              Per day
            </button>
          </div>

          <div className={styles.grid}>
            <label className={styles.field}>
              <span>{draft.type === 'flat' ? 'Late fee (₹)' : 'Fee per day (₹)'}</span>
              <input
                inputMode="decimal"
                value={draft.amount}
                onChange={(e) => set('amount', e.target.value.replace(/[^\d.]/g, ''))}
                placeholder={draft.type === 'flat' ? '200' : '50'}
              />
            </label>
            <label className={styles.field}>
              <span>Grace days after rent day</span>
              <input
                inputMode="numeric"
                value={draft.graceDays}
                onChange={(e) => set('graceDays', e.target.value.replace(/\D/g, '').slice(0, 2))}
                placeholder="5"
              />
            </label>
            {draft.type === 'per_day' ? (
              <label className={styles.field}>
                <span>
                  Maximum (₹) <small>optional</small>
                </span>
                <input
                  inputMode="decimal"
                  value={draft.cap}
                  onChange={(e) => set('cap', e.target.value.replace(/[^\d.]/g, ''))}
                  placeholder="1000"
                />
              </label>
            ) : null}
          </div>

          {error && tried ? <p className={styles.error}>{error}</p> : null}

          {!error ? (
            <div className={styles.preview}>
              <strong>{describeLateFee(rules, building.billing_date)}.</strong>
              {example ? <span>Example: {example}</span> : null}
              <span>Starts with bills that become overdue after you save. Older unpaid bills are not charged.</span>
            </div>
          ) : null}
        </div>
      ) : (
        <p className={styles.off}>Off. Turn it on to stop chasing late payers manually.</p>
      )}

      <button
        type="button"
        className={styles.save}
        disabled={save.isPending || !dirty}
        onClick={() => {
          setTried(true);
          if (!error) save.mutate();
        }}
      >
        {save.isPending ? 'Saving…' : dirty ? 'Save late fee rule' : 'Saved'}
      </button>
    </section>
  );
}
