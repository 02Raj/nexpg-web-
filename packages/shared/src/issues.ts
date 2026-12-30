/** User-issue logs for the platform admin: which owner hit which error, and on which flow. */

export const ISSUE_FLOWS = [
  'signup',
  'login',
  'confirm_email',
  'reset_password',
  'first_property',
  'setup_rooms',
  'add_tenant',
  'bills',
  'payments',
  'tenants',
  'dashboard',
  'reports',
  'tools',
  'settings',
  'feedback',
  'marketing',
  'other',
] as const;

export type IssueFlow = (typeof ISSUE_FLOWS)[number];
export type IssueKind = 'error' | 'flow';
export type IssuePlatform = 'web' | 'android' | 'ios';
export type IssueSeverity = 'critical' | 'warning' | 'low';

export const ISSUE_SEVERITY_LABEL: Record<IssueSeverity, string> = {
  critical: 'Critical',
  warning: 'Warning',
  low: 'Low',
};

export const ISSUE_SEVERITY_ORDER: Record<IssueSeverity, number> = {
  critical: 0,
  warning: 1,
  low: 2,
};

export const ISSUE_FLOW_LABEL: Record<IssueFlow, string> = {
  signup: 'Sign up',
  login: 'Log in',
  confirm_email: 'Confirm email',
  reset_password: 'Reset password',
  first_property: 'First PG setup',
  setup_rooms: 'Add rooms',
  add_tenant: 'Add tenant',
  bills: 'Bills',
  payments: 'Payments',
  tenants: 'Tenants',
  dashboard: 'Dashboard',
  reports: 'Reports',
  tools: 'Tools',
  settings: 'Settings',
  feedback: 'Feedback',
  marketing: 'Public site',
  other: 'Other',
};

const AUTH_FLOWS = new Set<IssueFlow>(['signup', 'login', 'confirm_email', 'reset_password']);
const ONBOARDING_FLOWS = new Set<IssueFlow>(['first_property', 'setup_rooms', 'add_tenant']);

export function isIssueFlow(value: string): value is IssueFlow {
  return (ISSUE_FLOWS as readonly string[]).includes(value);
}

export function issueFlowLabel(flow: string): string {
  return isIssueFlow(flow) ? ISSUE_FLOW_LABEL[flow] : flow;
}

/** Auth and first-run setup always keep a short step trail, so a failed signup is readable later. */
export function shouldRecordFlowTrail(flow: IssueFlow, isNewOwner: boolean): boolean {
  return isNewOwner || AUTH_FLOWS.has(flow) || ONBOARDING_FLOWS.has(flow);
}

export function isNewOwnerAccount(createdAt: string | null | undefined, now = Date.now()): boolean {
  if (!createdAt) return false;
  const created = Date.parse(createdAt);
  return Number.isFinite(created) && now - created < 7 * 24 * 60 * 60 * 1000;
}

/** Strip query, hash, and tenant/building IDs so logs stay readable and do not keep secrets from email links. */
export function sanitizeIssuePath(path: string | null | undefined): string {
  const raw = (path ?? '/').split('?')[0]?.split('#')[0] ?? '/';
  const cleaned = raw
    .replace(/\/\([^)]+\)/g, '')
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:id')
    .replace(/\/\d+(?=\/|$)/g, '/:id');
  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
  return withSlash.slice(0, 160) || '/';
}

export function issueFlowFromPath(path: string | null | undefined): IssueFlow {
  const p = sanitizeIssuePath(path).toLowerCase();
  if (p === '/signup' || p.startsWith('/signup/')) return 'signup';
  if (p === '/login' || p.startsWith('/login/')) return 'login';
  if (p.startsWith('/auth/callback') || p.startsWith('/auth/confirm')) return 'confirm_email';
  if (p.startsWith('/auth/reset') || p.startsWith('/forgot')) return 'reset_password';
  if (p.startsWith('/setup/rooms') || p.startsWith('/onboarding/rooms')) return 'setup_rooms';
  if (p.startsWith('/setup') || p.startsWith('/onboarding')) return 'first_property';
  if (p.startsWith('/tenant/new') || p.startsWith('/tenant/many')) return 'add_tenant';
  if (p.startsWith('/tenant') || p.startsWith('/tenants')) return 'tenants';
  if (p.startsWith('/bills')) return 'bills';
  if (p.includes('payment') || p.startsWith('/pay')) return 'payments';
  if (p.startsWith('/dashboard')) return 'dashboard';
  if (p.startsWith('/reports')) return 'reports';
  if (p.startsWith('/tools') || p.startsWith('/free-tools')) return 'tools';
  if (p.startsWith('/settings') || p.startsWith('/account')) return 'settings';
  if (p.startsWith('/feedback')) return 'feedback';
  if (
    p === '/' ||
    p.startsWith('/pricing') ||
    p.startsWith('/blog') ||
    p.startsWith('/features') ||
    p.startsWith('/cities') ||
    p.startsWith('/pg-') ||
    p.startsWith('/hostel-') ||
    p.startsWith('/download') ||
    p.startsWith('/contact')
  ) {
    return 'marketing';
  }
  return 'other';
}

const NOISE = [
  /resizeobserver loop/i,
  /^script error\.?$/i,
  /cancelled/i,
  /aborterror/i,
  /next_redirect/i,
  /loading css chunk/i,
  /chrome-extension:/i,
  /moz-extension:/i,
];

