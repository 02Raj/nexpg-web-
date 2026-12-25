'use client';

import { Field } from '@/components/Field';
import { PageSkeleton } from '@/components/Loading';
import { sanitizeAuthNext } from '@/lib/auth-redirect';
import { claimOAuthRegistration } from '@/lib/meta-pixel';
import { rpcMessage } from '@/lib/format';
import { recordFlow, reportUserFacingError, setIssueEmail } from '@/lib/issue-log';
import { getSupabase } from '@/lib/supabase/client';
import { toast } from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import type { EmailOtpType } from '@supabase/supabase-js';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import styles from '../../auth.module.css';

/**
 * Landing page for every Supabase link: email confirmation, Google OAuth and magic links.
 *
 * What an owner can hit here, and what they see:
 * - Link works → signed in, sent to the dashboard (first-property setup opens there).
 * - Link opened on another device/browser (PKCE verifier missing) → Supabase has already
 *   confirmed the email, so we say so and ask them to log in once.
 * - Link expired or already used → clear message plus a "send a new link" form.
 */
type Status = 'working' | 'confirmed_other_device' | 'expired' | 'error';

function readUrlParams(): URLSearchParams {
  const merged = new URLSearchParams(window.location.search);
  const hash = window.location.hash.replace(/^#/, '');
  if (hash) new URLSearchParams(hash).forEach((v, k) => merged.set(k, v));
  return merged;
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resendConfirmation } = useAuth();
  const processed = useRef(false);
  const [status, setStatus] = useState<Status>('working');
  const [detail, setDetail] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const supabase = getSupabase();
    const params = readUrlParams();
    const savedNext = sessionStorage.getItem('auth_next');
    const target = sanitizeAuthNext(searchParams.get('next') || savedNext);
    sessionStorage.removeItem('auth_next');

    const linkError = params.get('error_description') || params.get('error');
    const errorCode = params.get('error_code') ?? '';

    const finish = async () => {
      if (linkError) {
        // otp_expired also covers "already used" — e.g. Gmail/Outlook link scanners opening it first.
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          router.replace(target);
          return;
        }
        setDetail(linkError.replace(/\+/g, ' '));
        const nextStatus = errorCode === 'otp_expired' || /expired|invalid/i.test(linkError) ? 'expired' : 'error';
        setStatus(nextStatus);
        reportUserFacingError(nextStatus === 'expired' ? 'Confirmation link expired' : linkError.replace(/\+/g, ' '));
        return;
      }

      const code = params.get('code');
      const tokenHash = params.get('token_hash');
      const type = params.get('type') as EmailOtpType | null;
      let exchangeFailed = false;

      try {
        if (tokenHash && type) {
          // Works on any device: no PKCE verifier needed.
          const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (error) throw error;
        } else if (code) {
          // The browser client may already have exchanged this code on load; a second attempt then
          // fails harmlessly, so the session check below is what decides.
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) exchangeFailed = true;
        }
      } catch (err) {
        const msg = rpcMessage(err, 'This link could not be used.');
        setDetail(msg);
        setStatus(/expired|invalid/i.test(msg) ? 'expired' : 'error');
        reportUserFacingError(msg);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (data.session) {
        void fetch('/api/auth/welcome', { method: 'POST', keepalive: true }).catch(() => {});
        // Meta CompleteRegistration for a brand-new Google account (server decides, once per account).
        claimOAuthRegistration();
        recordFlow('confirmed', 'Email or Google sign-in completed');
        router.replace(target);
        return;
      }

      // A `code` only reaches us after Supabase verified the email, so the account is confirmed —
      // this browser just lacks the sign-in secret (link opened in another browser or device).
      const fallback = exchangeFailed || code ? 'confirmed_other_device' : 'error';
      setStatus(fallback);
      if (fallback === 'confirmed_other_device') {
        recordFlow('other_device', 'Email confirmed on another device');
      } else {
        reportUserFacingError('Could not finish sign-in from this link');
      }
    };

    void finish();
  }, [router, searchParams]);

  const onResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setIssueEmail(email);
    try {
      await resendConfirmation(email);
      setResent(true);
      toast.success('New link sent. Check your inbox.');
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not send a new link'));
    } finally {
      setBusy(false);
    }
  };

  if (status === 'working') {
    return (
      <div style={{ padding: 48, maxWidth: 360, margin: '80px auto', textAlign: 'center' }}>
        <PageSkeleton variant="compact" />
        <p style={{ marginTop: 16, fontSize: 14, color: 'var(--ink-muted, #666)' }}>Signing you in…</p>
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      <div className={styles.formPanel} style={{ gridColumn: '1 / -1' }}>
        <div className={styles.formCard} style={{ textAlign: 'center' }}>
          {status === 'confirmed_other_device' ? (
            <>
              <div className={styles.statusIcon} data-tone="ok" aria-hidden="true">✓</div>
              <p className={styles.kicker}>EMAIL CONFIRMED</p>
              <h1 className={styles.formTitle}>You&apos;re verified</h1>
              <p className="bodyMuted" style={{ marginBottom: 24, lineHeight: 1.6 }}>
                Your email is confirmed. Because the link opened in a different browser or device from the one you
                signed up on, please log in once here to continue setting up your PG.
              </p>
              <Link href="/login?confirmed=1" className={styles.submitBtn} style={{ display: 'block', textDecoration: 'none' }}>
                Log in to continue →
              </Link>
            </>
          ) : (
            <>
              <div className={styles.statusIcon} data-tone="warn" aria-hidden="true">!</div>
              <p className={styles.kicker}>{status === 'expired' ? 'LINK EXPIRED' : 'SIGN-IN PROBLEM'}</p>
              <h1 className={styles.formTitle}>
                {status === 'expired' ? 'This link no longer works' : 'We couldn’t sign you in'}
              </h1>
              <p className="bodyMuted" style={{ marginBottom: 20, lineHeight: 1.6 }}>
                {status === 'expired'
                  ? 'Email links work once and expire after a while. If you already clicked it, just log in. Otherwise, get a fresh link below.'
                  : detail || 'Something went wrong with this link. Try logging in, or get a new confirmation link.'}
              </p>
              {resent ? (
                <p className={styles.notice} data-tone="ok">
                  New link sent to <strong>{email.trim()}</strong>. Open it on this device for the quickest sign-in.
                </p>
              ) : (
                <form className={styles.form} onSubmit={onResend} style={{ textAlign: 'left' }}>
                  <Field
                    label="Your email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    value={email}
                    onChange={setEmail}
                    placeholder="owner@example.com"
                  />
                  <button type="submit" className={styles.submitBtn} disabled={busy || !email.includes('@')}>
                    {busy ? 'Sending…' : 'Send a new confirmation link'}
                  </button>
                </form>
              )}
              <p className={styles.formFooter}>
                Already confirmed? <Link href="/login">Log in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
