import {
  buildQueryPlan,
  classifyTier,
  extractEvidence,
  inCity,
  isAggregatorEmail,
  isAggregatorHost,
  isParkedPage,
  isRelevantBusiness,
  normalisePlace,
  parseFilters,
  pickContactPages,
  sameListing,
  siteStatusFor,
  toCsv,
  type Candidate,
} from '../src/lib/monid/extract';

const cand = (over: Partial<Candidate>): Candidate => ({
  name: 'Sunrise PG',
  category: 'Paying guest house',
  address: 'Sector 14, Gurugram, Haryana',
  phoneKey: '9876543210',
  website: null,
  host: null,
  placeId: null,
  cid: null,
  rating: null,
  reviews: null,
  mapsUrl: null,
  ...over,
});

describe('parseFilters', () => {
  it('requires city, state and an allowed limit', () => {
    expect(parseFilters({ state: 'Haryana', limit: 25 })).toEqual({ error: 'Enter a city.' });
    expect(parseFilters({ city: 'Gurgaon', limit: 25 })).toEqual({ error: 'Enter a state.' });
    expect(parseFilters({ city: 'Gurgaon', state: 'Haryana', limit: 30 })).toHaveProperty('error');
  });

  it('normalises input, drops unknown categories and defaults to PG', () => {
    const r = parseFilters({ city: ' Gurgaon ', state: 'Haryana', locality: '<b>Sector 14</b>', categories: ['nope'], limit: 10 });
    expect(r).toEqual({
      filters: { country: 'India', state: 'Haryana', city: 'Gurgaon', locality: 'b Sector 14 /b', categories: ['pg'], keyword: undefined },
      limit: 10,
    });
  });
});

describe('buildQueryPlan', () => {
  it('makes one query per category plus the keyword, scoped to locality', () => {
    const plan = buildQueryPlan({ country: 'India', state: 'Haryana', city: 'Gurgaon', locality: 'Sector 14', categories: ['pg', 'girls_hostel'], keyword: 'PG near metro' });
    expect(plan).toEqual([
      { query: 'PG in Sector 14, Gurgaon', location: 'Sector 14, Gurgaon, Haryana, India' },
      { query: 'girls PG in Sector 14, Gurgaon', location: 'Sector 14, Gurgaon, Haryana, India' },
      { query: 'PG near metro in Sector 14, Gurgaon', location: 'Sector 14, Gurgaon, Haryana, India' },
    ]);
  });
});

describe('relevance and area', () => {
  it('rejects cabs, tours and hotels that only share the letters PG', () => {
    expect(isRelevantBusiness('PG Cabs', 'Taxi service')).toBe(false);
    expect(isRelevantBusiness('PG Tours and Travels', 'Travel agency')).toBe(false);
    expect(isRelevantBusiness('Hotel Royal', 'Hotel')).toBe(false);
  });
  it('keeps PGs, hostels and co-living', () => {
    expect(isRelevantBusiness('Sunrise PG', null)).toBe(true);
    expect(isRelevantBusiness('Zen Stays', 'Hostel')).toBe(true);
    expect(isRelevantBusiness('Hotel Comfort Boys PG', ['Paying guest house'])).toBe(true);
  });
  it('treats Gurgaon and Gurugram as one city', () => {
    expect(inCity('Sector 14, Gurugram, Haryana', 'Gurgaon')).toBe(true);
    expect(inCity('Noida, Uttar Pradesh', 'Gurgaon')).toBe(false);
  });
});

describe('aggregators and parked domains', () => {
  it('flags listing sites and their emails', () => {
    expect(isAggregatorHost('www.nobroker.in')).toBe(true);
    expect(isAggregatorHost('stanzaliving.com')).toBe(true);
    expect(isAggregatorHost('sunrisepg.in')).toBe(false);
    expect(isAggregatorEmail('support@zolostays.com')).toBe(true);
    expect(isAggregatorEmail('owner@sunrisepg.in')).toBe(false);
  });
  it('detects parked and for-sale pages', () => {
    expect(isParkedPage({ url: 'https://x.in', text: 'Welcome to our PG with rooms and meals in Sector 14 Gurugram', links: ['https://www.godaddy.com/forsale/x.in'] })).toBe(true);
    expect(isParkedPage({ url: 'https://x.in', text: 'This domain is for sale! Contact the owner for pricing details today.', links: [] })).toBe(true);
    expect(isParkedPage({ url: 'https://x.in', text: 'short', links: [] })).toBe(true);
    expect(isParkedPage({ url: 'https://x.in', text: 'Sunrise PG offers fully furnished rooms with meals in Sector 14.', links: [] })).toBe(false);
  });
});