const HYDRATION_ERROR = /Minified React error #(418|423|425)\b|hydration failed|server rendered (text|html) didn't match/i;
const CHUNK_LOAD_ERROR = /loading chunk|chunkloaderror|failed to fetch dynamically imported module/i;
const CRASH_OR_SERVER_ERROR =
  /permission denied|row-level security|\brls\b|internal server error|\b500\b|postgres|\brpc_|cannot read propert|is not a function|is not defined|maximum update depth|\btypeerror\b|\breferenceerror\b|out of memory/i;
const NETWORK_BLIP_ERROR = /failed to fetch|networkerror|load failed|timeout|timed out/i;

export type IssuePriority = {
  severity: IssueSeverity;
  reason: string;
};

/** Prioritize errors so signup/money blockers rise to the top and self-healing browser noise sinks. */
export function classifyIssuePriority(flow: string, message: string): IssuePriority {
  const text = (message ?? '').trim();
  const isCriticalFlow = AUTH_FLOWS.has(flow as IssueFlow) || ONBOARDING_FLOWS.has(flow as IssueFlow);
  const isPublicFlow = flow === 'marketing' || flow === 'tools';

  if (CHUNK_LOAD_ERROR.test(text)) {
    return { severity: 'critical', reason: 'Page failed to load after deploy' };
  }

  if (HYDRATION_ERROR.test(text)) {
    return isCriticalFlow
      ? { severity: 'warning', reason: 'Hydration mismatch on signup/setup flow' }
      : { severity: 'low', reason: 'Self-heals in browser (likely in-app/extension/translate)' };
  }

  if (isCriticalFlow) {
    return { severity: 'critical', reason: 'Blocks signup, login, or first PG setup' };
  }

  if (NETWORK_BLIP_ERROR.test(text)) {
    return isPublicFlow
      ? { severity: 'low', reason: 'Network blip on public page' }
      : { severity: 'warning', reason: 'Network request failed' };
  }

  if (CRASH_OR_SERVER_ERROR.test(text)) {
    return { severity: 'critical', reason: 'App crash or backend permission/server error' };
  }

  if (flow === 'payments' || flow === 'bills') {
    return { severity: 'warning', reason: 'Occurred in billing/payments flow' };
  }

  return { severity: 'warning', reason: isPublicFlow ? 'Check if user-visible' : 'Needs review' };
}

export function classifyIssueSeverity(flow: string, message: string): IssueSeverity {
  return classifyIssuePriority(flow, message).severity;
}

export function isNoisyIssue(message: string): boolean {
  const text = message.trim();
  if (!text) return true;
  return NOISE.some((pattern) => pattern.test(text));
}

/** Keep the user-visible sentence; drop tokens, passwords, and long payloads. */
export function sanitizeIssueText(value: string | null | undefined, max = 400): string {
  let text = String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  text = text.replace(/(password|passwd|pwd)\s*[:=]\s*\S+/gi, '$1=[redacted]');
  text = text.replace(/(access_token|refresh_token|token|authorization|apikey|api_key|secret)=([^&\s]+)/gi, '$1=[redacted]');
  text = text.replace(/bearer\s+[a-z0-9._\-]+/gi, 'Bearer [redacted]');
  text = text.replace(/eyJ[a-zA-Z0-9_-]{20,}\.[a-zA-Z0-9._-]+/g, '[redacted-jwt]');
  return text.slice(0, max);
}

export function sanitizeIssueEmail(value: string | null | undefined): string | null {
  const email = String(value ?? '')
    .trim()
    .toLowerCase()
    .slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function issueFingerprint(flow: string, path: string, message: string): string {
  return `${flow}|${sanitizeIssuePath(path)}|${sanitizeIssueText(message, 80)}`.slice(0, 180);
}

export function browserFamily(userAgent: string | null | undefined): string | null {
  const ua = userAgent ?? '';
  if (!ua) return null;
  if (/Edg\//.test(ua)) return 'Edge';
  if (/OPR\/|Opera/.test(ua)) return 'Opera';
  if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) return 'Chrome';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return 'Safari';
  if (/Android/.test(ua)) return 'Android';
  if (/iPhone|iPad/.test(ua)) return 'iOS';
  return 'Other';
}

export type PlatformIssueEvent = {
  id: string;
  created_at: string;
  last_seen_at: string;
  kind: IssueKind;
  owner_id: string | null;
  attempted_email: string | null;
  session_id: string;
  platform: IssuePlatform;
  path: string;
  flow: string;
  action: string | null;
  message: string;
  detail: string | null;
  is_new_owner: boolean;
  browser: string | null;
  occurrence_count: number;
  full_name: string | null;
  email: string | null;
};

export type PlatformIssueUser = {
  user_key: string;
  owner_id: string | null;
  session_id: string | null;
  full_name: string | null;
  email: string | null;
  is_new_owner: boolean;
  error_count: number;
  last_error_at: string;
  last_flow: string;
  last_path: string;
  last_message: string;
  last_platform: string;
};

export type PlatformIssueLog = {
  as_of: string;
  errors_today: number;
  users_today: number;
  new_signup_errors_today: number;
  errors_7d: number;
  users: PlatformIssueUser[];
  recent: PlatformIssueEvent[];
};
