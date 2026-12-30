import type { OccupancyCell } from '@/types/database';

/**
 * Room numbers floor by floor, the way PGs paint them on doors: floors 1–3 with 6 rooms each give
 * 101–106, 201–206, 301–306. Floor 0 is the ground floor: G01, G02…
 */
export function floorRoomNames(firstFloor: number, lastFloor: number, roomsPerFloor: number): string[] {
  const names: string[] = [];
  if (!Number.isInteger(firstFloor) || !Number.isInteger(lastFloor) || !Number.isInteger(roomsPerFloor)) return names;
  if (firstFloor < 0 || lastFloor < firstFloor || lastFloor > 30 || roomsPerFloor < 1 || roomsPerFloor > 50) return names;
  for (let floor = firstFloor; floor <= lastFloor; floor += 1) {
    for (let n = 1; n <= roomsPerFloor; n += 1) {
      const num = String(n).padStart(2, '0');
      names.push(floor === 0 ? `G${num}` : `${floor}${num}`);
    }
  }
  return names;
}

export type RoomSummary = { id: string; name: string; beds: number; occupied: number };

/** One row per room from the bed map, in the order the owner added them. */
export function roomsFromBeds(beds: OccupancyCell[]): RoomSummary[] {
  const rooms = new Map<string, RoomSummary>();
  for (const bed of beds) {
    const room = rooms.get(bed.room_id) ?? { id: bed.room_id, name: bed.room_name, beds: 0, occupied: 0 };
    room.beds += 1;
    if (bed.status === 'occupied') room.occupied += 1;
    rooms.set(bed.room_id, room);
  }
  return [...rooms.values()];
}