describe('evidence extraction', () => {
  const page = {
    url: 'https://sunrisepg.in/',
    text: 'Call us. WhatsApp: +91 98765 43210. Email owner@sunrisepg.in or listings@nobroker.in',
    links: ['mailto:bookings@sunrisepg.in?subject=hi', 'https://wa.me/919812345678', 'https://sunrisepg.in/contact-us', 'https://sunrisepg.in/about', 'https://other.com/contact', 'https://sunrisepg.in/rooms'],
  };

  it('reads emails and WhatsApp numbers, skipping aggregator emails', () => {
    const ev = extractEvidence(page);
    expect(ev.emails.sort()).toEqual(['bookings@sunrisepg.in', 'owner@sunrisepg.in']);
    expect(ev.whatsapp.sort()).toEqual(['9812345678', '9876543210']);
    expect(ev.emailUrl).toBe('https://sunrisepg.in/');
    expect(ev.whatsappUrl).toBe('https://sunrisepg.in/');
  });

  it('does not invent WhatsApp from a plain phone number', () => {
    const ev = extractEvidence({ url: 'https://a.in', text: 'Phone 9876543210', links: [] });
    expect(ev.whatsapp).toEqual([]);
  });

  it('picks at most two same-site contact/about pages', () => {
    expect(pickContactPages(page)).toEqual(['https://sunrisepg.in/contact-us', 'https://sunrisepg.in/about']);
  });
});

describe('tiers', () => {
  it('classifies Premium, Potential, Basic and no contact', () => {
    expect(classifyTier({ emails: ['a@b.in'], whatsapp: ['9876543210'], mobile: null })).toBe('premium');
    expect(classifyTier({ emails: ['a@b.in'], whatsapp: [], mobile: '9876543210' })).toBe('potential');
    expect(classifyTier({ emails: [], whatsapp: ['9876543210'], mobile: '9876543210' })).toBe('basic');
    expect(classifyTier({ emails: ['a@b.in'], whatsapp: [], mobile: null })).toBe('no_contact');
  });
});

describe('dedupe', () => {
  it('merges the same Google place', () => {
    expect(sameListing(cand({ placeId: 'A' }), cand({ placeId: 'A', name: 'Other' }))).toBe(true);
    expect(sameListing(cand({ cid: '1' }), cand({ cid: '1' }))).toBe(true);
  });
  it('never merges separate branches that share phone, email or website', () => {
    const a = cand({ placeId: 'A', name: 'Stayabode Sector 14', website: 'https://stayabode.com', host: 'stayabode.com' });
    const b = cand({ placeId: 'B', name: 'Stayabode Sector 15', website: 'https://stayabode.com', host: 'stayabode.com' });
    expect(sameListing(a, b)).toBe(false);
    expect(sameListing(cand({ name: 'Branch 1' }), cand({ name: 'Branch 2' }))).toBe(false);
  });
  it('merges same phone and same name when Google ids are missing', () => {
    expect(sameListing(cand({ name: 'Sunrise P.G.' }), cand({ name: 'sunrise pg' }))).toBe(true);
  });
});

describe('normalisePlace and site status', () => {
  it('maps a crawl4ai row', () => {
    const c = normalisePlace({ name: 'Sunrise PG', category: 'Hostel', phone: '+91 98765 43210', website: 'https://www.sunrisepg.in/', place_id: 'P1', cid: '123', rating: 4.2, review_count: 10 });
    expect(c).toMatchObject({ name: 'Sunrise PG', phoneKey: '9876543210', host: 'sunrisepg.in', placeId: 'P1', cid: '123', rating: 4.2, reviews: 10 });
    expect(c?.mapsUrl).toContain('place_id:P1');
    expect(normalisePlace({ website: 'x' })).toBeNull();
  });
  it('reports why a site gave no contacts', () => {
    expect(siteStatusFor(cand({}), {})).toBe('no_website');
    expect(siteStatusFor(cand({ host: 'nobroker.in' }), {})).toBe('aggregator');
    expect(siteStatusFor(cand({ host: 'a.in' }), { 'a.in': { status: 'parked' } })).toBe('parked');
    expect(siteStatusFor(cand({ host: 'b.in' }), {})).toBe('fetch_failed');
  });
});

describe('toCsv', () => {
  it('quotes, adds a BOM and blocks formula injection', () => {
    const csv = toCsv([{ a: '=HYPERLINK("x")', b: 'one, two' }], ['a', 'b']);
    expect(csv.startsWith('\uFEFFa,b\r\n')).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"one, two"');
  });
});
