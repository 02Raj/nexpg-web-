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
} from '../issues';

describe('issueFlowFromPath', () => {
  it('maps signup, confirm, and first-run setup paths', () => {
    expect(issueFlowFromPath('/signup')).toBe('signup');
    expect(issueFlowFromPath('/auth/callback?code=secret')).toBe('confirm_email');
    expect(issueFlowFromPath('/setup/rooms')).toBe('setup_rooms');
    expect(issueFlowFromPath('/tenant/new')).toBe('add_tenant');
    expect(issueFlowFromPath('/bills')).toBe('bills');
  });
});

describe('sanitizeIssuePath', () => {
  it('drops query tokens and record IDs', () => {
    expect(sanitizeIssuePath('/auth/callback?code=abc&token=xyz')).toBe('/auth/callback');
    expect(sanitizeIssuePath('/tenant/2f1c0a6e-1111-2222-3333-444444444444')).toBe('/tenant/:id');
    expect(sanitizeIssuePath('/(auth)/signup')).toBe('/signup');
  });
});

describe('sanitizeIssueText', () => {
  it('redacts passwords and JWTs from error text', () => {
    expect(sanitizeIssueText('password=hunter2 failed')).toContain('[redacted]');
    expect(sanitizeIssueText('token eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc.def')).toContain('[redacted-jwt]');
  });
});

describe('issue helpers', () => {
  it('keeps a flow trail for new owners and auth pages', () => {
    expect(shouldRecordFlowTrail('signup', false)).toBe(true);
    expect(shouldRecordFlowTrail('dashboard', true)).toBe(true);
    expect(shouldRecordFlowTrail('bills', false)).toBe(false);
  });

  it('treats accounts younger than 7 days as new', () => {
    const now = Date.parse('2026-12-25T00:00:00Z');
    expect(isNewOwnerAccount('2026-12-24T00:00:00Z', now)).toBe(true);
    expect(isNewOwnerAccount('2026-12-01T00:00:00Z', now)).toBe(false);
  });

  it('accepts a real email and ignores noise', () => {
    expect(sanitizeIssueEmail(' Owner@Gmail.com ')).toBe('owner@gmail.com');
    expect(sanitizeIssueEmail('not-an-email')).toBeNull();
    expect(isNoisyIssue('ResizeObserver loop limit exceeded')).toBe(true);
    expect(isNoisyIssue('Could not create account')).toBe(false);
    expect(issueFingerprint('signup', '/signup', 'Could not create account')).toContain('signup|/signup|');
    expect(browserFamily('Mozilla/5.0 Chrome/120.0.0.0')).toBe('Chrome');
  });
});
