'use client';

import { getSupabase } from '@/lib/supabase/client';
import { toast } from '@/lib/toast';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

export type PlatformAlertCounts = { feedback: number; contact: number };

export const PLATFORM_ALERTS_KEY = ['platform-alerts'] as const;

async function countNew(table: 'user_feedback' | 'contact_inquiries'): Promise<number> {
  const { count, error } = await getSupabase().from(table).select('id', { count: 'exact', head: true }).eq('status', 'new');
  if (error) return 0;
  return count ?? 0;
}

export async function fetchPlatformAlerts(): Promise<PlatformAlertCounts> {
  const [feedback, contact] = await Promise.all([countNew('user_feedback'), countNew('contact_inquiries')]);
  return { feedback, contact };
}

/** What changed since the last check, as one line for a toast or desktop notification. */
export function newAlertsMessage(prev: PlatformAlertCounts, next: PlatformAlertCounts): string | null {
  const parts: string[] = [];
  const fb = next.feedback - prev.feedback;
  const ct = next.contact - prev.contact;
  if (fb > 0) parts.push(`${fb} new owner feedback`);
  if (ct > 0) parts.push(`${ct} new contact message${ct === 1 ? '' : 's'}`);
  return parts.length ? parts.join(' · ') : null;
}

/**
 * Unread feedback and contact messages for the admin sidebar. Checks every minute and when the tab
 * gets focus; a new arrival shows a toast, a desktop notification (if allowed) and a count in the tab title.
 */
export function usePlatformAlerts(enabled: boolean) {
  const q = useQuery({
    queryKey: PLATFORM_ALERTS_KEY,
    queryFn: fetchPlatformAlerts,
    enabled,
    refetchInterval: 60_000,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });
  const prev = useRef<PlatformAlertCounts | null>(null);

  useEffect(() => {
    if (!q.data) return;
    const before = prev.current;
    prev.current = q.data;
    if (!before) return;
    const message = newAlertsMessage(before, q.data);
    if (!message) return;
    toast.success(message);
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        const n = new Notification('RunMyPG admin', { body: message, tag: 'runmypg-admin-alert' });
        n.onclick = () => {
          window.focus();
          window.location.href = q.data!.feedback > before.feedback ? '/platform/feedback' : '/platform/contact';
        };
      } catch {
        /* some browsers only allow notifications from a service worker */
      }
    }
  }, [q.data]);

  const total = (q.data?.feedback ?? 0) + (q.data?.contact ?? 0);
  useEffect(() => {
    if (!enabled) return;
    const base = document.title.replace(/^\(\d+\)\s*/, '');
    document.title = total > 0 ? `(${total}) ${base}` : base;
  }, [total, enabled]);

  return q.data ?? { feedback: 0, contact: 0 };
}
