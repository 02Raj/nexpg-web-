import {
  buildScrapePlan,
  BASE_QUERY_TEMPLATES,
  cleanPgTitle,
  extractArea,
  extractEmails,
  isLikelyMobile,
  isOwnerWebsite,
  nameCityKey,
  PAGES_PER_QUERY,
  phoneKey,
  rankEmails,
} from '@/lib/lead-contacts';

describe('lead email extraction', () => {
  it('finds plain, mailto and [at]/[dot] emails and drops junk', () => {
    const html = `
      <a href="mailto:Bookings@ShreePG.in">Mail us</a>
      Contact: shreepg.kota [at] gmail [dot] com
      <img src="logo@2x.png"> noreply@shreepg.in  user@example.com
      tracking 1a2b3c4d5e6f7a8b9c0d@sentry.wixpress.com`;
    expect(extractEmails(html)).toEqual(['bookings@shreepg.in', 'shreepg.kota@gmail.com']);
  });

  it('returns nothing for text without emails', () => {
    expect(extractEmails('Call 98290 12345 for rooms')).toEqual([]);
  });

  it('prefers an address on the PG website domain', () => {
    const ranked = rankEmails(['someone@gmail.com', 'info@balajipg.com'], {
      website: 'https://www.balajipg.com/',
      name: 'Balaji PG',
    });
    expect(ranked[0]).toBe('info@balajipg.com');
  });
});

describe('lead dedupe keys', () => {
  it('normalises phones to the last 10 digits', () => {
    expect(phoneKey('+91 98290-12345')).toBe('9829012345');
    expect(phoneKey('098290 12345')).toBe('9829012345');
    expect(phoneKey('12345')).toBeNull();
    expect(phoneKey(null)).toBeNull();
  });

  it('tells mobiles from landlines', () => {
    expect(isLikelyMobile('9829012345')).toBe(true);
    expect(isLikelyMobile('1442345678')).toBe(false);
  });

  it('treats small title differences of the same PG as one', () => {
    expect(nameCityKey('Shree Krishna Boys PG', 'Kota')).toBe(nameCityKey('Shree Krishna PG for Boys', 'kota'));
    expect(nameCityKey('Shree Krishna PG', 'Kota')).not.toBe(nameCityKey('Shree Ram PG', 'Kota'));
  });
});

describe('scrape plan', () => {
  it('walks every query on page 1 before going deeper', () => {
    const plan = buildScrapePlan('Kota', ['Talwandi']);
    const queries = BASE_QUERY_TEMPLATES.length + 2;
    expect(plan).toHaveLength(queries * PAGES_PER_QUERY);
    expect(plan[0]).toEqual({ query: 'PG in Kota', page: 1 });
    expect(plan.slice(0, queries).every((s) => s.page === 1)).toBe(true);
    expect(plan).toContainEqual({ query: 'PG in Talwandi, Kota', page: 2 });
    expect(new Set(plan.map((s) => `${s.query}#${s.page}`)).size).toBe(plan.length);
  });
});

describe('listing clean-up', () => {
  it('cleans keyword-stuffed titles', () => {
    expect(cleanPgTitle('Shree PG | Best Boys Hostel in Kota')).toBe('Shree PG');
    expect(cleanPgTitle('Balaji Hostel near Allen Samyak')).toBe('Balaji Hostel');
  });

  it('pulls the locality out of an address', () => {
    expect(extractArea('Plot 12, Talwandi, Kota, Rajasthan 324005, India', 'Kota')).toBe('Talwandi');
    expect(extractArea(undefined, 'Kota')).toBeNull();
  });

  it('does not crawl directories or socials as the owner website', () => {
    expect(isOwnerWebsite('https://www.justdial.com/Kota/abc')).toBe(false);
    expect(isOwnerWebsite('https://instagram.com/shreepg')).toBe(false);
    expect(isOwnerWebsite('https://shreepg.in')).toBe(true);
  });
});

import { afterTouch, dueReason, followUpMessage } from '@/lib/lead-contacts';

