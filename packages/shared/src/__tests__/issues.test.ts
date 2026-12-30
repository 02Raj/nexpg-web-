import {
  browserFamily,
  classifyIssueSeverity,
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

describe('classifyIssueSeverity', () => {
  it('marks hydration #418 on public pages as low', () => {
    expect(classifyIssueSeverity('marketing', 'Uncaught Error: Minified React error #418; visit https://react.dev/errors/418')).toBe('low');
    expect(classifyIssueSeverity('tools', 'Hydration failed because the server rendered text did not match')).toBe('low');
  });

  it('marks hydration errors on signup/setup as warning', () => {
    expect(classifyIssueSeverity('signup', 'Minified React error #418')).toBe('warning');
  });

  it('marks chunk load failures as critical even on tools/marketing', () => {
    expect(classifyIssueSeverity('tools', 'Loading chunk 2097 failed.')).toBe('critical');
    expect(classifyIssueSeverity('marketing', 'ChunkLoadError: Loading chunk 123 failed')).toBe('critical');
  });

  it('marks auth, setup, and crash errors as critical', () => {
    expect(classifyIssueSeverity('signup', 'Could not create account')).toBe('critical');
    expect(classifyIssueSeverity('first_property', 'Something went wrong')).toBe('critical');
    expect(classifyIssueSeverity('payments', 'permission denied for table payments')).toBe('critical');
    expect(classifyIssueSeverity('dashboard', 'TypeError: Cannot read properties of undefined')).toBe('critical');
  });

  it('treats network blips as low on public pages and warning in-app', () => {
    expect(classifyIssueSeverity('marketing', 'TypeError: Failed to fetch')).toBe('low');
    expect(classifyIssueSeverity('payments', 'TypeError: Failed to fetch')).toBe('warning');
    expect(classifyIssueSeverity('bills', 'Unexpected error saving bill')).toBe('warning');
  });
});
