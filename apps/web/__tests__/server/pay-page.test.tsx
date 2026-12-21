/**
 * Public UPI pay page: renders the amount, the upi:// link and a QR for a valid token,
 * and reveals nothing for unknown tokens.
 */
const mockRpc = jest.fn();
jest.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc: (...a: unknown[]) => mockRpc(...a) }) }));
jest.mock('@/lib/env', () => ({ env: { supabaseUrl: 'https://x.supabase.co', supabaseAnonKey: 'anon', isConfigured: true } }));

import { renderToStaticMarkup } from 'react-dom/server';
import PayPage from '../../app/pay/[token]/page';

const TOKEN = '6f1c2a9e-1b2c-4d3e-8f90-123456789abc';
const row = {
  building_name: 'Green PG',
  upi_id: 'green.pg@okaxis',
  upi_payee_name: 'Green PG',
  tenant_first_name: 'Asha',
  billing_period: '2026-12-01',
  bill_amount: 8500,
  balance_due: 5500,
  status: 'pending',
};

async function render(token: string) {
  const el = await PayPage({ params: Promise.resolve({ token }) });
  return renderToStaticMarkup(el);
}

beforeEach(() => mockRpc.mockReset());

it('shows the due amount, a UPI deep link and a QR code', async () => {
  mockRpc.mockResolvedValue({ data: [row], error: null });
  const html = await render(TOKEN);
  expect(mockRpc).toHaveBeenCalledWith('rpc_pay_page', { p_token: TOKEN });
  expect(html).toContain('December 2026 rent');
  expect(html).toContain('₹5,500');
  expect(html).toContain('upi://pay?pa=green.pg%40okaxis&amp;pn=Green%20PG&amp;am=5500.00&amp;cu=INR');
  expect(html).toContain('<svg');
  expect(html).toContain('green.pg@okaxis');
});

it('says nothing is due on a paid bill and offers no pay button', async () => {
  mockRpc.mockResolvedValue({ data: [{ ...row, status: 'paid', balance_due: 0 }], error: null });
  const html = await render(TOKEN);
  expect(html).toContain('This bill is fully paid');
  expect(html).not.toContain('upi://');
});

it('falls back to the usual method when the PG has no UPI ID', async () => {
  mockRpc.mockResolvedValue({ data: [{ ...row, upi_id: null }], error: null });
  const html = await render(TOKEN);
  expect(html).toContain('by your usual method');
  expect(html).not.toContain('upi://');
});

it('does not query for malformed tokens and shows not found for unknown ones', async () => {
  expect(await render('not-a-token')).toContain('Link not found');
  expect(mockRpc).not.toHaveBeenCalled();
  mockRpc.mockResolvedValue({ data: [], error: null });
  expect(await render(TOKEN)).toContain('Link not found');
});
