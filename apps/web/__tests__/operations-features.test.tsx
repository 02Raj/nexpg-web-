import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Building } from '@/types/database';

const updateLateFeeRules = jest.fn();
const applyLateFees = jest.fn();
const inviteCaretaker = jest.fn();
const fetchStaff = jest.fn();
const addExpense = jest.fn();
const fetchExpenses = jest.fn();
const fetchProfit = jest.fn();

jest.mock('@/api/nexpg', () => ({
  updateLateFeeRules: (...a: unknown[]) => updateLateFeeRules(...a),
  applyLateFees: (...a: unknown[]) => applyLateFees(...a),
  inviteCaretaker: (...a: unknown[]) => inviteCaretaker(...a),
  fetchStaff: (...a: unknown[]) => fetchStaff(...a),
  removeCaretaker: jest.fn(),
  addExpense: (...a: unknown[]) => addExpense(...a),
  deleteExpense: jest.fn(),
  fetchExpenses: (...a: unknown[]) => fetchExpenses(...a),
  fetchProfit: (...a: unknown[]) => fetchProfit(...a),
}));
jest.mock('@/lib/query', () => {
  const actual = jest.requireActual('@/lib/query');
  return { keys: actual.keys, queryClient: { invalidateQueries: jest.fn().mockResolvedValue(undefined) } };
});
jest.mock('@/lib/toast', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));
jest.mock('@/hooks/useToastOnError', () => ({ useToastOnError: jest.fn() }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));

const building: Building = {
  id: 'b1',
  owner_id: 'u1',
  name: 'Green PG',
  city: 'Pune',
  state: 'Maharashtra',
  address: null,
  billing_date: 5,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

jest.mock('@/providers/BuildingProvider', () => ({
  useBuilding: () => ({ building, isOwner: true, role: 'owner' }),
}));
jest.mock('@/providers/AuthProvider', () => ({
  useAuth: () => ({ user: { id: 'u1', email: 'owner@example.com' } }),
}));

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('caretaker route guard', () => {
  it('lets caretakers open day-to-day pages only', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { caretakerCanOpen } = require('@/components/ConsoleShell');
    expect(caretakerCanOpen('/beds')).toBe(true);
    expect(caretakerCanOpen('/tenant/new')).toBe(true);
    expect(caretakerCanOpen('/tenant/abc')).toBe(true);
    expect(caretakerCanOpen('/tickets')).toBe(true);
    expect(caretakerCanOpen('/bills')).toBe(false);
    expect(caretakerCanOpen('/expenses')).toBe(false);
    expect(caretakerCanOpen('/reports')).toBe(false);
    expect(caretakerCanOpen('/team')).toBe(false);
    expect(caretakerCanOpen('/more')).toBe(false);
    expect(caretakerCanOpen('/tenants-export')).toBe(false);
  });
});

