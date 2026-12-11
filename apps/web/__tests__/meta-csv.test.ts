import { parseMetaCsv } from '@/lib/meta-csv';

describe('Meta Leads Center CSV import', () => {
  it('reads quoted commas and line breaks without shifting contact columns', () => {
    const csv = '\uFEFFid,full_name,email,phone_number,campaign_name,created_time\r\n' +
      '42,"Riya, Sharma",RIYA@example.com,+91 98765 43210,"PG, Owners",2026-12-11T09:00:00Z\r\n' +
      '43,"Aman\nKumar",aman@example.com,,Campaign B,2026-12-11T10:00:00Z';
    const result = parseMetaCsv(csv);
    expect(result.skipped).toBe(0);
    expect(result.leads).toHaveLength(2);
    expect(result.leads[0]).toMatchObject({
      external_id: 'meta:42', full_name: 'Riya, Sharma', email: 'riya@example.com',
      phone: '9876543210', campaign: 'PG, Owners',
    });
    expect(result.leads[1].full_name).toBe('Aman\nKumar');
  });

  it('skips rows without a usable email or phone', () => {
    const result = parseMetaCsv('id,name,email,phone\n1,Empty,,123\n2,Valid,valid@example.com,');
    expect(result.skipped).toBe(1);
    expect(result.leads).toHaveLength(1);
  });
});
