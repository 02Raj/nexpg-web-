import { isPixelHost, isPublicTrackedPath, pixelEnvironmentOk, trackCompleteRegistration, trackPageView } from '@/lib/meta-pixel';

describe('isPublicTrackedPath', () => {
  it.each(['/', '/signup', '/login', '/blog', '/blog/pg-rent-collection', '/cities/kota', '/free-tools/pg-profit-calculator', '/pg-management-software', '/privacy'])(
    'tracks public page %s',
    (path) => expect(isPublicTrackedPath(path)).toBe(true),
  );

  it.each(['/dashboard', '/tenants', '/tenants/abc', '/bills', '/platform', '/platform/leads', '/receipt/123', '/auth/callback', '/auth/reset-password', '/setup', '/blogger', '/signup-x', '', null])(
    'never tracks private or unknown path %s',
    (path) => expect(isPublicTrackedPath(path as string | null)).toBe(false),
  );
});

describe('outside production', () => {
  beforeEach(() => {
    localStorage.setItem('runmypg-cookie-consent', JSON.stringify({ optional: true, decided: true }));
  });

  it('does not load the Pixel or send events even with consent', () => {
    expect(pixelEnvironmentOk()).toBe(false);
    trackPageView('/');
    trackCompleteRegistration('reg_test', 'email');
    expect((window as unknown as { fbq?: unknown }).fbq).toBeUndefined();
    expect(document.querySelector('script[src*="fbevents"]')).toBeNull();
  });
});

describe('isPixelHost', () => {
  it.each(['www.runmypg.in', 'runmypg.in', 'WWW.RUNMYPG.IN'])('allows the live site %s', (host) => {
    expect(isPixelHost(host)).toBe(true);
  });

  it.each(['localhost', '127.0.0.1', 'nexpg-web-git-main.vercel.app', 'nexpg-web.vercel.app', 'app.runmypg.in', 'staging.runmypg.in', 'evil-runmypg.in', 'runmypg.in.evil.com', ''])(
    'never allows %s',
    (host) => expect(isPixelHost(host)).toBe(false),
  );
});
