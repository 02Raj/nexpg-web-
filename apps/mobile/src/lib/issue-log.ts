import { rpcMessage } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import {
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
  type IssuePlatform,
} from '@nexpg/shared/issues';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const SESSION_KEY = 'runmypg-issue-session';

type IssueContext = {
  path: string;
  flow: IssueFlow;
  isNewOwner: boolean;
  ownerEmail: string | null;
};

let context: IssueContext = {
  path: '/',
  flow: 'other',
  isNewOwner: false,
  ownerEmail: null,
};

let emailHint: string | null = null;
let lastSent = { key: '', at: 0 };
let sessionCache: string | null = null;
let listenersInstalled = false;

function platformName(): IssuePlatform {
  return Platform.OS === 'ios' ? 'ios' : 'android';
}

function newSessionId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = (Math.random() * 16) | 0;
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

async function sessionId(): Promise<string | null> {
  if (sessionCache) return sessionCache;
  try {
    let value = await AsyncStorage.getItem(SESSION_KEY);
    if (!value || !/^[0-9a-f-]{36}$/i.test(value)) {
      value = newSessionId();
      await AsyncStorage.setItem(SESSION_KEY, value);
    }
    sessionCache = value;
    return value;
  } catch {
    return null;
  }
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
  flow?: IssueFlow;
}) {
  const path = sanitizeIssuePath(next.path ?? context.path);
  context = {
    path,
    flow: next.flow ?? issueFlowFromPath(path),
    isNewOwner: next.createdAt === undefined ? context.isNewOwner : isNewOwnerAccount(next.createdAt),
    ownerEmail: next.email === undefined ? context.ownerEmail : next.email,
  };
}

async function send(kind: IssueKind, action: string | null, message: string, detail?: string | null) {
  if (Platform.OS === 'web') return;
  const cleanMessage = sanitizeIssueText(message);
  if (!cleanMessage || (kind === 'error' && isNoisyIssue(cleanMessage))) return;

  const path = context.path;
  const flow = context.flow;
  const fingerprint = issueFingerprint(flow, path, kind === 'flow' ? `${action ?? 'step'}:${cleanMessage}` : cleanMessage);
  const dedupeKey = `${kind}|${fingerprint}`;
  const now = Date.now();
  if (lastSent.key === dedupeKey && now - lastSent.at < 2500) return;
  lastSent = { key: dedupeKey, at: now };

  const sid = await sessionId();
  if (!sid) return;

  try {
    await supabase.rpc('rpc_record_platform_issue', {
      p_session_id: sid,
      p_kind: kind,
      p_platform: platformName(),
      p_path: path,
      p_flow: flow,
      p_action: action ?? '',
      p_message: cleanMessage,
      p_detail: sanitizeIssueText(detail, 400),
      p_email: currentEmail() ?? '',
      p_browser: Platform.OS,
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
  reportUserFacingError(rpcMessage(error, fallback), error instanceof Error ? error.message : null);
}

export function installIssueListeners() {
  if (listenersInstalled || Platform.OS === 'web') return;
  listenersInstalled = true;
  const errorUtils = (globalThis as { ErrorUtils?: { getGlobalHandler?: () => (error: Error, isFatal?: boolean) => void; setGlobalHandler?: (handler: (error: Error, isFatal?: boolean) => void) => void } }).ErrorUtils;
  if (!errorUtils?.getGlobalHandler || !errorUtils.setGlobalHandler) return;
  const previous = errorUtils.getGlobalHandler();
  errorUtils.setGlobalHandler((error, isFatal) => {
    reportUserFacingError(error?.message || 'Unexpected app error', isFatal ? 'fatal' : null);
    previous(error, isFatal);
  });
}
