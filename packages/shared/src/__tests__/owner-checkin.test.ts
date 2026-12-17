import { checkinDraft, checkinStage, daysSinceActive, type OwnerCheckinContext } from '../owner-checkin';

const base: OwnerCheckinContext = {
  owner_id: 'o1',
  full_name: 'divyansh raj',
  email: 'o@x.in',
  is_active: true,
  signed_up_at: '2026-12-10T10:00:00Z',
  days_since_signup: 7,
  buildings: 0,
  first_building_name: null,
  first_building_city: null,
  rooms: 0,
  beds: 0,
  occupied_beds: 0,
  active_tenants: 0,
  tenants_total: 0,
  invoices_total: 0,
  invoices_this_month: 0,
  paid_this_month: 0,
  pending_this_month: 0,
  pending_amount_this_month: 0,
  expenses_total: 0,
  caretakers: 0,
  enquiries_total: 0,
  last_tenant_added_at: null,
  last_web_day: '2026-12-16',
  last_mobile_day: null,
  web_days_30: 3,
  mobile_days_30: 0,
  apk_status: null,
  open_feedback: 0,
  emails_sent: 0,
  last_email: null,
  today: '2026-12-17',
};

describe('checkinStage', () => {
  it('walks the setup funnel in order', () => {
    expect(checkinStage(base)).toBe('no_property');
    expect(checkinStage({ ...base, buildings: 1 })).toBe('no_rooms');
    expect(checkinStage({ ...base, buildings: 1, beds: 6 })).toBe('no_tenants');
    expect(checkinStage({ ...base, buildings: 1, beds: 6, active_tenants: 4 })).toBe('no_bills');
  });

  it('flags pending rent, dormant owners and healthy ones', () => {
    const live = { ...base, buildings: 1, beds: 6, active_tenants: 4, invoices_total: 4, invoices_this_month: 4 };
    expect(checkinStage({ ...live, pending_this_month: 2, pending_amount_this_month: 14000 })).toBe('pending_rent');
    expect(checkinStage({ ...live, last_web_day: '2026-12-01' })).toBe('dormant');
    expect(checkinStage({ ...live, paid_this_month: 4 })).toBe('healthy');
    expect(daysSinceActive({ ...live, last_web_day: '2026-12-01', last_mobile_day: '2026-12-15' })).toBe(2);
  });
});

describe('checkinDraft', () => {
  it('writes a specific, named draft with a deep link', () => {
    const d = checkinDraft(base);
    expect(d.headline).toBe('Hi Divyansh');
    expect(d.body).toContain('7 days ago');
    expect(d.ctaPath).toBe('/setup/building');
  });

  it('uses real numbers for pending rent', () => {
    const d = checkinDraft({
      ...base,
      buildings: 1,
      first_building_name: 'F10 PG',
      beds: 6,
      active_tenants: 4,
      invoices_total: 4,
      invoices_this_month: 4,
      pending_this_month: 2,
      pending_amount_this_month: 14000,
    });
    expect(d.subject).toBe('₹14,000 rent still pending for December');
    expect(d.body).toContain('2 tenants in F10 PG still have December rent pending');
  });
});
