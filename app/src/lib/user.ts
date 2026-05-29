import { useQuery } from '@tanstack/react-query';
import type {
  LuggageCapacity,
  TripPreferences,
  UserRatingSummary,
  TripParticipantRole,
} from '@car/shared';

import { apiRequest } from './api';
import { queryClient, queryStaleTimes } from './queryClient';
import { tDynamic } from '../i18n';

export type DriverPreferences = {
  defaultLuggageCapacity: LuggageCapacity;
  defaultTripPreferences: TripPreferences;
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
  preferredLanguage?: string | null;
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
  source?: 'internal' | 'external';
  sourceLabel?: string | null;
};

export type CurrentUserProfileResponse = {
  user: UserProfile;
  verifications: VerificationItem[];
  ratingSummary: UserRatingSummary;
  reviews: UserReviewPreview[];
};

export function getFirstName(name: string | null | undefined): string | null {
  const firstName = name?.trim().split(/\s+/)[0];
  return firstName && firstName.length > 0 ? firstName : null;
}

export type VerificationItem = {
  key?: 'identity' | 'phone' | 'driver_license' | 'vehicle' | 'background_check';
  i18nKey?: string;
  label: string;
  done: boolean;
};

export const defaultVerificationItems: VerificationItem[] = [
  {
    key: 'identity',
    i18nKey: 'verification.items.identityValidated',
    label: tDynamic('verification.items.identityValidated'),
    done: false,
  },
  {
    key: 'phone',
    i18nKey: 'verification.items.phoneVerified',
    label: tDynamic('verification.items.phoneVerified'),
    done: false,
  },
  {
    key: 'driver_license',
    i18nKey: 'verification.items.driverLicense',
    label: tDynamic('verification.items.driverLicense'),
    done: false,
  },
  {
    key: 'vehicle',
    i18nKey: 'verification.items.vehicleVerified',
    label: tDynamic('verification.items.vehicleVerified'),
    done: false,
  },
  {
    key: 'background_check',
    i18nKey: 'verification.items.backgroundCheck',
    label: tDynamic('verification.items.backgroundCheck'),
    done: false,
  },
];

export function getVerificationItemLabel(item: VerificationItem): string {
  return item.i18nKey ? tDynamic(item.i18nKey) : item.label;
}

export function getVisibleVerificationItems(
  verifications: VerificationItem[] | null | undefined,
): VerificationItem[] {
  return verifications && verifications.length > 0 ? verifications : defaultVerificationItems;
}

const currentUserQueryKey = ['users', 'me'] as const;

function seedProfileDetailsFromCurrentUserResponse(payload: CurrentUserProfileResponse): void {
  const userId = payload.user.id;

  queryClient.setQueryData(['users', userId], { user: payload.user });
  queryClient.setQueryData(['users', userId, 'verifications'], {
    verifications: payload.verifications,
  });
  queryClient.setQueryData(['users', userId, 'rating-summary'], payload.ratingSummary);
  queryClient.setQueryData(['users', userId, 'reviews', 3], {
    reviews: payload.reviews,
  });
}

async function fetchCurrentUserProfile(): Promise<CurrentUserProfileResponse> {
  const payload = await apiRequest<CurrentUserProfileResponse>('/users/me');
  seedProfileDetailsFromCurrentUserResponse(payload);
  return payload;
}

export function useCurrentUser(options?: { enabled?: boolean }) {
  return useQuery<CurrentUserProfileResponse>({
    queryKey: currentUserQueryKey,
    queryFn: fetchCurrentUserProfile,
    enabled: options?.enabled,
    staleTime: queryStaleTimes.userProfile,
  });
}

export function useUser(userId: string) {
  return useQuery<{ user: UserProfile }>({
    queryKey: ['users', userId],
    queryFn: () => apiRequest(`/users/${userId}`),
    enabled: Boolean(userId),
    staleTime: queryStaleTimes.userProfile,
  });
}

export function useUserVerifications(userId: string) {
  return useQuery<{ verifications: VerificationItem[] }>({
    queryKey: ['users', userId, 'verifications'],
    queryFn: () => apiRequest(`/users/${userId}/verifications`),
    enabled: Boolean(userId),
    staleTime: queryStaleTimes.userDetails,
  });
}

export function useUserRatingSummary(userId: string) {
  return useQuery<UserRatingSummary>({
    queryKey: ['users', userId, 'rating-summary'],
    queryFn: () => apiRequest(`/users/${userId}/rating-summary`),
    enabled: Boolean(userId),
    staleTime: queryStaleTimes.userDetails,
  });
}

export function useUserReviews(userId: string, limit = 3) {
  return useQuery<{ reviews: UserReviewPreview[] }>({
    queryKey: ['users', userId, 'reviews', limit],
    queryFn: () => apiRequest(`/users/${userId}/reviews?limit=${limit}`),
    enabled: Boolean(userId),
    staleTime: queryStaleTimes.userDetails,
  });
}

export async function prefetchUserProfileDetails(userId: string, reviewLimit = 3): Promise<void> {
  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: ['users', userId, 'verifications'],
      queryFn: () => apiRequest(`/users/${userId}/verifications`),
      staleTime: queryStaleTimes.userDetails,
    }),
    queryClient.prefetchQuery({
      queryKey: ['users', userId, 'rating-summary'],
      queryFn: () => apiRequest(`/users/${userId}/rating-summary`),
      staleTime: queryStaleTimes.userDetails,
    }),
    queryClient.prefetchQuery({
      queryKey: ['users', userId, 'reviews', reviewLimit],
      queryFn: () => apiRequest(`/users/${userId}/reviews?limit=${reviewLimit}`),
      staleTime: queryStaleTimes.userDetails,
    }),
  ]);
}

export async function prefetchCurrentUser(): Promise<void> {
  await queryClient.prefetchQuery({
    queryKey: currentUserQueryKey,
    queryFn: fetchCurrentUserProfile,
    staleTime: queryStaleTimes.userProfile,
  });
}
