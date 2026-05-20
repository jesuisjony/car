import { useQuery } from '@tanstack/react-query';

import { apiRequest } from './api';

export type TripItem = {
  id: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  currency: string;
  driverId?: string;
  driverName?: string;
  driverInitials?: string;
  driverRating?: number;
  seats?: number;
  availableSeats?: number;
  date: string;
  status: 'upcoming' | 'active' | 'completed' | 'cancelled';
  conditions: string[];
  meetingPoint?: string;
  baggage?: string;
};

export function useTripsHistory(options?: { enabled?: boolean }) {
  return useQuery<{ items: TripItem[]; total: number }>({
    queryKey: ['trips', 'history'],
    queryFn: () => apiRequest('/trips/history'),
    enabled: options?.enabled,
  });
}

export function useTripsUpcoming(options?: { enabled?: boolean }) {
  return useQuery<{ items: TripItem[]; total: number }>({
    queryKey: ['trips', 'upcoming'],
    queryFn: () => apiRequest('/trips/upcoming'),
    enabled: options?.enabled,
  });
}

export function useActiveTrip() {
  return useQuery<{ trip: TripItem }>({
    queryKey: ['trips', 'active'],
    queryFn: () => apiRequest('/trips/active'),
  });
}

export function useTrip(tripId: string) {
  return useQuery<{ trip: TripItem }>({
    queryKey: ['trips', tripId],
    queryFn: () => apiRequest(`/trips/${tripId}`),
    enabled: Boolean(tripId),
  });
}
