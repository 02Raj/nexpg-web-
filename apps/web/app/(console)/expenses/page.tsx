'use client';

import { addExpense, deleteExpense, fetchExpenses, fetchProfit } from '@/api/nexpg';
import { NoBuilding } from '@/components/NoBuilding';
import { inr, inrExact, monthLabel, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useToastOnError } from '@/hooks/useToastOnError';
import { useBuilding } from '@/providers/BuildingProvider';
import type { ExpenseCategory } from '@/types/database';
import { EXPENSE_CATEGORIES, addMonths, expenseCategoryLabel, monthRange } from '@nexpg/shared/operations';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { useState } from 'react';
import styles from './expenses.module.css';

export default function ExpensesPage() {
  const { building } = useBuilding();
  const buildingId = building?.id ?? '';
  const today = todayIST();
  const thisMonth = `${today.slice(0, 7)}-01`;
  const [month, setMonth] = useState(thisMonth);
  const { start, end } = monthRange(month);
  const isCurrent = month === thisMonth;

  const [category, setCategory] = useState<ExpenseCategory>('electricity');
  const [amount, setAmount] = useState('');
  const [spentOn, setSpentOn] = useState(today);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);

  const list = useQuery({
    queryKey: keys.expenses(buildingId, month),
    queryFn: () => fetchExpenses(buildingId, start, end),
    enabled: Boolean(buildingId),
  });
  const profit = useQuery({
    queryKey: keys.profit(buildingId),
    queryFn: () => fetchProfit(buildingId, 6),
    enabled: Boolean(buildingId),
  });
  useToastOnError(list.error, 'Could not load expenses');

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['expenses', buildingId] }),
      queryClient.invalidateQueries({ queryKey: keys.profit(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
    ]);
  };

  const amountNum = Number(amount);
  const amountError = !Number.isFinite(amountNum) || amountNum <= 0 ? 'Enter the amount spent.' : null;
  const dateError = !spentOn ? 'Pick a date.' : spentOn > today ? 'Date cannot be in the future.' : null;

  const add = useMutation({
    mutationFn: () => addExpense({ buildingId, category, amount: amountNum, spentOn, note }),
    onSuccess: async (row) => {
      toast.success(`${expenseCategoryLabel(row.category)} · ${inr(row.amount)} saved.`);
      setAmount('');
      setNote('');
      setTried(false);
      // Jump to the month the expense belongs to, so it is visible right away.
      setMonth(`${row.spent_on.slice(0, 7)}-01`);
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save expense')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: async () => {
      toast.success('Expense deleted.');
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not delete expense')),
  });

  const changeMonth = (delta: number) => {
    const next = addMonths(month, delta);
    if (next > thisMonth) return;
    setMonth(next);
    setSpentOn(next === thisMonth ? today : monthRange(next).end);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (amountError || dateError) return;
    add.mutate();
  };

  if (!building) return <NoBuilding />;

  const rows = list.data ?? [];
  const months = profit.data ?? [];
  const current = months.find((m) => m.month === month.slice(0, 7));
  const spent = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const collected = current?.collected ?? 0;
  const net = collected - spent;
  const byCategory = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    total: rows.filter((r) => r.category === c.value).reduce((sum, r) => sum + Number(r.amount), 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
  const maxCat = byCategory[0]?.total ?? 0;

  return (
    <div className={styles.page}>
      <div className={styles.monthBar}>
        <button type="button" className={styles.monthBtn} onClick={() => changeMonth(-1)} aria-label="Previous month">
          <ChevronLeft size={18} />
        </button>
        <strong className={styles.monthName}>{monthLabel(month)}</strong>
        <button
          type="button"
          className={styles.monthBtn}
          onClick={() => changeMonth(1)}
          disabled={isCurrent}
          aria-label="Next month"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <section className={styles.summary} aria-label={`Profit for ${monthLabel(month)}`}>
        <div className={styles.card}>
          <span>Rent collected</span>
          <strong className={styles.green}>{inr(collected)}</strong>
          <small>{current?.pending ? `${inr(current.pending)} still pending` : 'Paid bills this month'}</small>
        </div>
        <div className={styles.card}>
          <span>Expenses</span>
          <strong className={styles.red}>{inr(spent)}</strong>
          <small>{rows.length} entr{rows.length === 1 ? 'y' : 'ies'}</small>
        </div>
        <div className={`${styles.card} ${styles.cardProfit}`}>
          <span>{net >= 0 ? 'Profit' : 'Loss'}</span>
          <strong className={net >= 0 ? styles.green : styles.red}>{inr(Math.abs(net))}</strong>
          <small>Collected − expenses</small>
        </div>
      </section>

      <div className={styles.layout}>
        <form className={styles.panel} onSubmit={onSubmit} noValidate>
          <h3>Add an expense</h3>
          <p className={styles.sub}>Takes 5 seconds. Pick a type, type the amount, save.</p>

          <div className={styles.chips} role="radiogroup" aria-label="Expense type">
            {EXPENSE_CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={category === c.value}
                title={c.hint}
                className={category === c.value ? styles.chipOn : styles.chip}
                onClick={() => setCategory(c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <label className={styles.field}>
            <span>Amount (₹)</span>
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="e.g. 4500"
              aria-invalid={tried && Boolean(amountError)}
              className={styles.amountInput}
            />
            {tried && amountError ? <em className={styles.error}>{amountError}</em> : <small>What you paid, in rupees.</small>}
          </label>

          <div className={styles.grid2}>
            <label className={styles.field}>
              <span>Date</span>
              <input type="date" value={spentOn} max={today} onChange={(e) => setSpentOn(e.target.value)} />
              {tried && dateError ? <em className={styles.error}>{dateError}</em> : null}
            </label>
            <label className={styles.field}>
              <span>
                Note <small>(optional)</small>
              </span>
              <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Nov bill, plumber…" />
            </label>
          </div>

          <button type="submit" className={styles.primary} disabled={add.isPending}>
            {add.isPending ? 'Saving…' : `Save ${expenseCategoryLabel(category).toLowerCase()} expense`}
          </button>
        </form>

        <section className={styles.panel}>
          <h3>{monthLabel(month)} expenses</h3>
          {byCategory.length > 0 ? (
            <div className={styles.bars}>
              {byCategory.map((c) => (
                <div key={c.value} className={styles.barRow}>
                  <span>{c.label}</span>
                  <div className={styles.barTrack}>
                    <div className={styles.barFill} style={{ width: `${Math.max(4, (c.total / maxCat) * 100)}%` }} />
                  </div>
                  <strong>{inr(c.total)}</strong>
                </div>
              ))}
            </div>
          ) : null}

          {list.isLoading ? (
            <p className={styles.empty}>Loading…</p>
          ) : rows.length === 0 ? (
            <p className={styles.empty}>No expenses recorded for {monthLabel(month)} yet.</p>
          ) : (
            <ul className={styles.list}>
              {rows.map((r) => (
                <li key={r.id} className={styles.item}>
                  <div>
                    <strong>{expenseCategoryLabel(r.category)}</strong>
                    <span>
                      {prettyDate(r.spent_on)}
                      {r.note ? ` · ${r.note}` : ''}
                    </span>
                  </div>
                  <b>{inrExact(r.amount)}</b>
                  <button
                    type="button"
                    className={styles.delete}
                    aria-label={`Delete ${expenseCategoryLabel(r.category)} ${inr(r.amount)}`}
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Delete ${expenseCategoryLabel(r.category)} expense of ${inr(r.amount)}?`)) remove.mutate(r.id);
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={styles.panel}>
        <h3>Last 6 months</h3>
        <p className={styles.sub}>Rent collected against each month’s bills, minus what you spent that month.</p>
        <div className="tableWrap">
          <table className="dataTable">
            <thead>
              <tr>
                <th>Month</th>
                <th>Collected</th>
                <th>Expenses</th>
                <th>Profit</th>
              </tr>
            </thead>
            <tbody>
              {[...months].reverse().map((m) => (
                <tr key={m.month}>
                  <td>{monthLabel(`${m.month}-01`)}</td>
                  <td>{inr(m.collected)}</td>
                  <td>{inr(m.expenses)}</td>
                  <td className={m.profit >= 0 ? styles.green : styles.red}>
                    {m.profit < 0 ? '−' : ''}
                    {inr(Math.abs(m.profit))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
