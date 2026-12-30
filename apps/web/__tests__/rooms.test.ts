import { floorRoomNames, roomsFromBeds } from '@/lib/rooms';
import type { OccupancyCell } from '@/types/database';

describe('floorRoomNames', () => {
  it('numbers rooms floor by floor', () => {
    expect(floorRoomNames(1, 3, 6)).toEqual([
      '101', '102', '103', '104', '105', '106',
      '201', '202', '203', '204', '205', '206',
      '301', '302', '303', '304', '305', '306',
    ]);
  });
  it('calls the ground floor G', () => expect(floorRoomNames(0, 1, 2)).toEqual(['G01', 'G02', '101', '102']));
  it('handles 10+ rooms and floors', () => expect(floorRoomNames(10, 10, 12).slice(-2)).toEqual(['1011', '1012']));
  it.each([
    [2, 1, 3],
    [1, 2, 0],
    [1, 2, Number.NaN],
    [-1, 1, 2],
  ])('returns nothing for %s..%s × %s', (a, b, c) => expect(floorRoomNames(a, b, c)).toEqual([]));
});

describe('roomsFromBeds', () => {
  const bed = (room_id: string, room_name: string, status: 'empty' | 'occupied') =>
    ({ id: `${room_id}-${Math.random()}`, room_id, room_name, status, label: 'A' }) as unknown as OccupancyCell;
  it('counts beds and occupied beds per room in order', () => {
    expect(roomsFromBeds([bed('r1', '101', 'occupied'), bed('r1', '101', 'empty'), bed('r2', '102', 'empty')])).toEqual([
      { id: 'r1', name: '101', beds: 2, occupied: 1 },
      { id: 'r2', name: '102', beds: 1, occupied: 0 },
    ]);
  });
});
