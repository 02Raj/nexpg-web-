import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RoomEditor } from '@/components/RoomEditor';
import type { OccupancyCell } from '@/types/database';

const renameRoom = jest.fn();
const setRoomBeds = jest.fn();
const deleteRoom = jest.fn();
jest.mock('@/api/nexpg', () => ({
  renameRoom: (...a: unknown[]) => renameRoom(...a),
  setRoomBeds: (...a: unknown[]) => setRoomBeds(...a),
  deleteRoom: (...a: unknown[]) => deleteRoom(...a),
}));
jest.mock('@/lib/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/lib/query', () => ({
  keys: { occupancy: (id: string) => ['occupancy', id], dashboard: (id: string) => ['dashboard', id] },
  queryClient: { invalidateQueries: jest.fn() },
}));

const bed = (id: string, room_id: string, room_name: string, status: 'empty' | 'occupied') =>
  ({ id, room_id, room_name, status, label: 'A' }) as unknown as OccupancyCell;

describe('RoomEditor', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renames a room and changes its beds', async () => {
    render(<RoomEditor buildingId="b" beds={[bed('1', 'r1', '1', 'empty'), bed('2', 'r1', '1', 'empty'), bed('3', 'r1', '1', 'empty')]} />);
    fireEvent.change(screen.getByLabelText('Room name for 1'), { target: { value: '101' } });
    fireEvent.change(screen.getByLabelText('Beds in 1'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(setRoomBeds).toHaveBeenCalledWith('r1', 2));
    expect(renameRoom).toHaveBeenCalledWith('r1', '101');
  });

  it('will not drop below the beds that have tenants, and hides Remove for them', () => {
    render(<RoomEditor buildingId="b" beds={[bed('1', 'r1', '101', 'occupied'), bed('2', 'r1', '101', 'occupied')]} />);
    fireEvent.change(screen.getByLabelText('Beds in 101'), { target: { value: '1' } });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByText(/2 tenants live here/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
  });

  it('removes an empty room after confirming', async () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    render(<RoomEditor buildingId="b" beds={[bed('1', 'r9', '999', 'empty')]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(deleteRoom).toHaveBeenCalledWith('r9'));
  });
});
