'use client';

import { env } from '@/lib/env';
import { getAttribution } from '@/lib/attribution';
import { registrationEventId, trackCompleteRegistration } from '@/lib/meta-pixel';
import { getSupabase } from '@/lib/supabase/client';
import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: (redirectTo?: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string, phone?: string, pgName?: string) => Promise<SignUpResult>;
  resendConfirmation: (email: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

/**
 * - `confirm`: account created, the owner must click the link in their inbox.
 * - `signed_in`: email confirmation is off in Supabase, a session already exists.
 * - `exists`: the email is already registered. Supabase hides this (no error, no email sent),
 *   so without this check the owner would wait for an email that never arrives.
 */
export type SignUpResult = 'confirm' | 'signed_in' | 'exists';

/** Email links must land on the same origin the owner signed up on (PKCE verifier lives in its cookies). */
function authCallbackUrl() {
  return typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : `${env.siteUrl}/auth/callback`;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!env.isConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabase();
    let mounted = true;
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!mounted) return;
      if (!userData.user) {
        setSession(null);
        setLoading(false);
        return;
      }
      const { data: sessionData } = await supabase.auth.getSession();
      if (!mounted) return;
      setSession(sessionData.session);
      setLoading(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signIn: async (email, password) => {
        const { error } = await getSupabase().auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      },
      signInWithGoogle: async (redirectTo) => {
        const target = redirectTo || authCallbackUrl();
        const { error } = await getSupabase().auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: target,
            queryParams: {
              access_type: 'offline',
              prompt: 'select_account',
            },
          },
        });
        if (error) throw error;
      },
      signUp: async (email, password, fullName, phone, pgName) => {
        const digits = (phone ?? '').replace(/\D/g, '').slice(-10);
        const attribution = getAttribution();
        const { data, error } = await getSupabase().auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              ...(digits.length === 10 ? { phone: digits } : {}),
              // Prefills the first-property dialog after email confirmation.
              ...(pgName?.trim() ? { pg_name: pgName.trim() } : {}),
              ...(attribution ? {
                signup_utm_source: attribution.utm_source,
                signup_utm_medium: attribution.utm_medium,
                signup_utm_campaign: attribution.utm_campaign,
                signup_fbclid: attribution.fbclid,
              } : {}),
            },
            emailRedirectTo: authCallbackUrl(),
          },
        });
        if (error) throw error;
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return 'exists';
        // Meta CompleteRegistration only for an account created just now (not a repeat signup of an
        // unconfirmed email). Fire-and-forget: never blocks or fails the signup.
        const created = data.user?.created_at ? Date.parse(data.user.created_at) : NaN;
        if (data.user && Date.now() - created < 10 * 60 * 1000) {
          const userId = data.user.id;
          void registrationEventId(userId).then((id) => id && trackCompleteRegistration(id, 'email'));
        }
        if (data.session) return 'signed_in';
        return 'confirm';
      },
      resendConfirmation: async (email) => {
        const { error } = await getSupabase().auth.resend({
          type: 'signup',
          email: email.trim(),
          options: { emailRedirectTo: authCallbackUrl() },
        });
        if (error) throw error;
      },
      requestPasswordReset: async (email) => {
        const { error } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
          redirectTo:
            typeof window !== 'undefined'
              ? `${window.location.origin}/auth/reset-password`
              : `${env.siteUrl}/auth/reset-password`,
        });
        if (error) throw error;
      },
      updatePassword: async (password) => {
        const { error } = await getSupabase().auth.updateUser({ password });
        if (error) throw error;
      },
      signOut: async () => {
        const { error } = await getSupabase().auth.signOut();
        if (error) throw error;
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
