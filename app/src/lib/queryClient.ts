import { QueryClient } from '@tanstack/react-query';

export const queryStaleTimes = {
  default: 30_000,
  userProfile: 5 * 60_000,
  userDetails: 5 * 60_000,
  nearbyTrips: 2 * 60_000,
} as const;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: queryStaleTimes.default,
      gcTime: 15 * 60_000,
      retry: 1,
    },
  },
});
