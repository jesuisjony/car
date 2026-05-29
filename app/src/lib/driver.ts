import { useQuery } from '@tanstack/react-query';
import type {
  DriverDashboardResponse,
  ExternalReputationImportRequest,
  ExternalReputationImportSummary,
} from '@car/shared';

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
  bookedSeats?: number;
  pendingRequestCount?: number;
  pendingRequests?: {
    id: string;
    userId: string;
    passengerName: string;
    passengerInitials: string;
    seatsReserved: number;
    requestedAt: string;
  }[];
  totalAmount?: number;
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

export function useDriverDashboard(options?: { enabled?: boolean }) {
  return useQuery<DriverDashboardResponse>({
    queryKey: ['driver', 'dashboard'],
    queryFn: () => apiRequest('/driver/dashboard'),
    enabled: options?.enabled,
  });
}

export async function importExternalReputation(
  input: ExternalReputationImportRequest,
): Promise<{ summary: ExternalReputationImportSummary }> {
  return apiRequest('/driver/external-reputation/import', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function useDriverUpcoming() {
  return useQuery<{ items: DriverTripItem[]; total: number }>({
    queryKey: ['driver', 'upcoming'],
    queryFn: () => apiRequest('/driver/upcoming'),
  });
}

export function useDriverCompleted() {
  return useQuery<{ items: DriverTripItem[]; total: number }>({
    queryKey: ['driver', 'completed'],
    queryFn: () => apiRequest('/driver/completed'),
  });
}
