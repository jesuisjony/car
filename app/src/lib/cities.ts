import { useQuery } from '@tanstack/react-query';

import { apiRequest } from './api';

export type CitySearchItem = {
  id: string;
  name: string;
  admin1Name: string | null;
  countryCode: string;
  population: number | null;
  latitude: number;
  longitude: number;
};

export type CitySearchResponse = {
  items: CitySearchItem[];
  total: number;
};

export function useCitySearch(query: string, options?: { limit?: number; enabled?: boolean }) {
  const trimmedQuery = query.trim();
  const limit = options?.limit ?? 8;

  return useQuery<CitySearchResponse>({
    queryKey: ['cities', 'search', trimmedQuery, limit],
    queryFn: async () => {
      const searchParams = new URLSearchParams({
        q: trimmedQuery,
        limit: String(limit),
      });

      return apiRequest<CitySearchResponse>(`/cities/search?${searchParams.toString()}`);
    },
    enabled: (options?.enabled ?? true) && trimmedQuery.length >= 2,
  });
}
