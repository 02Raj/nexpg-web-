'use client';

import { Field } from '@/components/Field';
import { rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { sanitizeAuthNext } from '@/lib/auth-redirect';
import { captureAttribution } from '@/lib/attribution';
import { recordFlow, setIssueEmail } from '@/lib/issue-log';
import styles from '../auth.module.css';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}

/** Webmail shortcut for the "check your email" screen — saves owners hunting for the inbox. */
function inboxLinkFor(email: string): { label: string; href: string } | null {
  const domain = email.trim().toLowerCase().split('@')[1] ?? '';
  if (domain === 'gmail.com' || domain === 'googlemail.com') return { label: 'Gmail', href: 'https://mail.google.com/mail/u/0/#inbox' };
  if (/^(outlook|hotmail|live|msn)\./.test(domain)) return { label: 'Outlook', href: 'https://outlook.live.com/mail/0/' };
  if (/^(yahoo|ymail)\./.test(domain)) return { label: 'Yahoo Mail', href: 'https://mail.yahoo.com/' };
  if (domain === 'icloud.com' || domain === 'me.com') return { label: 'iCloud Mail', href: 'https://www.icloud.com/mail' };
  if (domain === 'rediffmail.com') return { label: 'Rediffmail', href: 'https://mail.rediff.com/' };
  return null;
}

