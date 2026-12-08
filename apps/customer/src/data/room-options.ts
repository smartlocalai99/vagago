import type { RoomOption, Stay } from '@/types';

export type { RoomOption };

export function getRoomOptions(stay: Stay): RoomOption[] {
  return stay.rooms;
}

export const roomsCapacity = (rooms: RoomOption[]) => rooms.reduce((sum, room) => sum + room.capacity, 0);
export const roomsRate = (rooms: RoomOption[]) => rooms.reduce((sum, room) => sum + room.nightlyRate, 0);
// The struck-out price for several rooms: each room's own compare-at price, or its price when it has none.
export const roomsCompareAt = (rooms: RoomOption[]) => {
  const total = rooms.reduce((sum, room) => sum + (room.compareAtRate ?? room.nightlyRate), 0);
  return total > roomsRate(rooms) ? total : undefined;
};

// The cheapest set of rooms that fits everyone (fewer rooms win a tie).
// Stays list a handful of rooms, so checking every combination is instant.
export function suggestRooms(options: RoomOption[], guests: number): string[] {
  const rooms = options.slice(0, 10);
  let best: RoomOption[] | null = null;
  for (let mask = 1; mask < 1 << rooms.length; mask += 1) {
    const set = rooms.filter((_, index) => mask & (1 << index));
    if (roomsCapacity(set) < guests) continue;
    if (!best || roomsRate(set) < roomsRate(best) || (roomsRate(set) === roomsRate(best) && set.length < best.length)) best = set;
  }
  return (best ?? rooms).map((room) => room.id);
}

// Rooms chosen in the draft, in the order the stay lists them.
export function pickedRooms(stay: Stay, ids: string[]): RoomOption[] {
  return stay.rooms.filter((room) => ids.includes(room.id));
}
