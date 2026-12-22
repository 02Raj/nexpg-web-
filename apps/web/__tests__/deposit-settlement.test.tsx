import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { settleSecurityDeposit } from '@/api/nexpg';
import { SettleDepositDialog } from '@/components/payments/DepositDialogs';
import type { SecurityDeposit } from '@/types/database';

jest.mock('@/api/nexpg', () => ({ settleSecurityDeposit: jest.fn() }));
jest.mock('@/lib/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const deposit = { id: 'deposit', amount: 5000, status: 'refund_due' } as SecurityDeposit;
const settled: SecurityDeposit = {
  ...deposit,
  status: 'refunded',
  deductions: [{ label: 'Electricity dues', amount: 125.5 }],
  refund_amount: 4874.5,
  refund_mode: 'cash',
};

function open(value: SecurityDeposit) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <SettleDepositDialog deposit={value} tenantName="Asha Kumar" tenantPhone="9876543210" buildingName="Green PG" onClose={jest.fn()} onDone={jest.fn()} />
    </QueryClientProvider>,
  );
}

it('validates deductions, records the chosen refund method and shares the saved breakdown', async () => {
  jest.mocked(settleSecurityDeposit).mockResolvedValue(settled);
  open(deposit);
  expect(screen.getByRole('button', { name: /^Record refund/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: '+ Electricity dues' }));
  const amount = screen.getByRole('textbox', { name: 'Deduction 1 amount' });
  fireEvent.change(amount, { target: { value: '-125' } });
  expect(screen.getByRole('alert')).toHaveTextContent('positive amount');
  fireEvent.change(amount, { target: { value: '5000.001' } });
  expect(screen.getByRole('alert')).toHaveTextContent('up to 2 decimal places');
  fireEvent.change(amount, { target: { value: '5000.01' } });
  expect(screen.getByRole('alert')).toHaveTextContent('cannot exceed the deposit');
  fireEvent.change(amount, { target: { value: '125.50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Cash' }));
  fireEvent.click(screen.getByRole('button', { name: /^Record refund/ }));

  const link = await screen.findByRole('link', { name: 'Share on WhatsApp' });
  expect(settleSecurityDeposit).toHaveBeenCalledWith({ depositId: 'deposit', deductions: settled.deductions, refundMode: 'cash', note: null });
  const message = decodeURIComponent(link.getAttribute('href') ?? '');
  expect(message).toContain('Electricity dues: ₹125.5');
  expect(message).toContain('Refund: ₹4,874.5');
});

it('reopens an existing settlement with its deductions and sharing controls', () => {
  open(settled);
  expect(screen.getByRole('heading', { name: 'Deposit settlement' })).toBeInTheDocument();
  expect(screen.getByText('Electricity dues')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Share on WhatsApp' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Copy settlement' })).toBeInTheDocument();
});

it('closes a deposit with no refund and no payment method', async () => {
  const deductions = [{ label: 'Pending rent', amount: 5000 }];
  jest.mocked(settleSecurityDeposit).mockResolvedValue({ ...settled, deductions, refund_amount: 0, refund_mode: null });
  open(deposit);
  fireEvent.click(screen.getByRole('button', { name: '+ Pending rent' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Deduction 1 amount' }), { target: { value: '5000' } });
  fireEvent.click(screen.getByRole('button', { name: 'Close deposit' }));
  expect(await screen.findByText('No refund due')).toBeInTheDocument();
  expect(settleSecurityDeposit).toHaveBeenLastCalledWith({ depositId: 'deposit', deductions, refundMode: null, note: null });
});