describe('LateFeeSettings', () => {
  beforeEach(() => {
    updateLateFeeRules.mockReset().mockResolvedValue(building);
    applyLateFees.mockReset().mockResolvedValue(2);
  });

  it('turns on a flat late fee with a plain-language preview and applies it', async () => {
    const { LateFeeSettings } = await import('@/components/LateFeeSettings');
    wrap(<LateFeeSettings building={building} />);

    expect(screen.getByText(/Off\. Turn it on/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Charge late fee automatically'));
    fireEvent.change(screen.getByPlaceholderText('200'), { target: { value: '300' } });

    expect(screen.getByText('₹300 once if rent is unpaid 5 days after the 5th.')).toBeInTheDocument();
    expect(screen.getByText(/Rent due 5 Dec · still unpaid after 10 Dec/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save late fee rule' }));
    await waitFor(() =>
      expect(updateLateFeeRules).toHaveBeenCalledWith('b1', {
        enabled: true,
        type: 'flat',
        amount: 300,
        graceDays: 5,
        cap: null,
      }),
    );
    await waitFor(() => expect(applyLateFees).toHaveBeenCalledWith('b1'));
  });

  it('blocks saving without an amount', async () => {
    const { LateFeeSettings } = await import('@/components/LateFeeSettings');
    wrap(<LateFeeSettings building={building} />);
    fireEvent.click(screen.getByLabelText('Charge late fee automatically'));
    fireEvent.click(screen.getByRole('button', { name: 'Save late fee rule' }));
    expect(await screen.findByText('Enter the late fee amount.')).toBeInTheDocument();
    expect(updateLateFeeRules).not.toHaveBeenCalled();
  });
});

describe('Caretaker invite page', () => {
  beforeEach(() => {
    fetchStaff.mockReset().mockResolvedValue([]);
    inviteCaretaker.mockReset();
  });

  it('validates, invites and shows the WhatsApp next step', async () => {
    inviteCaretaker.mockResolvedValue({
      id: 's1',
      owner_id: 'u1',
      building_id: 'b1',
      email: 'ravi@example.com',
      full_name: 'Ravi',
      phone: '9876543210',
      role: 'caretaker',
      created_at: '2026-12-07T00:00:00Z',
    });
    const { default: TeamPage } = await import('../app/(console)/team/page');
    wrap(<TeamPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Give caretaker access' }));
    expect(await screen.findByText('Enter their name.')).toBeInTheDocument();
    expect(inviteCaretaker).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('Ravi Kumar'), { target: { value: 'Ravi' } });
    fireEvent.change(screen.getByPlaceholderText('ravi@gmail.com'), { target: { value: 'owner@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Give caretaker access' }));
    expect(await screen.findByText('That is your own email.')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('ravi@gmail.com'), { target: { value: 'ravi@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('10-digit number'), { target: { value: '98765 43210' } });
    fireEvent.click(screen.getByRole('button', { name: 'Give caretaker access' }));

    await waitFor(() =>
      expect(inviteCaretaker).toHaveBeenCalledWith({ buildingId: 'b1', email: 'ravi@example.com', fullName: 'Ravi', phone: '9876543210' }),
    );
    const wa = await screen.findByRole('link', { name: /Send on WhatsApp/ });
    expect(wa.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
  });

  it('rejects a 10-digit caretaker phone that the database will not accept', async () => {
    const { default: TeamPage } = await import('../app/(console)/team/page');
    wrap(<TeamPage />);

    fireEvent.change(screen.getByPlaceholderText('Ravi Kumar'), { target: { value: 'Ravi' } });
    fireEvent.change(screen.getByPlaceholderText('ravi@gmail.com'), { target: { value: 'ravi@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('10-digit number'), { target: { value: '1234567890' } });
    fireEvent.click(screen.getByRole('button', { name: 'Give caretaker access' }));

    expect(await screen.findByText('Enter a 10-digit mobile starting with 6–9 or leave it empty.')).toBeInTheDocument();
    expect(inviteCaretaker).not.toHaveBeenCalled();
  });
});

describe('Expenses page', () => {
  beforeEach(() => {
    fetchExpenses.mockReset().mockResolvedValue([]);
    fetchProfit.mockReset().mockResolvedValue([]);
    addExpense.mockReset();
  });

  it('saves an expense in one step with the chosen category', async () => {
    addExpense.mockResolvedValue({ id: 'e1', category: 'groceries', amount: 1200, spent_on: '2026-12-07' });
    const { default: ExpensesPage } = await import('../app/(console)/expenses/page');
    wrap(<ExpensesPage />);

    fireEvent.click(screen.getByRole('radio', { name: 'Grocery / food' }));
    fireEvent.click(screen.getByRole('button', { name: /Save grocery \/ food expense/ }));
    expect(await screen.findByText('Enter the amount spent.')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('e.g. 4500'), { target: { value: '1200' } });
    fireEvent.click(screen.getByRole('button', { name: /Save grocery \/ food expense/ }));
    await waitFor(() =>
      expect(addExpense).toHaveBeenCalledWith(expect.objectContaining({ buildingId: 'b1', category: 'groceries', amount: 1200 })),
    );
  });
});
