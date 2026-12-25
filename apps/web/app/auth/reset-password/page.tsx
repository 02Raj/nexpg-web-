'use client';

import { Field } from '@/components/Field';
import { PageSkeleton } from '@/components/Loading';
import { rpcMessage } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuth } from '@/providers/AuthProvider';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import styles from '../../auth.module.css';

export default function ResetPasswordPage() {
  const { updatePassword, session, loading } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    const merged = new URLSearchParams(window.location.search);
    const hash = window.location.hash.replace(/^#/, '');
    if (hash) new URLSearchParams(hash).forEach((v, k) => merged.set(k, v));
    const desc = merged.get('error_description');
    if (desc) setLinkError(desc.replace(/\+/g, ' '));
    // Give the browser client a moment to exchange the ?code= from the email link.
    const t = window.setTimeout(() => setWaited(true), 2500);
    return () => window.clearTimeout(t);
  }, []);

  const tooShort = password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tooShort || mismatch) return;
    setBusy(true);
    try {
      await updatePassword(password);
      toast.success('Password updated. You are signed in.');
      router.replace('/dashboard');
    } catch (err) {
      toast.error(rpcMessage(err, 'Could not update password'));
    } finally {
      setBusy(false);
    }
  };

  const noSession = !loading && !session;

  if (!linkError && noSession && !waited) {
    return (
      <div style={{ padding: 48, maxWidth: 360, margin: '80px auto' }}>
        <PageSkeleton variant="compact" />
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      <div className={styles.formPanel} style={{ gridColumn: '1 / -1' }}>
        <div className={styles.formCard}>
          <p className={styles.kicker}>ACCOUNT</p>
          {linkError || noSession ? (
            <>
              <h1 className={styles.formTitle}>This reset link no longer works</h1>
              <p className="bodyMuted" style={{ marginBottom: 24, lineHeight: 1.6 }}>
                Reset links work once, expire after a while and must be opened in the same browser you requested
                them from. Request a fresh one and open it on this device.
              </p>
              <Link href="/forgot-password" className={styles.submitBtn} style={{ display: 'block', textDecoration: 'none', lineHeight: '50px', textAlign: 'center' }}>
                Send a new reset link →
              </Link>
            </>
          ) : (
            <>
              <h1 className={styles.formTitle}>Choose a new password</h1>
              <form className={styles.form} onSubmit={onSubmit}>
                <Field
                  label="New password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  revealable
                  value={password}
                  onChange={setPassword}
                  placeholder="At least 8 characters"
                  hint={password.length > 0 && tooShort ? `${8 - password.length} more character${8 - password.length === 1 ? '' : 's'} needed.` : 'Use at least 8 characters. You can click Show to check it.'}
                  error={password && tooShort ? 'Use at least 8 characters.' : null}
                />
                <Field
                  label="Confirm password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  revealable
                  value={confirm}
                  onChange={setConfirm}
                  placeholder="Type the same password again"
                  hint="Type the new password once more so it is not mistyped."
                  error={mismatch ? 'Passwords do not match.' : null}
                />
                <button type="submit" className={styles.submitBtn} disabled={busy || tooShort || mismatch || !confirm}>
                  {busy ? 'Saving…' : 'Save password & continue →'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
