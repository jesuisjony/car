import { useQuery } from '@tanstack/react-query';

import type { NearbyRidesResponse } from '@car/shared';

import { apiRequest } from './api';

export function useNearbyRides(params?: {
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
  enabled?: boolean;
}): ReturnType<typeof useQuery<NearbyRidesResponse>> {
  const latitude = params?.latitude ?? -32.9442;
  const longitude = params?.longitude ?? -60.6505;
  const radiusMeters = params?.radiusMeters ?? 50_000;
  const enabled = params?.enabled ?? true;

  return useQuery({
    queryKey: ['rides', 'nearby', latitude, longitude, radiusMeters],
    queryFn: async () =>
      apiRequest<NearbyRidesResponse>(
        `/rides/nearby?latitude=${latitude}&longitude=${longitude}&radiusMeters=${radiusMeters}`,
      ),
    enabled,
  });
}
