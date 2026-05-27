import { useQuery } from '@tanstack/react-query';

import type { NearbyRidesResponse, RidePublishInput } from '@car/shared';

import { apiRequest } from './api';
import { queryClient, queryStaleTimes } from './queryClient';

export const defaultNearbyRidesSearch = {
  latitude: -34.6037,
  longitude: -58.3816,
  radiusMeters: 50_000,
} as const;

function buildNearbyRidesQueryKey(params: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
}) {
  return ['rides', 'nearby', params.latitude, params.longitude, params.radiusMeters] as const;
}

function fetchNearbyRides(params: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
}): Promise<NearbyRidesResponse> {
  return apiRequest<NearbyRidesResponse>(
    `/rides/nearby?latitude=${params.latitude}&longitude=${params.longitude}&radiusMeters=${params.radiusMeters}`,
  );
}

export type RidePublishResponse = {
  ride: {
    id: string;
    originCity: string;
    destinationCity: string;
    departureAt: string;
    availableSeats: number;
    seatPriceArsCents: number;
  };
  coordinationLink: string;
};

export function createRide(input: RidePublishInput): Promise<RidePublishResponse> {
  return apiRequest<RidePublishResponse>('/rides', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function useNearbyRides(params?: {
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
  enabled?: boolean;
}): ReturnType<typeof useQuery<NearbyRidesResponse>> {
  const latitude = params?.latitude ?? defaultNearbyRidesSearch.latitude;
  const longitude = params?.longitude ?? defaultNearbyRidesSearch.longitude;
  const radiusMeters = params?.radiusMeters ?? defaultNearbyRidesSearch.radiusMeters;
  const enabled = params?.enabled ?? true;

  return useQuery({
    queryKey: buildNearbyRidesQueryKey({ latitude, longitude, radiusMeters }),
    queryFn: () => fetchNearbyRides({ latitude, longitude, radiusMeters }),
    enabled,
    staleTime: queryStaleTimes.nearbyRides,
  });
}

export async function prefetchNearbyRides(params?: {
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
}): Promise<void> {
  const search = {
    latitude: params?.latitude ?? defaultNearbyRidesSearch.latitude,
    longitude: params?.longitude ?? defaultNearbyRidesSearch.longitude,
    radiusMeters: params?.radiusMeters ?? defaultNearbyRidesSearch.radiusMeters,
  };

  await queryClient.prefetchQuery({
    queryKey: buildNearbyRidesQueryKey(search),
    queryFn: () => fetchNearbyRides(search),
    staleTime: queryStaleTimes.nearbyRides,
  });
}
