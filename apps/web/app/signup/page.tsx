'use client';

import { Field } from '@/components/Field';
import { rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { sanitizeAuthNext } from '@/lib/auth-redirect';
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

export default function SignupPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const router = useRouter();
  // Read ?next= after mount instead of useSearchParams() so the page prerenders
  // (useSearchParams without Suspense forces a client-only bailout and drops the H1 from HTML).
  const [nextParam, setNextParam] = useState<string | null>(null);
  useEffect(() => {
    setNextParam(new URLSearchParams(window.location.search).get('next'));
  }, []);
  const returnTo = sanitizeAuthNext(nextParam);
  const loginHref = `/login?next=${encodeURIComponent(returnTo)}`;
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const onGoogleSignUp = async () => {
    setBusy(true);
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('auth_next', returnTo);
      }
      const redirectUrl = `${window.location.origin}/auth/callback`;
      await signInWithGoogle(redirectUrl);
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not start Google sign in'));
      setBusy(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      setBusy(false);
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '').slice(-10);
    if (phone.trim() && phoneDigits.length !== 10) {
      toast.error('Enter a valid 10-digit mobile number.');
      setBusy(false);
      return;
    }
    try {
      await signUp(email, password, fullName, phoneDigits || undefined);
      void fetch('/api/auth/welcome', { method: 'POST', keepalive: true }).catch(() => {});
      toast.success('Account created — check your email to confirm.');
      setDone(true);
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not create account'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className={styles.layout}>
        <div className={styles.formPanel} style={{ gridColumn: '1 / -1' }}>
          <div className={styles.formCard} style={{ textAlign: 'center' }}>
            <h1 className={styles.formTitle}>Check your email</h1>
            <p className="bodyMuted" style={{ marginBottom: 24 }}>
              Confirm your address, then sign in on web or mobile.
            </p>
            <button type="button" className={styles.submitBtn} onClick={() => router.push(loginHref)} style={{ width: '100%' }}>
              Go to sign in →
            </button>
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

          <div className={styles.oauthDivider}>
            <span>or sign up with email</span>
          </div>

          <form className={styles.form} onSubmit={onSubmit}>
            <Field label="Your name" value={fullName} onChange={setFullName} placeholder="Rahul Sharma" />
            <Field label="Email" value={email} onChange={setEmail} type="email" placeholder="owner@example.com" />
            <Field
              label="Mobile (WhatsApp)"
              value={phone}
              onChange={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit number"
            />
            <Field label="Password" value={password} onChange={setPassword} type="password" placeholder="••••••••" />
            
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={busy || fullName.length < 2 || !email || password.length < 8}
            >
              {busy ? 'Creating account…' : 'Create account →'}
            </button>
            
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
