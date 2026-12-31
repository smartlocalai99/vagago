// Vehicles for the Rides tab.
//
// SAMPLE DATA: these vehicles and fares are placeholders to design the Rides tab with.
// Replace `vehicles` with rows from Supabase once ride partners are onboarded; the screen only
// depends on the types below.
import type { IconName } from '@/components/icon';
import type { Coordinates } from '@/types';

export type RideMode = 'ride' | 'rent';

export type Vehicle = {
  id: string;
  mode: RideMode;
  name: string;
  line: string;
  seats: number;
  icon: IconName;
  // Rides: a fixed start plus a rate per km. Rentals: one price per day.
  baseFare: number;
  perKm: number;
  perDay: number;
  // Minutes for the vehicle to reach you.
  etaMinutes: number;
};

export const vehicles: Vehicle[] = [
  { id: 'auto', mode: 'ride', name: 'Auto', line: 'Quick trips around town', seats: 3, icon: 'auto', baseFare: 30, perKm: 18, perDay: 0, etaMinutes: 5 },
  { id: 'cab', mode: 'ride', name: 'Cab', line: 'Comfortable hatchback or sedan', seats: 4, icon: 'car', baseFare: 60, perKm: 22, perDay: 0, etaMinutes: 8 },
  { id: 'suv', mode: 'ride', name: 'SUV', line: 'Room for families and luggage', seats: 7, icon: 'car', baseFare: 100, perKm: 28, perDay: 0, etaMinutes: 12 },
  { id: 'jeep', mode: 'ride', name: 'Off-road jeep', line: 'For hilltop tracks like Kurisumala', seats: 6, icon: 'jeep', baseFare: 150, perKm: 32, perDay: 0, etaMinutes: 15 },
  { id: 'scooter', mode: 'rent', name: 'Scooter', line: 'Self-drive, helmet included', seats: 2, icon: 'bike', baseFare: 0, perKm: 0, perDay: 500, etaMinutes: 20 },
  { id: 'motorbike', mode: 'rent', name: 'Motorbike', line: 'Self-drive, for the hill roads', seats: 2, icon: 'bike', baseFare: 0, perKm: 0, perDay: 900, etaMinutes: 20 },
  { id: 'jeep-day', mode: 'rent', name: 'Jeep with driver', line: 'Full-day sightseeing tour', seats: 6, icon: 'jeep', baseFare: 0, perKm: 0, perDay: 2500, etaMinutes: 30 },
];

// Fares are estimated from the middle of Vagamon town.
export const pickupPoint: Coordinates = { latitude: 9.6862, longitude: 76.9054 };

// A fare rounded to the nearest ₹10.
export const rideFare = (vehicle: Vehicle, km: number) => Math.round((vehicle.baseFare + vehicle.perKm * km) / 10) * 10;
