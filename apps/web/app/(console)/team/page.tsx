'use client';

import { fetchStaff, inviteCaretaker, removeCaretaker } from '@/api/nexpg';
import { NoBuilding } from '@/components/NoBuilding';
import { prettyDateTime, rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import { useToastOnError } from '@/hooks/useToastOnError';
import { useAuth } from '@/providers/AuthProvider';
import { useBuilding } from '@/providers/BuildingProvider';
import type { BuildingStaff } from '@/types/database';
import { caretakerInviteMessage, caretakerInviteWhatsAppUrl, isValidEmail } from '@nexpg/shared/operations';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Copy, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';
import styles from './team.module.css';

const CAN = [
  'Check tenants in and out',
  'See empty and occupied beds',
  'Raise and update maintenance requests',
  'Book guest stays',
];
const CANNOT = ['See rent, payments or expenses', 'Change rooms, rent day or late fees', 'Add or remove other caretakers'];

export default function TeamPage() {
  const { building } = useBuilding();
  const { user } = useAuth();
  const buildingId = building?.id ?? '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [tried, setTried] = useState(false);
  const [justAdded, setJustAdded] = useState<BuildingStaff | null>(null);
  const [copied, setCopied] = useState(false);

  const staff = useQuery({
    queryKey: keys.staff(buildingId),
    queryFn: () => fetchStaff(buildingId),
    enabled: Boolean(buildingId),
  });
  useToastOnError(staff.error, 'Could not load caretakers');

  const errors = {
    name: name.trim().length < 2 ? 'Enter their name.' : null,
    email: !isValidEmail(email)
      ? 'Enter the email they will sign in with.'
      : email.trim().toLowerCase() === user?.email?.toLowerCase()
        ? 'That is your own email.'
        : null,
    phone: phone && !/^[6-9]\d{9}$/.test(phone) ? 'Enter a 10-digit mobile starting with 6–9 or leave it empty.' : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const add = useMutation({
    mutationFn: () => inviteCaretaker({ buildingId, email, fullName: name, phone }),
    onSuccess: async (row) => {
      toast.success(`${row.full_name || row.email} can now sign in as caretaker.`);
      setJustAdded(row);
      setName('');
      setEmail('');
      setPhone('');
      setTried(false);
      await queryClient.invalidateQueries({ queryKey: keys.staff(buildingId) });
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not add caretaker')),
  });

  const remove = useMutation({
    mutationFn: (id: string) => removeCaretaker(id),
    onSuccess: async () => {
      toast.success('Access removed. They are signed out of this PG right away.');
      setJustAdded(null);
      await queryClient.invalidateQueries({ queryKey: keys.staff(buildingId) });
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not remove caretaker')),
  });

  if (!building) return <NoBuilding />;

  const inviteFor = (s: BuildingStaff) =>
    caretakerInviteMessage({ buildingName: building.name, email: s.email, caretakerName: s.full_name });

  const copyInvite = async (s: BuildingStaff) => {
    try {
      await navigator.clipboard.writeText(inviteFor(s));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy. Use the WhatsApp button instead.');
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!hasErrors) add.mutate();
  };

  const rows = staff.data ?? [];

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <form className={styles.panel} onSubmit={onSubmit} noValidate>
          <h3>Add a caretaker</h3>
          <p className={styles.sub}>
            They sign in with their own email on web or the Android app and only see {building.name}.
          </p>

          <label className={styles.field}>
            <span>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ravi Kumar" autoComplete="off" />
            {tried && errors.name ? <em className={styles.error}>{errors.name}</em> : null}
          </label>
          <label className={styles.field}>
            <span>Email they will sign in with</span>
            <input
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ravi@gmail.com"
              autoComplete="off"
            />
            {tried && errors.email ? <em className={styles.error}>{errors.email}</em> : null}
          </label>
          <label className={styles.field}>
            <span>
              WhatsApp number <small>(optional, to send login steps)</small>
            </span>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit number"
            />
            {tried && errors.phone ? <em className={styles.error}>{errors.phone}</em> : null}
          </label>

          <button type="submit" className={styles.primary} disabled={add.isPending}>
            {add.isPending ? 'Adding…' : 'Give caretaker access'}
          </button>

          <div className={styles.rules}>
            <div>
              <p className={styles.rulesTitle}>Caretaker can</p>
              <ul>
                {CAN.map((c) => (
                  <li key={c}>
                    <Check size={14} className={styles.yes} /> {c}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className={styles.rulesTitle}>Only you can</p>
              <ul>
                {CANNOT.map((c) => (
                  <li key={c}>
                    <X size={14} className={styles.no} /> {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </form>

        <section className={styles.panel}>
          <h3>Caretakers for {building.name}</h3>

          {justAdded ? (
            <div className={styles.nextStep}>
              <strong>Last step: send them the login details</strong>
              <p>
                Ask {justAdded.full_name || 'them'} to sign in with <b>{justAdded.email}</b> (Google or email). Nothing else to set up.
              </p>
              <div className={styles.actionRow}>
                <a
                  className={styles.whatsapp}
                  href={caretakerInviteWhatsAppUrl(inviteFor(justAdded), justAdded.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={15} /> Send on WhatsApp
                </a>
                <button type="button" className={styles.secondary} onClick={() => copyInvite(justAdded)}>
                  <Copy size={14} /> {copied ? 'Copied' : 'Copy message'}
                </button>
              </div>
            </div>
          ) : null}

          {staff.isLoading ? (
            <p className={styles.empty}>Loading…</p>
          ) : rows.length === 0 ? (
            <p className={styles.empty}>
              No caretakers yet. Add the person who manages day-to-day work so they can check tenants in and out without your login.
            </p>
          ) : (
            <ul className={styles.list}>
              {rows.map((s) => (
                <li key={s.id} className={styles.item}>
                  <span className={styles.avatar} aria-hidden="true">
                    {(s.full_name || s.email).slice(0, 1).toUpperCase()}
                  </span>
                  <div className={styles.who}>
                    <strong>{s.full_name || s.email}</strong>
                    <span>
                      {s.email}
                      {s.phone ? ` · ${s.phone}` : ''}
                    </span>
                    <small>Added {prettyDateTime(s.created_at)}</small>
                  </div>
                  <div className={styles.itemActions}>
                    <a
                      className={styles.iconBtn}
                      href={caretakerInviteWhatsAppUrl(inviteFor(s), s.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Send login steps to ${s.full_name || s.email} on WhatsApp`}
                    >
                      <MessageCircle size={15} />
                    </a>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      disabled={remove.isPending}
                      onClick={() => {
                        if (window.confirm(`Remove ${s.full_name || s.email}? They lose access to ${building.name} immediately.`))
                          remove.mutate(s.id);
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
