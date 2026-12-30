import { ownerWhatsAppMessage, whatsappNumber, whatsappStage, whatsappUrl, type OwnerWhatsAppInput } from '@/lib/owner-whatsapp';

const NOW = Date.parse('2026-12-30T12:00:00Z');
const base = (over: Partial<OwnerWhatsAppInput> = {}): OwnerWhatsAppInput => ({
  fullName: 'ranjeet kumar',
  pgName: 'Shree PG',
  counts: { buildings: 1, beds: 10, tenants: 0, bills: 0 },
  lastActiveAt: '2026-12-29T10:00:00Z',
  now: NOW,
  ...over,
});

describe('whatsappNumber', () => {
  it.each([
    ['8239004304', '8239004304'],
    ['+91 82390 04304', '8239004304'],
    ['08239004304', '8239004304'],
  ])('reads %s', (input, out) => expect(whatsappNumber(input)).toBe(out));

  it.each([null, '', '12345', '1239004304'])('rejects %s', (input) => expect(whatsappNumber(input)).toBeNull());
});

describe('whatsappStage', () => {
  it('follows the setup step owners stop at', () => {
    expect(whatsappStage(base({ counts: { buildings: 0, beds: 0, tenants: 0, bills: 0 } }))).toBe('property');
    expect(whatsappStage(base({ counts: { buildings: 1, beds: 0, tenants: 0, bills: 0 } }))).toBe('rooms');
    expect(whatsappStage(base())).toBe('tenants');
    expect(whatsappStage(base({ counts: { buildings: 1, beds: 10, tenants: 3, bills: 0 } }))).toBe('bills');
  });

  it('splits owners who finished setup by whether they came back', () => {
    const done = { buildings: 1, beds: 10, tenants: 3, bills: 3 };
    expect(whatsappStage(base({ counts: done }))).toBe('using');
    expect(whatsappStage(base({ counts: done, lastActiveAt: '2026-12-10T10:00:00Z' }))).toBe('quiet');
  });
});

describe('ownerWhatsAppMessage', () => {
  it('greets by first name and names the PG', () => {
    const text = ownerWhatsAppMessage(base(), 'hi');
    expect(text).toContain('Ranjeet ji');
    expect(text).toContain('Shree PG');
    expect(text).toContain('koi tenant add nahi');
  });

  it('skips the name when only an email is known', () => {
    expect(ownerWhatsAppMessage(base({ fullName: 'a@b.com' }), 'en')).toMatch(/^Hi, this is from RunMyPG/);
  });

  it('asks owners who use it for feedback, with their tenant count', () => {
    const text = ownerWhatsAppMessage(base({ counts: { buildings: 1, beds: 10, tenants: 1, bills: 1 } }), 'en');
    expect(text).toContain('with 1 tenant!');
  });

  it('ends with a link to the step they stopped at', () => {
    expect(ownerWhatsAppMessage(base(), 'en')).toMatch(/Add your first tenant here: https:\/\/www\.runmypg\.in\/tenant\/new$/);
    expect(ownerWhatsAppMessage(base({ counts: { buildings: 0, beds: 0, tenants: 0, bills: 0 } }), 'hi')).toMatch(
      /https:\/\/www\.runmypg\.in\/setup\/building$/,
    );
  });

  it('builds a wa.me link with the text encoded', () => {
    expect(whatsappUrl('8239004304', 'Hi & bye')).toBe('https://wa.me/918239004304?text=Hi%20%26%20bye');
  });
});
