import { useQuery } from '@tanstack/react-query';

import type {
  BusCheckoutRequest,
  BusPriceReferenceResponse,
  BusTripDetail,
  BusTripSummary,
} from '@car/shared';

import { apiRequest } from './api';

export function useBusTrips(input: {
  origin: string;
  destination: string;
  date?: string;
  enabled?: boolean;
}) {
  return useQuery<{
    items: BusTripSummary[];
    total: number;
    enabled: boolean;
  }>({
    queryKey: ['bus', 'trips', input.origin, input.destination, input.date],
    queryFn: () => {
      const searchParams = new URLSearchParams();

      if (input.origin.trim()) {
        searchParams.set('origin', input.origin.trim());
      }

      if (input.destination.trim()) {
        searchParams.set('destination', input.destination.trim());
      }

      if (input.date?.trim()) {
        searchParams.set('date', input.date.trim());
      }

      const search = searchParams.toString();

      return apiRequest(search ? `/bus/trips?${search}` : '/bus/trips');
    },
    enabled: input.enabled,
  });
}

export function useBusTrip(tripId: string | null | undefined) {
  return useQuery<{
    trip: BusTripDetail;
  }>({
    queryKey: ['bus', 'trips', tripId],
    queryFn: () => apiRequest(`/bus/trips/${tripId}`),
    enabled: Boolean(tripId),
  });
}

export function useBusPriceReference(input: {
  origin: string;
  destination: string;
  date: string;
  enabled?: boolean;
}) {
  return useQuery<BusPriceReferenceResponse>({
    queryKey: ['bus', 'price-reference', input.origin, input.destination, input.date],
    queryFn: () => {
      const searchParams = new URLSearchParams();

      if (input.origin.trim()) {
        searchParams.set('origin', input.origin.trim());
      }

      if (input.destination.trim()) {
        searchParams.set('destination', input.destination.trim());
      }

      if (input.date.trim()) {
        searchParams.set('date', input.date.trim());
      }

      const search = searchParams.toString();

      return apiRequest(search ? `/bus/price-reference?${search}` : '/bus/price-reference');
    },
    enabled: input.enabled,
  });
}

export function createBusCheckout(input: BusCheckoutRequest) {
  return apiRequest<{
    booking: {
      id: string;
      status: 'confirmed';
      provider: 'demo';
      tripId: string;
      seatNumbers: string[];
      seatNumber: string;
      seatType: string;
      passengerNames: string[];
      passengerName: string;
      passengers: BusCheckoutRequest['passengers'][number]['passenger'][];
      passenger: BusCheckoutRequest['passengers'][number]['passenger'];
      paymentMethod: string;
      totalArsCents: number;
    };
  }>('/bus/checkout', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