export default function SignupPage() {
  const { signUp, signInWithGoogle, resendConfirmation } = useAuth();
  const router = useRouter();
  // Read ?next= after mount instead of useSearchParams() so the page prerenders
  // (useSearchParams without Suspense forces a client-only bailout and drops the H1 from HTML).
  const [nextParam, setNextParam] = useState<string | null>(null);
  useEffect(() => {
    setNextParam(new URLSearchParams(window.location.search).get('next'));
    captureAttribution();
  }, []);
  const returnTo = sanitizeAuthNext(nextParam);
  const loginHref = `/login?next=${encodeURIComponent(returnTo)}`;
  const [pgName, setPgName] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<'confirm' | 'exists' | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [resending, setResending] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (key: string) => setTouched((prev) => ({ ...prev, [key]: true }));

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  const onGoogleSignUp = async () => {
    setBusy(true);
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('auth_next', returnTo);
      }
      const redirectUrl = `${window.location.origin}/auth/callback`;
      recordFlow('google', 'Started Google sign up');
      await signInWithGoogle(redirectUrl);
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not start Google sign in'));
      setBusy(false);
    }
  };

  const phoneDigits = phone.replace(/\D/g, '').slice(-10);
  const errors = {
    pgName: pgName.trim().length < 2 ? 'Enter your PG or hostel name.' : null,
    fullName: fullName.trim().length < 2 ? 'Enter your name.' : null,
    phone: phone && phoneDigits.length !== 10 ? 'Enter a 10-digit mobile number.' : null,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : 'Enter a valid email address.',
    password: password.length < 8 ? 'Use at least 8 characters.' : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);
  /** Field errors appear after blur or the first submit, so the form never starts out red. */
  const err = (key: keyof typeof errors) => (submitted || touched[key] ? errors[key] : null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (hasErrors) return;
    setBusy(true);
    setIssueEmail(email);
    recordFlow('submit', 'Submitted email sign up');
    try {
      const result = await signUp(email, password, fullName, phoneDigits || undefined, pgName);
      if (result === 'exists') {
        recordFlow('exists', 'Email already registered');
        setDone('exists');
        return;
      }
      if (result === 'signed_in') {
        recordFlow('signed_in', 'Signed in right after sign up');
        // Email confirmation is off: there is a session, so the welcome email can go now.
        void fetch('/api/auth/welcome', { method: 'POST', keepalive: true }).catch(() => {});
        router.replace(returnTo);
        return;
      }
      setResendIn(45);
      recordFlow('confirm', 'Waiting for email confirmation');
      setDone('confirm');
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not create account'));
    } finally {
      setBusy(false);
    }
  };

  const onResend = async () => {
    setResending(true);
    try {
      await resendConfirmation(email);
      toast.success('Sent again. It can take a minute to arrive.');
      setResendIn(60);
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not resend the email'));
    } finally {
      setResending(false);
    }
  };

  const inbox = inboxLinkFor(email);

  if (done === 'exists') {
    return (
      <div className={styles.layout}>
        <div className={styles.formPanel} style={{ gridColumn: '1 / -1' }}>
          <div className={styles.formCard} style={{ textAlign: 'center' }}>
            <div className={styles.statusIcon} aria-hidden="true">@</div>
            <p className={styles.kicker}>ALREADY REGISTERED</p>
            <h1 className={styles.formTitle}>You already have an account</h1>
            <p className="bodyMuted" style={{ marginBottom: 24, lineHeight: 1.6 }}>
              <strong>{email.trim()}</strong> is already registered with RunMyPG. Log in instead — or reset your
              password if you don&apos;t remember it. If you first signed up with Google, use Continue with Google.
            </p>
            <Link href={loginHref} className={styles.submitBtn} style={{ display: 'block', textDecoration: 'none', lineHeight: '50px' }}>
              Log in →
            </Link>
            <Link href="/forgot-password" className={styles.secondaryBtn}>
              Reset password
            </Link>
            <p className={styles.formFooter}>
              Not you?{' '}
              <button type="button" className={styles.textBtn} onClick={() => setDone(null)}>
                Use a different email
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (done === 'confirm') {
    return (
      <div className={styles.layout}>
        <div className={styles.formPanel} style={{ gridColumn: '1 / -1' }}>
          <div className={styles.formCard} style={{ textAlign: 'center' }}>
            <div className={styles.statusIcon} data-tone="ok" aria-hidden="true">✉</div>
            <p className={styles.kicker}>ONE LAST STEP</p>
            <h1 className={styles.formTitle}>Confirm your email</h1>
            <p className="bodyMuted" style={{ marginBottom: 20, lineHeight: 1.6 }}>
              We sent a link to <strong>{email.trim()}</strong>. Tap <strong>Confirm my email</strong> in it and
              you&apos;ll be signed in automatically — no need to log in again.
            </p>
            <ol className={styles.steps}>
              <li>
                <span className={`${styles.stepNum} ${styles.stepDone}`}>✓</span>
                <span>Account created</span>
              </li>
              <li>
                <span className={styles.stepNum}>2</span>
                <span>
                  Open the email on <strong>this device</strong> and tap the link (check Spam or Promotions)
                </span>
              </li>
              <li>
                <span className={styles.stepNum}>3</span>
                <span>Add {pgName.trim() || 'your PG'}&apos;s city, then rooms and beds — about 2 minutes</span>
              </li>
            </ol>
            {inbox ? (
              <a href={inbox.href} target="_blank" rel="noopener noreferrer" className={styles.submitBtn} style={{ display: 'block', textDecoration: 'none', lineHeight: '50px' }}>
                Open {inbox.label} →
              </a>
            ) : null}
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={onResend}
              disabled={resending || resendIn > 0}
            >
              {resending ? 'Sending…' : resendIn > 0 ? `Resend email in ${resendIn}s` : 'Resend email'}
            </button>
            <p className={styles.formFooter}>
              Wrong email?{' '}
              <button type="button" className={styles.textBtn} onClick={() => setDone(null)}>
                Change it
              </button>
              {' · '}
              <Link href={loginHref}>Already confirmed? Log in</Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      {/* ── LEFT: Brand Panel ── */}
      <div className={styles.brandPanel}>
        <div>
          <Link href="/" className={styles.brandHeader}>
            <span className={styles.brandMark}>R</span>
            <span className={styles.brandName}>RunMyPG</span>
          </Link>
          <div className={styles.brandContent}>
            <p className={styles.kicker}>PG MANAGEMENT SOFTWARE</p>
            <h1 className={styles.headline}>Set up your PG<br />in a few minutes.</h1>
            <p className={styles.description}>
              Free PG management software for Indian owners. Add your property, beds and rooms — then track occupancy, rent and deposits.
            </p>
            <ul className={styles.benefitList}>
              <li className={styles.benefitItem}>
                <span className={styles.benefitCheck}>✓</span>
                Know occupancy at a glance
              </li>
              <li className={styles.benefitItem}>
                <span className={styles.benefitCheck}>✓</span>
                Keep rent and bills organised
              </li>
              <li className={styles.benefitItem}>
                <span className={styles.benefitCheck}>✓</span>
                Manage multiple properties
              </li>
            </ul>
            
            {/* Real-looking Product Preview */}
            <div className={styles.previewWrap}>
              <div className={styles.previewHeader}>
                <span className={styles.previewTitle}>RunMyPG</span>
                <span className={styles.previewSubtitle}>Bed Status</span>
              </div>
              <div className={styles.previewBody}>
                <div className={styles.previewSection}>
                  <p className={styles.previewSectionHeader}>Room 101</p>
                  <div className={styles.previewRow}>
                    <span className={styles.previewRoomLabel}>3 Beds</span>
                    <div className={styles.previewDots}>
                      <span className={`${styles.previewDot} ${styles.previewDotFill}`} />
                      <span className={`${styles.previewDot} ${styles.previewDotFill}`} />
                      <span className={`${styles.previewDot} ${styles.previewDotFill}`} />
                    </div>
                  </div>
                </div>
                <div className={styles.previewSection}>
                  <p className={styles.previewSectionHeader}>Room 102</p>
                  <div className={styles.previewRow}>
                    <span className={styles.previewRoomLabel}>3 Beds</span>
                    <div className={styles.previewDots}>
                      <span className={`${styles.previewDot} ${styles.previewDotFill}`} />
                      <span className={`${styles.previewDot} ${styles.previewDotFill}`} />
                      <span className={`${styles.previewDot} ${styles.previewDotEmpty}`} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* End Preview */}
            
          </div>
        </div>
      </div>

      {/* ── RIGHT: Form Panel ── */}
      <div className={styles.formPanel}>
        <div className={styles.formCard}>
          <p className={styles.kicker}>NEW OWNER</p>
          <h2 className={styles.formTitle}>Create free account</h2>

          <button
            type="button"
            className={styles.googleBtn}
            onClick={onGoogleSignUp}
            disabled={busy}
          >
            <GoogleIcon />
            Continue with Google
          </button>
          <p className={styles.oauthNote}>Fastest — we’ll ask for your PG name on the next screen.</p>

          <div className={styles.oauthDivider}>
            <span>or sign up with email</span>
          </div>

          <form className={styles.form} onSubmit={onSubmit} noValidate>
            <Field
              label="PG / hostel name"
              name="organization"
              autoComplete="organization"
              value={pgName}
              onChange={setPgName}
              placeholder="Sunrise PG for Girls"
              hint="The name tenants will see on bills. You can add more properties later."
              error={err('pgName')}
              onBlur={() => touch('pgName')}
            />
            <Field
              label="Your name"
              name="name"
              autoComplete="name"
              value={fullName}
              onChange={setFullName}
              placeholder="Rahul Sharma"
              hint="Your name as the PG owner."
              error={err('fullName')}
              onBlur={() => touch('fullName')}
            />
            <Field
              label="Mobile (WhatsApp)"
              name="tel"
              type="tel"
              autoComplete="tel-national"
              inputMode="numeric"
              value={phone}
              onChange={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit number"
              hint="Optional. Add it and we can help you set up your PG on WhatsApp. No spam."
              optional
              error={err('phone')}
              onBlur={() => touch('phone')}
            />
            <Field
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={setEmail}
              placeholder="owner@example.com"
              hint="We’ll send a confirmation link to this email."
              error={err('email')}
              onBlur={() => touch('email')}
            />
            <Field
              label="Password"
              name="new-password"
              type="password"
              autoComplete="new-password"
              revealable
              value={password}
              onChange={setPassword}
              placeholder="At least 8 characters"
              hint={password.length > 0 && password.length < 8 ? `${8 - password.length} more character${8 - password.length === 1 ? '' : 's'} needed.` : 'Use at least 8 characters. You can click Show to check it.'}
              error={err('password')}
              onBlur={() => touch('password')}
            />

            <button type="submit" className={styles.submitBtn} disabled={busy}>
              {busy ? 'Creating account…' : 'Create free account →'}
            </button>
            <p className={styles.finePrint}>
              Free · No credit card. By signing up you agree to the <Link href="/terms">Terms</Link> and{' '}
              <Link href="/privacy">Privacy Policy</Link>.
            </p>

            <p className={styles.formFooter}>
              Already have an account?{' '}
              <Link href={loginHref}>
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
