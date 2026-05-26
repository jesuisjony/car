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
  pendingPassengerReview?: boolean;
};

export type TripAddressSearchItem = {
  providerId: string;
  label: string;
  displayName: string;
  latitude: number;
  longitude: number;
  streetName: string | null;
  houseNumber: string | null;
  cityName: string | null;
  state: string | null;
  countryCode: string | null;
};

export type TripAddressSearchResponse = {
  items: TripAddressSearchItem[];
  total: number;
};

export function formatTripCityName(value: string): string {
  return value.split(',')[0]?.trim() || value;
}

export function formatTripRouteCities(trip: Pick<TripItem, 'origin' | 'destination'>): string {
  return `${formatTripCityName(trip.origin)} → ${formatTripCityName(trip.destination)}`;
}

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

export function useTripDropoffAddressSearch(
  destinationCityId: string | undefined,
  query: string,
  options?: { fallbackCity?: string; limit?: number; enabled?: boolean },
) {
  const trimmedQuery = query.trim();
  const limit = options?.limit ?? 8;

  return useQuery<TripAddressSearchResponse>({
    queryKey: [
      'trips',
      'dropoff-address',
      destinationCityId,
      options?.fallbackCity,
      trimmedQuery,
      limit,
    ],
    queryFn: async () => {
      const searchParams = new URLSearchParams({
        q: trimmedQuery,
        limit: String(limit),
      });

      if (destinationCityId) {
        searchParams.set('destinationCityId', destinationCityId);
      }

      if (options?.fallbackCity?.trim()) {
        searchParams.set('city', options.fallbackCity.trim());
      }

      return apiRequest<TripAddressSearchResponse>(
        `/trips/dropoff-address/search?${searchParams.toString()}`,
      );
    },
    enabled:
      (options?.enabled ?? true) &&
      (Boolean(destinationCityId) || Boolean(options?.fallbackCity?.trim())) &&
      trimmedQuery.length >= 3,
  });
}
