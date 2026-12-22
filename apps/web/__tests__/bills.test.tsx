import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import BillsPage from '../app/(console)/bills/page';
import { fetchInvoices, fetchOlderUnpaid, recordPayment } from '@/api/nexpg';

jest.mock('@/providers/BuildingProvider', () => ({
  useBuilding: () => ({ building: { id: 'pg', name: 'Green PG' } }),
}));

jest.mock('@/api/nexpg', () => ({
  fetchInvoices: jest.fn(),
  fetchOlderUnpaid: jest.fn(),
  fetchInvoiceCharges: jest.fn(async () => new Map()),
  fetchInvoicePayments: jest.fn(async () => new Map()),
  fetchReceipt: jest.fn(async () => ({
    building: { name: 'Green PG' },
    tenant: { full_name: 'Asha Kumar', phone: '9876543210' },
    invoice: { amount: 8000, billing_period: '2025-11-01' },
    payment: { id: 'payment', receipt_no: 1, amount: 1000, payment_mode: 'upi', paid_on: '2025-12-01' },
    paidToDate: 3000,
  })),
  amountPaidOf: ({ amount_paid }: { amount_paid: number }) => amount_paid,
  balanceOf: ({ amount, amount_paid }: { amount: number; amount_paid: number }) => amount - amount_paid,
  recordPayment: jest.fn(async () => 'payment'),
}));

jest.mock('@/lib/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

it('finds and records a part payment against an earlier bill when this month has no bills', async () => {
  jest.mocked(fetchInvoices).mockResolvedValue([]);
  jest.mocked(fetchOlderUnpaid).mockResolvedValue([{
    id: 'earlier-invoice',
    tenant_id: 'tenant',
    billing_period: '2025-11-01',
    status: 'pending',
    amount: 8000,
    amount_paid: 2000,
    tenant: { id: 'tenant', full_name: 'Asha Kumar', phone: '9876543210', bed_id: 'bed' },
  } as Awaited<ReturnType<typeof fetchOlderUnpaid>>[number]]);

  render(<QueryClientProvider client={new QueryClient()}><BillsPage /></QueryClientProvider>);

  expect(await screen.findByRole('heading', { name: /unpaid from earlier months/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Asha Kumar' })).toHaveAttribute('href', '/tenant/tenant');
  const search = screen.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'no match' } });
  expect(screen.getByText('No bills match this search.')).toBeInTheDocument();
  fireEvent.change(search, { target: { value: '(98765) 43210' } });

  const reminder = screen.getByRole('link', { name: 'WhatsApp reminder' });
  expect(decodeURIComponent(reminder.getAttribute('href')!)).toContain('6,000');
  fireEvent.click(screen.getByRole('button', { name: 'Record payment' }));
  const dialog = within(screen.getByRole('dialog'));
  const amount = dialog.getByLabelText(/amount received/i);
  expect(amount).toHaveValue('6000');
  fireEvent.change(amount, { target: { value: '1000' } });
  fireEvent.click(dialog.getByRole('button', { name: /record.*part payment/i }));

  expect(await dialog.findByRole('link', { name: /view \/ print pdf/i })).toHaveAttribute('href', '/receipt/payment');
  expect(recordPayment).toHaveBeenCalledWith(expect.objectContaining({ invoiceId: 'earlier-invoice', amount: 1000, mode: 'upi' }));
});
