'use client';

import {
  deleteExpense,
  deleteStaffMember,
  fetchSalaryPayments,
  fetchStaffMembers,
  paySalary,
  saveStaffMember,
  setStaffMemberActive,
} from '@/api/nexpg';
import { NoBuilding } from '@/components/NoBuilding';
import { useToastOnError } from '@/hooks/useToastOnError';
import { inr, monthLabel, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useBuilding } from '@/providers/BuildingProvider';
import type { Expense, StaffMember, StaffRole } from '@/types/database';
import { STAFF_ROLES, salaryState, staffRoleLabel } from '@nexpg/shared/frontdesk';
import { addMonths } from '@nexpg/shared/operations';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import styles from '../frontdesk.module.css';

export default function StaffPage() {
  const { building } = useBuilding();
  const buildingId = building?.id ?? '';
  const today = todayIST();
  const thisMonth = `${today.slice(0, 7)}-01`;
  const [month, setMonth] = useState(thisMonth);
  const [editing, setEditing] = useState<StaffMember | null>(null);

  const staff = useQuery({
    queryKey: keys.staffMembers(buildingId),
    queryFn: () => fetchStaffMembers(buildingId),
    enabled: Boolean(buildingId),
  });
  const paid = useQuery({
    queryKey: keys.salaries(buildingId, month),
    queryFn: () => fetchSalaryPayments(buildingId, month),
    enabled: Boolean(buildingId),
  });
  useToastOnError(staff.error, 'Could not load staff');

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.staffMembers(buildingId) }),
      queryClient.invalidateQueries({ queryKey: ['salaries', buildingId] }),
      queryClient.invalidateQueries({ queryKey: ['expenses', buildingId] }),
      queryClient.invalidateQueries({ queryKey: keys.profit(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
    ]);

  const pay = useMutation({
    mutationFn: (v: { staff: StaffMember; amount: number }) =>
      paySalary({ staffId: v.staff.id, month, amount: v.amount, paidOn: today }),
    onSuccess: async (_, v) => {
      toast.success(`${inr(v.amount)} paid to ${v.staff.full_name} · added to expenses.`);
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save salary')),
  });
  const undo = useMutation({
    mutationFn: (e: Expense) => deleteExpense(e.id),
    onSuccess: async () => {
      toast.success('Salary payment removed.');
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not undo')),
  });
  const toggle = useMutation({
    mutationFn: (v: { id: string; active: boolean }) => setStaffMemberActive(v.id, v.active),
    onSuccess: refresh,
    onError: (err) => toast.error(rpcMessage(err, 'Could not update staff')),
  });
  const remove = useMutation({
    mutationFn: deleteStaffMember,
    onSuccess: async () => {
      toast.success('Staff member deleted.');
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not delete')),
  });

  if (!building) return <NoBuilding />;

  const all = staff.data ?? [];
  const active = all.filter((s) => s.active);
  const inactive = all.filter((s) => !s.active);
  const paidMap = paid.data ?? new Map<string, Expense>();
  const paidIds = new Set<string>(paidMap.keys());
  const total = active.reduce((sum, s) => sum + Number(s.monthly_salary), 0);
  const paidTotal = [...paidMap.values()].reduce((sum, e) => sum + Number(e.amount), 0);
  const due = active.filter((s) => salaryState(s, month, paidIds, today) === 'due');

  return (
    <div className={styles.page}>
      <div className={styles.monthBar}>
        <button type="button" className={styles.monthBtn} onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month">
          <ChevronLeft size={18} />
        </button>
        <strong className={styles.monthName}>{monthLabel(month)}</strong>
        <button
          type="button"
          className={styles.monthBtn}
          onClick={() => setMonth(addMonths(month, 1))}
          disabled={month === thisMonth}
          aria-label="Next month"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <section className={styles.summary} aria-label={`Salaries for ${monthLabel(month)}`}>
        <div className={styles.card}>
          <span>Monthly salaries</span>
          <strong>{inr(total)}</strong>
          <small>{active.length} staff</small>
        </div>
        <div className={styles.card}>
          <span>Paid</span>
          <strong className={styles.green}>{inr(paidTotal)}</strong>
          <small>Saved as salary expenses</small>
        </div>
        <div className={styles.card}>
          <span>Due now</span>
          <strong className={due.length ? styles.red : ''}>{due.length}</strong>
          <small>{due.length ? due.map((s) => s.full_name.split(' ')[0]).join(', ') : 'All clear'}</small>
        </div>
      </section>

      <div className={styles.layout}>
        <StaffForm
          key={editing?.id ?? 'new'}
          buildingId={buildingId}
          staff={editing}
          onDone={async () => {
            setEditing(null);
            await refresh();
          }}
        />

        <section className={styles.panel}>
          <h3>{monthLabel(month)} salaries</h3>
          <p className={styles.sub}>Pay in one click. It goes into Expenses as “Salary”, so your monthly profit is always right.</p>
          {staff.isLoading ? (
            <p className={styles.empty}>Loading…</p>
          ) : active.length === 0 ? (
            <p className={styles.empty}>No staff yet. Add your cook, cleaner or guard with their monthly salary.</p>
          ) : (
            <ul className={styles.list}>
              {active.map((s) => (
                <SalaryRow
                  key={s.id}
                  staff={s}
                  payment={paidMap.get(s.id)}
                  state={salaryState(s, month, paidIds, today)}
                  busy={pay.isPending || undo.isPending}
                  onPay={(amount) => pay.mutate({ staff: s, amount })}
                  onUndo={(e) => {
                    if (window.confirm(`Remove ${inr(e.amount)} salary paid to ${s.full_name}?`)) undo.mutate(e);
                  }}
                  onEdit={() => setEditing(s)}
                  onLeft={() => {
                    if (window.confirm(`${s.full_name} left the job? Past salaries stay in expenses.`)) toggle.mutate({ id: s.id, active: false });
                  }}
                />
              ))}
            </ul>
          )}

          {inactive.length > 0 ? (
            <>
              <h3 style={{ marginTop: 8 }}>Left the job</h3>
              <ul className={styles.list}>
                {inactive.map((s) => (
                  <li key={s.id} className={styles.row} style={{ opacity: 0.75 }}>
                    <div>
                      <span className={styles.name}>{s.full_name}</span>
                      <span className={styles.meta}>{staffRoleLabel(s.role)}</span>
                    </div>
                    <div className={styles.rowRight}>
                      <button type="button" className={styles.action} onClick={() => toggle.mutate({ id: s.id, active: true })}>
                        Rehire
                      </button>
                      <button
                        type="button"
                        className={`${styles.action} ${styles.dangerText}`}
                        onClick={() => {
                          if (window.confirm(`Delete ${s.full_name}? Past salary expenses are kept.`)) remove.mutate(s.id);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function SalaryRow({
  staff,
  payment,
  state,
  busy,
  onPay,
  onUndo,
  onEdit,
  onLeft,
}: {
  staff: StaffMember;
  payment: Expense | undefined;
  state: ReturnType<typeof salaryState>;
  busy: boolean;
  onPay: (amount: number) => void;
  onUndo: (e: Expense) => void;
  onEdit: () => void;
  onLeft: () => void;
}) {
  const [amount, setAmount] = useState(String(Math.round(Number(staff.monthly_salary))));
  useEffect(() => setAmount(String(Math.round(Number(staff.monthly_salary)))), [staff.monthly_salary]);
  const n = Number(amount);

  return (
    <li className={styles.row}>
      <div>
        <span className={styles.name}>{staff.full_name}</span>
        <span className={styles.meta}>
          {staffRoleLabel(staff.role)} · {inr(staff.monthly_salary)} · pay day {staff.pay_day}
          {staff.phone ? ` · ${staff.phone}` : ''}
        </span>
        {payment ? (
          <span className={`${styles.meta} ${styles.green}`}>
            ✓ Paid {inr(payment.amount)} on {prettyDate(payment.spent_on)}
          </span>
        ) : state === 'due' ? (
          <span className={`${styles.meta} ${styles.red}`}>Salary due</span>
        ) : (
          <span className={styles.meta}>Due on the {staff.pay_day}</span>
        )}
      </div>
      <div className={styles.rowRight}>
        {payment ? (
          <button type="button" className={styles.action} disabled={busy} onClick={() => onUndo(payment)}>
            Undo
          </button>
        ) : (
          <span className={styles.inlinePay}>
            <input
              inputMode="numeric"
              aria-label={`Salary amount for ${staff.full_name}`}
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            />
            <button type="button" className={styles.success} disabled={busy || !(n > 0)} onClick={() => onPay(n)}>
              Pay
            </button>
          </span>
        )}
        <button type="button" className={styles.action} onClick={onEdit}>
          Edit
        </button>
        <button type="button" className={styles.action} onClick={onLeft}>
          Left
        </button>
      </div>
    </li>
  );
}

function StaffForm({ buildingId, staff, onDone }: { buildingId: string; staff: StaffMember | null; onDone: () => Promise<void> }) {
  const [name, setName] = useState(staff?.full_name ?? '');
  const [role, setRole] = useState<StaffRole>(staff?.role ?? 'cook');
  const [salary, setSalary] = useState(staff ? String(Math.round(Number(staff.monthly_salary))) : '');
  const [payDay, setPayDay] = useState(String(staff?.pay_day ?? 1));
  const [phone, setPhone] = useState(staff?.phone ?? '');
  const [tried, setTried] = useState(false);

  const day = Number(payDay);
  const errors = {
    name: name.trim() ? null : 'Enter a name.',
    salary: Number(salary) > 0 ? null : 'Enter the monthly salary.',
    payDay: day >= 1 && day <= 28 ? null : 'Pick a day from 1 to 28.',
    phone: phone === '' || /^[6-9]\d{9}$/.test(phone) ? null : 'Enter a 10-digit mobile number or leave it empty.',
  };

  const save = useMutation({
    mutationFn: () =>
      saveStaffMember(buildingId, { fullName: name, role, phone, monthlySalary: Number(salary), payDay: day }, staff?.id),
    onSuccess: async () => {
      toast.success(staff ? 'Staff details updated.' : `${name.trim()} added.`);
      setName('');
      setSalary('');
      setPhone('');
      setPayDay('1');
      setTried(false);
      await onDone();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not save staff member')),
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    save.mutate();
  };

  return (
    <form className={styles.panel} onSubmit={onSubmit} noValidate>
      <h3>{staff ? `Edit ${staff.full_name}` : 'Add staff member'}</h3>
      <p className={styles.sub}>For people you pay every month. Caretaker app logins are under Caretakers.</p>

      <label className={styles.field}>
        <span>Name</span>
        <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-invalid={tried && Boolean(errors.name)} placeholder="Ramesh" />
        {tried && errors.name ? <em className={styles.error}>{errors.name}</em> : null}
      </label>

      <span className={styles.label}>Work</span>
      <div className={styles.chips} role="radiogroup" aria-label="Role">
        {STAFF_ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            role="radio"
            aria-checked={role === r.value}
            className={role === r.value ? styles.chipOn : styles.chip}
            onClick={() => setRole(r.value)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className={styles.grid2}>
        <label className={styles.field}>
          <span>Monthly salary (₹)</span>
          <input
            inputMode="numeric"
            value={salary}
            onChange={(e) => setSalary(e.target.value.replace(/\D/g, ''))}
            aria-invalid={tried && Boolean(errors.salary)}
            placeholder="12000"
          />
          {tried && errors.salary ? <em className={styles.error}>{errors.salary}</em> : null}
        </label>
        <label className={styles.field}>
          <span>Pay day (1–28)</span>
          <input
            inputMode="numeric"
            value={payDay}
            onChange={(e) => setPayDay(e.target.value.replace(/\D/g, '').slice(0, 2))}
            aria-invalid={tried && Boolean(errors.payDay)}
          />
          {tried && errors.payDay ? <em className={styles.error}>{errors.payDay}</em> : null}
        </label>
      </div>

      <label className={styles.field}>
        <span>
          Phone <small>(optional)</small>
        </span>
        <input
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(-10))}
          aria-invalid={tried && Boolean(errors.phone)}
        />
        {tried && errors.phone ? <em className={styles.error}>{errors.phone}</em> : null}
      </label>

      <button type="submit" className={styles.primary} disabled={save.isPending}>
        {save.isPending ? 'Saving…' : staff ? 'Save changes' : 'Add staff member'}
      </button>
      {staff ? (
        <button type="button" className={styles.ghost} onClick={() => void onDone()}>
          Cancel editing
        </button>
      ) : null}
    </form>
  );
}
