import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const addRoomWithBeds = jest.fn();
const replace = jest.fn();
let search = new URLSearchParams();

jest.mock('@/api/nexpg', () => ({ addRoomWithBeds: (...args: unknown[]) => addRoomWithBeds(...args) }));
jest.mock('@/providers/BuildingProvider', () => ({
  useBuilding: () => ({ building: { id: 'existing-pg' }, loading: false }),
}));
jest.mock('@/lib/query', () => ({
  keys: { occupancy: (id: string) => ['occupancy', id], dashboard: (id: string) => ['dashboard', id] },
  queryClient: { invalidateQueries: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('@/lib/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => search,
}));

describe('adding rooms to an existing PG', () => {
  beforeEach(() => {
    addRoomWithBeds.mockReset().mockResolvedValue('room-id');
    replace.mockReset();
  });

  async function openPage() {
    const { default: SetupRoomsPage } = await import('../app/(console)/setup/rooms/page');
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><SetupRoomsPage /></QueryClientProvider>);
  }

  it('adds a room to the selected PG and returns to add tenant', async () => {
    search = new URLSearchParams('buildingId=existing-pg&from=tenant');
    await openPage();

    expect(screen.getByRole('heading', { name: 'Add a room' })).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
    fireEvent.change(screen.getByPlaceholderText('101'), { target: { value: '102' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add room' }));
    await waitFor(() => expect(addRoomWithBeds).toHaveBeenCalledWith('existing-pg', '102', 2));
    // The dashboard counts beds too; leaving it stale showed "Add rooms" again after adding one.
    const { queryClient } = await import('@/lib/query');
    await waitFor(() => expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['dashboard', 'existing-pg'] }));
    fireEvent.click(await screen.findByRole('button', { name: 'Continue to add tenant →' }));
    expect(replace).toHaveBeenCalledWith('/tenant/new');
  });

  it('uses the selected PG when a room link has no buildingId', async () => {
    search = new URLSearchParams();
    await openPage();

    expect(replace).not.toHaveBeenCalled();
    fireEvent.change(screen.getByPlaceholderText('101'), { target: { value: '103' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add room' }));
    await waitFor(() => expect(addRoomWithBeds).toHaveBeenCalledWith('existing-pg', '103', 2));
  });
});
