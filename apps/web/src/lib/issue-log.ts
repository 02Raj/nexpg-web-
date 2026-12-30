'use client';

import { reloadOnceForChunkError } from '@/lib/chunk-reload';
import { rpcMessage } from '@/lib/format';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { getSupabase } from '@/lib/supabase/client';
import {
  browserFamily,
  isNewOwnerAccount,
  isNoisyIssue,
  issueFingerprint,
  issueFlowFromPath,
  sanitizeIssueEmail,
  sanitizeIssuePath,
  sanitizeIssueText,
  shouldRecordFlowTrail,
  type IssueFlow,
  type IssueKind,
} from '@nexpg/shared/issues';

const SESSION_KEY = 'runmypg-issue-session';

type IssueContext = {
  path: string;
  flow: IssueFlow;
  isNewOwner: boolean;
  ownerEmail: string | null;
  admin: boolean;
};

let context: IssueContext = {
  path: '/',
  flow: 'marketing',
  isNewOwner: false,
  ownerEmail: null,
  admin: false,
};

let emailHint: string | null = null;
let lastSent = { key: '', at: 0 };
let listenersInstalled = false;

function sessionId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    let value = sessionStorage.getItem(SESSION_KEY);
    if (!value) {
      value = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, value);
    }
    return value;
  } catch {
    return null;
  }
}

/**
 * Browser translation (Edge, Chrome) rewrites the text before React starts, which React reports as a
 * hydration error and then repairs itself. Skip it only when the page shows signs of translation, so
 * real mismatches in our own code are still logged.
 */
export function isTranslationHydrationIssue(message: string): boolean {
  if (!/Minified React error #(418|423|425)\b|hydration failed|server rendered (text|html) didn't match/i.test(message)) return false;
  const root = document.documentElement;
  return (
    /\btranslated-(ltr|rtl)\b/.test(root.className) ||
    !root.lang.toLowerCase().startsWith('en') ||
    document.querySelector('[_msttexthash], [_msthash]') !== null
  );
}

/**
 * Hydration errors we cannot reproduce come from the visitor's browser: in-app browsers, extensions that
 * edit the page, translation. Record which, so the log says why instead of only "#418".
 */
export function hydrationEnvironment(): string {
  const ua = navigator.userAgent;
  const root = document.documentElement;
  const inApp = /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'facebook' : /\bwv\b|WebView/i.test(ua) ? 'webview' : null;
  const foreign = Array.from(document.body?.children ?? []).filter(
    (el) => !['SCRIPT', 'NOSCRIPT', 'STYLE', 'LINK', 'NEXT-ROUTE-ANNOUNCER'].includes(el.tagName) && !el.hasAttribute('data-nextjs-toast'),
  ).length;
  return [
    `in-app=${inApp ?? 'no'}`,
    `lang=${root.lang || '-'}`,
    `html-class=${root.className.slice(0, 40) || '-'}`,
    `body-children=${foreign}`,
    `mobile=${/Mobi|Android/i.test(ua) ? 'yes' : 'no'}`,
  ].join(' ');
}

function currentEmail(): string | null {
  return sanitizeIssueEmail(emailHint) ?? sanitizeIssueEmail(context.ownerEmail);
}

export function setIssueEmail(email: string | null | undefined) {
  emailHint = sanitizeIssueEmail(email);
}

export function setIssueContext(next: {
  path?: string | null;
  createdAt?: string | null;
  email?: string | null;
  adminEmail?: string | null;
  flow?: IssueFlow;
}) {
  const path = sanitizeIssuePath(next.path ?? context.path);
  context = {
    path,
    flow: next.flow ?? issueFlowFromPath(path),
    isNewOwner: next.createdAt === undefined ? context.isNewOwner : isNewOwnerAccount(next.createdAt),
    ownerEmail: next.email === undefined ? context.ownerEmail : next.email,
    admin: isPlatformAdminEmail(next.adminEmail ?? context.ownerEmail),
  };
}

async function send(kind: IssueKind, action: string | null, message: string, detail?: string | null) {
  if (typeof window === 'undefined') return;
  if (context.admin || context.path.startsWith('/platform') || context.path.startsWith('/api')) return;
  const cleanMessage = sanitizeIssueText(message);
  if (!cleanMessage || (kind === 'error' && isNoisyIssue(cleanMessage))) return;

  const path = context.path;
  const flow = context.flow;
  const fingerprint = issueFingerprint(flow, path, kind === 'flow' ? `${action ?? 'step'}:${cleanMessage}` : cleanMessage);
  const dedupeKey = `${kind}|${fingerprint}`;
  const now = Date.now();
  if (lastSent.key === dedupeKey && now - lastSent.at < 2500) return;
  lastSent = { key: dedupeKey, at: now };

  const sid = sessionId();
  if (!sid) return;

  try {
    await getSupabase().rpc('rpc_record_platform_issue', {
      p_session_id: sid,
      p_kind: kind,
      p_platform: 'web',
      p_path: path,
      p_flow: flow,
      p_action: action ?? '',
      p_message: cleanMessage,
      p_detail: sanitizeIssueText(detail, 400),
      p_email: currentEmail() ?? '',
      p_browser: browserFamily(navigator.userAgent) ?? '',
      p_fingerprint: fingerprint,
    });
  } catch {
    // Issue logging must never interrupt the owner.
  }
}

export function recordFlow(action: string, message?: string) {
  if (!shouldRecordFlowTrail(context.flow, context.isNewOwner)) return;
  void send('flow', action, message || action);
}

export function reportUserFacingError(message: string, detail?: string | null) {
  void send('error', 'user_visible', message, detail);
}

export function reportIssueFromUnknown(error: unknown, fallback = 'Something went wrong') {
  const message = rpcMessage(error, fallback);
  const detail = error instanceof Error ? error.message : typeof error === 'string' ? error : null;
  reportUserFacingError(message, detail);
}

export function installIssueListeners() {
  if (typeof window === 'undefined' || listenersInstalled) return;
  listenersInstalled = true;

  window.addEventListener('error', (event) => {
    const message = event.message || event.error?.message || 'Unexpected page error';
    if (isTranslationHydrationIssue(message)) return;
    if (reloadOnceForChunkError(event.error ?? message)) return;
    const hydration = /Minified React error #(418|423|425)\b|hydration/i.test(message);
    reportUserFacingError(
      message,
      hydration ? hydrationEnvironment() : event.error instanceof Error ? event.error.stack?.split('\n')[0] : null,
    );
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (reloadOnceForChunkError(event.reason)) return;
    reportIssueFromUnknown(event.reason, 'Unexpected page error');
  });
}
