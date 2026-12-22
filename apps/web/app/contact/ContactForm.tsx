'use client';

import { submitContactInquiry, type ContactTopic } from '@/api/contact';
import { Button } from '@/components/Button';
import { rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { Building2, Check, HelpCircle, UserRound, Wrench } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import c from './contact.module.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MESSAGE_MAX = 1800;

const WHO = [
  { id: 'owner', label: 'I run a PG or hostel', hint: 'Exploring RunMyPG', icon: Building2, topic: 'sales' },
  { id: 'customer', label: 'I’m a RunMyPG customer', hint: 'Help with my account', icon: Wrench, topic: 'support' },
  { id: 'tenant', label: 'I’m a tenant or guest', hint: 'Rent, bills, my PG', icon: UserRound, topic: 'other' },
  { id: 'other', label: 'Something else', hint: 'Partnerships, press', icon: HelpCircle, topic: 'other' },
] as const;

type Who = (typeof WHO)[number]['id'];

const ABOUT: Record<Who, { label: string; topic: ContactTopic }[]> = {
  owner: [
    { label: 'Book a demo', topic: 'sales' },
    { label: 'Pricing and plans', topic: 'sales' },
    { label: 'Moving from Excel or another app', topic: 'sales' },
    { label: 'How a feature works', topic: 'product' },
    { label: 'Something else', topic: 'other' },
  ],
  customer: [
    { label: 'Setting up my PG', topic: 'support' },
    { label: 'Rent bills or payments', topic: 'support' },
    { label: 'Android app', topic: 'support' },
    { label: 'Report a problem', topic: 'support' },
    { label: 'Something else', topic: 'other' },
  ],
  tenant: [
    { label: 'My PG uses RunMyPG', topic: 'other' },
    { label: 'Something else', topic: 'other' },
  ],
  other: [
    { label: 'Partnership', topic: 'other' },
    { label: 'Press or media', topic: 'other' },
    { label: 'Something else', topic: 'other' },
  ],
};

const BEDS = ['Under 25', '25 – 100', '100 – 300', '300+'] as const;

export function ContactForm() {
  const [who, setWho] = useState<Who>('owner');
  const [about, setAbout] = useState<string>('');
  const [beds, setBeds] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const whoItem = WHO.find((w) => w.id === who)!;
  const aboutItem = ABOUT[who].find((a) => a.label === about);
  const showBeds = who === 'owner' || who === 'customer';

  function pickWho(id: Who) {
    setWho(id);
    setAbout('');
    if (id !== 'owner' && id !== 'customer') setBeds('');
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!aboutItem) {
      toast.error('Choose what your message is about.');
      return;
    }
    if (fullName.trim().length < 2) {
      toast.error('Enter your name.');
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      toast.error('Enter your 10-digit mobile number.');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      toast.error('Enter a valid email so we can reply.');
      return;
    }
    if (message.trim().length < 10) {
      toast.error('Write a short message (at least 10 characters).');
      return;
    }

    const context = [`I am: ${whoItem.label}`, `About: ${aboutItem.label}`, beds ? `Beds: ${beds}` : null]
      .filter(Boolean)
      .join(' · ');

    setBusy(true);
    try {
      await submitContactInquiry({
        fullName,
        email,
        phone,
        topic: aboutItem.topic,
        message: `[${context}]\n\n${message.trim()}`,
        honeypot,
      });
      setSent(true);
      setFullName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setAbout('');
      setBeds('');
      toast.success('Message sent. We will get back to you soon.');
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not send. Please email us instead.'));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className={c.formCard}>
        <span className={c.sentIcon} aria-hidden="true">
          <Check size={22} />
        </span>
        <h2 className={c.formTitle}>Message received</h2>
        <p className={c.formLead}>
          Thank you. Our team will reply on the phone number or email you shared. Support is available 24/7.
        </p>
        <Button label="Send another message" variant="secondary" onClick={() => setSent(false)} />
      </div>
    );
  }

  return (
    <form className={c.formCard} onSubmit={onSubmit} noValidate>
      <div className={c.formHead}>
        <h2 id="contact-form-title" className={c.formTitle}>
          Send us a message
        </h2>
        <span className={c.req}>
          <b>*</b> Required
        </span>
      </div>

      <label className={c.hp} aria-hidden="true">
        Company website
        <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </label>

      <fieldset className={c.group}>
        <legend>I am…</legend>
        <div className={c.whoGrid}>
          {WHO.map((w) => {
            const Icon = w.icon;
            const on = who === w.id;
            return (
              <button
                key={w.id}
                type="button"
                className={`${c.who} ${on ? c.whoOn : ''}`}
                aria-pressed={on}
                onClick={() => pickWho(w.id)}
              >
                <span className={c.whoIcon}>
                  <Icon size={20} />
                </span>
                <span className={c.whoText}>
                  <strong>{w.label}</strong>
                  <span>{w.hint}</span>
                </span>
                {on ? <Check size={16} className={c.whoTick} aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      {who === 'tenant' ? (
        <p className={c.tenantNote}>
          RunMyPG is software your PG owner uses to keep beds, bills and receipts. For your rent, bill or room, please
          contact your PG owner or caretaker directly — they can see and change your record. For anything else, write
          to us below.
        </p>
      ) : null}

      <fieldset className={c.group}>
        <legend>
          What is it about? <b className={c.star}>*</b>
        </legend>
        <div className={c.chips}>
          {ABOUT[who].map((a) => (
            <button
              key={a.label}
              type="button"
              className={`${c.chip} ${about === a.label ? c.chipOn : ''}`}
              aria-pressed={about === a.label}
              onClick={() => setAbout(a.label)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </fieldset>

      {showBeds ? (
        <fieldset className={c.group}>
          <legend>
            Beds you manage <span className={c.opt}>(optional)</span>
          </legend>
          <div className={c.chips}>
            {BEDS.map((x) => (
              <button
                key={x}
                type="button"
                className={`${c.chip} ${beds === x ? c.chipOn : ''}`}
                aria-pressed={beds === x}
                onClick={() => setBeds(beds === x ? '' : x)}
              >
                {x}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <hr className={c.divider} />

      <div className={c.row}>
        <label className={c.field}>
          <span>
            Full name <b className={c.star}>*</b>
          </span>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={80}
            placeholder="Your full name"
            autoComplete="name"
            required
          />
        </label>
        <label className={c.field}>
          <span>
            Phone <b className={c.star}>*</b>
          </span>
          <div className={c.phone}>
            <span>+91</span>
            <input
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="98765 43210"
              autoComplete="tel-national"
              required
            />
          </div>
        </label>
      </div>
      <label className={c.field}>
        <span>
          Email <b className={c.star}>*</b>
        </span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={120}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
      </label>
      <label className={c.field}>
        <span>
          Message <b className={c.star}>*</b>
        </span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
          rows={5}
          placeholder="Tell us about your property — city, number of beds, and how you manage rent today."
          required
        />
        <span className={c.counter}>
          {message.length} / {MESSAGE_MAX}
        </span>
      </label>
      <Button type="submit" label={busy ? 'Sending…' : 'Send message →'} disabled={busy} />
      <p className={c.fine}>
        We use your details only to reply. <Link href="/privacy">Privacy Policy</Link>
      </p>
    </form>
  );
}
