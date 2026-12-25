import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FirstPropertyDialog } from '@/components/onboarding/FirstPropertyDialog';

const createBuilding = jest.fn();
const addRoomWithBeds = jest.fn();

jest.mock('@/api/nexpg', () => ({
  createBuilding: (...a: unknown[]) => createBuilding(...a),
  addRoomWithBeds: (...a: unknown[]) => addRoomWithBeds(...a),
}));
jest.mock('@/lib/supabase/client', () => ({
  getSupabase: () => ({ auth: { updateUser: jest.fn().mockResolvedValue({}) } }),
}));
jest.mock('@/lib/query', () => ({
  keys: { buildings: ['b'], occupancy: () => ['o'], dashboard: () => ['d'] },
  queryClient: { invalidateQueries: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('@/lib/toast', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));
jest.mock('@/lib/issue-log', () => ({ recordFlow: jest.fn(), setIssueContext: jest.fn() }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ replace: jest.fn(), push: jest.fn() }) }));
jest.mock('next/link', () => ({ children, href }: { children: React.ReactNode; href: string }) => (
  <a href={href}>{children}</a>
));
jest.mock('@/providers/BuildingProvider', () => ({ useBuilding: () => ({ selectBuilding: jest.fn() }) }));
jest.mock('@/providers/AuthProvider', () => ({
  useAuth: () => ({
    user: { email: 'owner@example.com', user_metadata: { full_name: 'Rahul Sharma', pg_name: 'Sunrise PG' } },
    signOut: jest.fn(),
  }),
}));

describe('FirstPropertyDialog', () => {
  beforeEach(() => {
    createBuilding.mockReset();
    addRoomWithBeds.mockReset();
  });

  it('greets the owner and prefills the PG name from signup', () => {
    render(<FirstPropertyDialog onFinished={jest.fn()} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Welcome, Rahul!/)).toBeInTheDocument();
    expect(screen.getByLabelText('PG / hostel name')).toHaveValue('Sunrise PG');
  });

  it('requires a city before saving, then creates the property and moves to rooms', async () => {
    createBuilding.mockResolvedValue({ id: 'b1' });
    render(<FirstPropertyDialog onFinished={jest.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /Add rooms/ }));
    expect(await screen.findByText('Pick or type your city.')).toBeInTheDocument();
    expect(createBuilding).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Pune' }));
    fireEvent.click(screen.getByRole('button', { name: /Add rooms/ }));

    await waitFor(() =>
      expect(createBuilding).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Sunrise PG', city: 'Pune', state: 'Maharashtra', billing_date: 5 }),
      ),
    );
    expect(await screen.findByText('Add all your rooms in one go')).toBeInTheDocument();
    expect(screen.getByText(/Rooms 101–105, 2 beds each/)).toBeInTheDocument();
  });

  it('bulk-creates numbered rooms', async () => {
    createBuilding.mockResolvedValue({ id: 'b1' });
    addRoomWithBeds.mockResolvedValue('r');
    render(<FirstPropertyDialog onFinished={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pune' }));
    fireEvent.click(screen.getByRole('button', { name: /Add rooms/ }));
    await screen.findByText('Add all your rooms in one go');

    fireEvent.change(screen.getByLabelText('Number of rooms'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: /Create 3 rooms/ }));

    await screen.findByRole('button', { name: 'Add my tenants' });
    expect(addRoomWithBeds.mock.calls.map((c) => c[1])).toEqual(['101', '102', '103']);
    expect(addRoomWithBeds).toHaveBeenCalledWith('b1', '101', 2);
  });
});
