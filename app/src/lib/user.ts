import { useQuery } from '@tanstack/react-query';
import type { LuggageCapacity } from '@car/shared';

import { apiRequest } from './api';

export type DriverPreferences = {
  defaultLuggageCapacity: LuggageCapacity;
  updatedAt: string;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  initials: string;
  location: string;
  rating: number;
  tripCount: number;
  bio: string;
  role: 'driver' | 'passenger' | 'both';
  vehicle?: {
    brand: string;
    model: string;
    year: number;
  };
  driverPreferences: DriverPreferences | null;
};

export type VerificationItem = {
  label: string;
  done: boolean;
};

export function useCurrentUser() {
  return useQuery<{ user: UserProfile }>({
    queryKey: ['users', 'me'],
    queryFn: () => apiRequest('/users/me'),
  });
}

export function useUser(userId: string) {
  return useQuery<{ user: UserProfile }>({
    queryKey: ['users', userId],
    queryFn: () => apiRequest(`/users/${userId}`),
    enabled: Boolean(userId),
  });
}

export function useUserVerifications(userId: string) {
  return useQuery<{ verifications: VerificationItem[] }>({
    queryKey: ['users', userId, 'verifications'],
    queryFn: () => apiRequest(`/users/${userId}/verifications`),
    enabled: Boolean(userId),
  });
}
