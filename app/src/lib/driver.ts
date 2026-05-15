import { useQuery } from '@tanstack/react-query';

import { apiRequest } from './api';

export type DriverStats = {
  weeklyEarnings: number;
  weeklyChangePercent: number;
  weeklyTrips: number;
  co2SavedKg: number;
};

export type DriverTripItem = {
  id: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  currency: string;
  seats: number;
  availableSeats: number;
  date: string;
  conditions: string[];
  status: string;
};

export function useDriverStats() {
  return useQuery<{ stats: DriverStats }>({
    queryKey: ['driver', 'stats'],
    queryFn: () => apiRequest('/driver/stats'),
  });
}

export function useDriverUpcoming() {
  return useQuery<{ items: DriverTripItem[]; total: number }>({
    queryKey: ['driver', 'upcoming'],
    queryFn: () => apiRequest('/driver/upcoming'),
  });
}
