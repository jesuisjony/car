import { useQuery } from '@tanstack/react-query';

import type {
  CarCatalogMakeListResponse,
  CarCatalogModelListResponse,
  CarCatalogModelYearListResponse,
} from '@car/shared';

import { apiRequest } from './api';

export function useCarMakes(): ReturnType<typeof useQuery<CarCatalogMakeListResponse>> {
  return useQuery({
    queryKey: ['car-catalog', 'makes'],
    queryFn: async () => await apiRequest<CarCatalogMakeListResponse>('/car-catalog/makes'),
  });
}

export function useCarModels(
  params: {
    makeId?: string;
    make?: string;
  } = {},
): ReturnType<typeof useQuery<CarCatalogModelListResponse>> {
  const makeId = params.makeId?.trim();
  const make = params.make?.trim();
  const search = new URLSearchParams();

  if (makeId) {
    search.set('makeId', makeId);
  } else if (make) {
    search.set('make', make);
  }

  const queryPath = `/car-catalog/models?${search.toString()}`;

  return useQuery({
    queryKey: ['car-catalog', 'models', makeId ?? null, make ?? null],
    queryFn: async () => await apiRequest<CarCatalogModelListResponse>(queryPath),
    enabled: search.size > 0,
  });
}

export function useCarModelYears(
  modelId?: string,
): ReturnType<typeof useQuery<CarCatalogModelYearListResponse>> {
  const normalizedModelId = modelId?.trim();

  return useQuery({
    queryKey: ['car-catalog', 'model-years', normalizedModelId ?? null],
    queryFn: async () =>
      await apiRequest<CarCatalogModelYearListResponse>(
        `/car-catalog/models/${normalizedModelId ?? ''}/years`,
      ),
    enabled: !!normalizedModelId,
  });
}
