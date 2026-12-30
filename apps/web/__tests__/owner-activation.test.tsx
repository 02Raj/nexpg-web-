import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { OnboardingRedirect } from '@/components/OnboardingRedirect';
import { NoBuilding } from '@/components/NoBuilding';
import AddManyTenantsPage from '../app/(console)/tenant/many/page';
import { todayIST } from '@/lib/format';

const addTenant = jest.fn();
const generateInvoices = jest.fn();
const fetchOccupancy = jest.fn();
const push = jest.fn();
let ctx: Record<string, unknown> = {};

jest.mock('@/api/nexpg', () => ({
  addTenant: (...a: unknown[]) => addTenant(...a),
  generateInvoices: (...a: unknown[]) => generateInvoices(...a),
  fetchOccupancy: (...a: unknown[]) => fetchOccupancy(...a),
  fetchMySetupHelp: () => Promise.resolve({ phone: null, requestedAt: null }),
  requestSetupHelp: jest.fn(),
}));
jest.mock('@/providers/BuildingProvider', () => ({ useBuilding: () => ctx }));
jest.mock('@/providers/AuthProvider', () => ({ useAuth: () => ({ user: { id: 'u', email: 'owner@example.com' } }) }));
jest.mock('@/components/onboarding/FirstPropertyDialog', () => ({ FirstPropertyDialog: () => <div>create your PG</div> }));
jest.mock('@/lib/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: jest.fn() }), usePathname: () => '/dashboard' }));

const bed = (id: string, label: string) => ({ id, label, room_name: '101', status: 'empty', tenant: null });

describe('owner with a failed PG request', () => {
  it('is never asked to create the PG again', () => {
    ctx = { buildings: [], loading: false, loadFailed: true };
    render(<OnboardingRedirect />);
    expect(screen.queryByText('create your PG')).not.toBeInTheDocument();
  });
  it('gets a retry instead of "Add your first PG"', () => {
    const retry = jest.fn();
    ctx = { loadFailed: true, retry };
    render(<NoBuilding />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
    expect(screen.queryByText('Add your first PG')).not.toBeInTheDocument();
  });
  it('still onboards an owner who really has no PG', () => {
    ctx = { buildings: [], loading: false, loadFailed: false };
    render(<OnboardingRedirect />);
    expect(screen.getByText('create your PG')).toBeInTheDocument();
  });
});

describe('adding many tenants', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    ctx = { building: { id: 'b1', name: 'Sunrise' }, loading: false, isOwner: true };
    fetchOccupancy.mockResolvedValue([bed('x', 'A'), bed('y', 'B'), bed('z', 'C')]);
  });
  const open = async () => {
    render(<QueryClientProvider client={new QueryClient()}><AddManyTenantsPage /></QueryClientProvider>);
    await screen.findByLabelText('Full name, bed 101 · A');
  };
  const fill = (l: string, name: string, phone: string) => {
    fireEvent.change(screen.getByLabelText(`Full name, bed 101 · ${l}`), { target: { value: name } });
    fireEvent.change(screen.getByLabelText(`Mobile, bed 101 · ${l}`), { target: { value: phone } });
  };

  it('saves filled rows with full-month rent, keeps a failed row, then offers bills', async () => {
    addTenant.mockImplementation(({ bedId }: { bedId: string }) =>
      bedId === 'y' ? Promise.reject(new Error('This bed is already occupied')) : Promise.resolve('t'));
    await open();
    fireEvent.change(screen.getByLabelText(/Same rent for everyone/), { target: { value: '8000' } });
    fill('A', 'Rahul Sharma', '+91 98765 43210');
    fill('B', 'Aman Verma', '9876543211');
    fireEvent.click(screen.getByRole('button', { name: 'Save 2 tenants' }));

    expect(await screen.findByText(/1 tenant added/)).toBeInTheDocument();
    expect(addTenant).toHaveBeenCalledTimes(2);
    expect(addTenant).toHaveBeenCalledWith({
      bedId: 'x', fullName: 'Rahul Sharma', phone: '9876543210', monthlyRent: 8000, securityAmount: 0,
      joinDate: `${todayIST().slice(0, 7)}-01`,
    });
    expect(screen.getByRole('alert')).toHaveTextContent('already occupied');
    expect(screen.getByLabelText('Full name, bed 101 · B')).toHaveValue('Aman Verma');

    generateInvoices.mockResolvedValue(1);
    await waitFor(() => expect(screen.getByRole('button', { name: /Create this month/ })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: /Create this month/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/bills'));
    expect(generateInvoices).toHaveBeenCalledWith('b1');
  });

  it('saves nothing while a started row is incomplete', async () => {
    await open();
    fill('A', 'Rahul Sharma', '123');
    fireEvent.click(screen.getByRole('button', { name: 'Save 1 tenant' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('valid 10-digit mobile');
    expect(addTenant).not.toHaveBeenCalled();
  });
});
