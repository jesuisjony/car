import { useQuery } from '@tanstack/react-query';
import type { LuggageCapacity, UserRatingSummary, TripParticipantRole } from '@car/shared';

import { apiRequest } from './api';

export type DriverPreferences = {
  defaultLuggageCapacity: LuggageCapacity;
  updatedAt: string;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phone: string | null;
  initials: string;
  location: string | null;
  rating: number;
  tripCount: number;
  bio: string | null;
  role: 'driver' | 'passenger' | 'both';
  vehicle?: {
    brand: string;
    model: string;
    year: number;
  } | null;
  driverPreferences: DriverPreferences | null;
};

export type UserReviewPreview = {
  id: string;
  authorUserId: string;
  authorName: string;
  authorInitials: string;
  authorRole: TripParticipantRole;
  subjectRole: TripParticipantRole;
  score: number;
  comment: string | null;
  createdAt: string;
};

export function getFirstName(name: string | null | undefined): string | null {
  const firstName = name?.trim().split(/\s+/)[0];
  return firstName && firstName.length > 0 ? firstName : null;
}

export type VerificationItem = {
  label: string;
  done: boolean;
};

export const defaultVerificationItems: VerificationItem[] = [
  { label: 'Identidad validada', done: false },
  { label: 'Teléfono verificado', done: false },
  { label: 'Licencia de conducir', done: false },
  { label: 'Vehículo verificado', done: false },
  { label: 'Antecedentes penales', done: false },
];

export function getVisibleVerificationItems(
  verifications: VerificationItem[] | null | undefined,
): VerificationItem[] {
  return verifications && verifications.length > 0 ? verifications : defaultVerificationItems;
}

export function useCurrentUser(options?: { enabled?: boolean }) {
  return useQuery<{ user: UserProfile }>({
    queryKey: ['users', 'me'],
    queryFn: () => apiRequest('/users/me'),
    enabled: options?.enabled,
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

export function useUserRatingSummary(userId: string) {
  return useQuery<UserRatingSummary>({
    queryKey: ['users', userId, 'rating-summary'],
    queryFn: () => apiRequest(`/users/${userId}/rating-summary`),
    enabled: Boolean(userId),
  });
}

export function useUserReviews(userId: string, limit = 3) {
  return useQuery<{ reviews: UserReviewPreview[] }>({
    queryKey: ['users', userId, 'reviews', limit],
    queryFn: () => apiRequest(`/users/${userId}/reviews?limit=${limit}`),
    enabled: Boolean(userId),
  });
}