describe('follow-up cadence', () => {
  const now = new Date('2026-12-17T06:00:00Z');

  it('schedules +3 days, then +7 days, then stops', () => {
    expect(afterTouch({ touch_count: 0, status: 'new' }, now)).toMatchObject({
      touch_count: 1, next_follow_up_on: '2026-12-20', status: 'contacted',
    });
    expect(afterTouch({ touch_count: 1, status: 'contacted' }, now).next_follow_up_on).toBe('2026-12-24');
    expect(afterTouch({ touch_count: 2, status: 'contacted' }, now).next_follow_up_on).toBeNull();
  });

  it('lists new leads and overdue follow-ups, skips opted-out and finished ones', () => {
    const base = { phone: '9829012345', email: null };
    expect(dueReason({ ...base, status: 'new', touch_count: 0 }, '2026-12-17')).toBe('first');
    expect(dueReason({ ...base, status: 'contacted', touch_count: 1, next_follow_up_on: '2026-12-17' }, '2026-12-17')).toBe('follow_up');
    expect(dueReason({ ...base, status: 'contacted', touch_count: 1, next_follow_up_on: '2026-12-18' }, '2026-12-17')).toBeNull();
    expect(dueReason({ ...base, status: 'new', touch_count: 0, do_not_contact: true }, '2026-12-17')).toBeNull();
    expect(dueReason({ ...base, status: 'converted', touch_count: 1, next_follow_up_on: '2026-12-01' }, '2026-12-17')).toBeNull();
  });

  it('writes a different last message', () => {
    const lead = { name: 'Shree PG', city: 'Kota' };
    expect(followUpMessage({ ...lead, touch_count: 1 }, 'whatsapp')).not.toBe(followUpMessage({ ...lead, touch_count: 2 }, 'whatsapp'));
    expect(followUpMessage({ ...lead, touch_count: 2 }, 'email')).toMatch(/^Subject: Last note/);
  });
});

describe('outreach signup link', () => {
  const { withSignupLink, hasOutdatedClaim, followUpMessage, leadSignupUrl } = jest.requireActual('@/lib/lead-contacts');

  it('adds a tagged signup link once', () => {
    const once = withSignupLink('Hello Sir, can I share a demo?', 'whatsapp');
    expect(once).toContain('https://www.runmypg.in/signup?utm_source=whatsapp&utm_medium=outreach&utm_campaign=pg_leads');
    expect(withSignupLink(once, 'whatsapp')).toBe(once);
  });

  it('puts the link above an email sign-off', () => {
    const out = withSignupLink('Hello,\n\nWould a demo help?\n\nBest regards,\nRunMyPG Team', 'email');
    expect(out.indexOf('/signup')).toBeLessThan(out.indexOf('Best regards'));
  });

  it('follow-ups carry the link and no automatic-sending claim', () => {
    for (const touch of [1, 2]) {
      const text = followUpMessage({ name: 'Shree PG', city: 'Gorakhpur', touch_count: touch }, 'whatsapp');
      expect(text).toContain(leadSignupUrl('whatsapp'));
      expect(hasOutdatedClaim(text)).toBe(false);
    }
  });

  it('spots old drafts that promised automatic WhatsApp slips', () => {
    expect(hasOutdatedClaim('We built a free 1-click tool at runmypg.in to send automated WhatsApp slips.')).toBe(true);
    expect(hasOutdatedClaim('send automated rent slips on WhatsApp')).toBe(true);
    expect(hasOutdatedClaim('rent reminders you send on WhatsApp in one tap')).toBe(false);
  });
});

describe('Meta ad lead opener', () => {
  const { adLeadMessage, followUpMessage } = jest.requireActual('@/lib/lead-contacts');
  it('thanks them for the form, with platform, beds and signup link', () => {
    const text = adLeadMessage(
      { owner_name: 'Sharvan Suthar', notes: 'Meta lead form (Instagram): PG / Hostel Owner, More than 100 beds.' },
      'whatsapp',
    );
    expect(text).toMatch(/^Hi Sharvan, this is from RunMyPG\. You filled our form on Instagram for your PG\/hostel \(More than 100 beds\)/);
    expect(text).toContain('utm_source=whatsapp');
  });
  it('leaves out an unknown city in follow-ups', () => {
    const text = followUpMessage({ name: "Tej's PG", city: 'Not given', touch_count: 1 }, 'whatsapp');
    expect(text).not.toContain('Not given');
  });
});
