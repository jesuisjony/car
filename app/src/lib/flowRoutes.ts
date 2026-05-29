import type { Href } from 'expo-router';

const ONBOARDING_STEP_TO_ROUTE: Record<string, Href<string>> = {
  'license-argentina': '/onboarding/license-argentina',
  'license-document': '/onboarding/license-document',
  'id-country': '/onboarding/id-country',
  'id-document-type': '/onboarding/id-document-type',
  'id-front': '/onboarding/id-front',
  'id-back': '/onboarding/id-back',
  'id-selfie': '/onboarding/id-selfie',
};

const OFFER_STEP_TO_ROUTE: Record<string, Href<string>> = {
  'license-front': '/offer/license-front',
  'license-back': '/offer/license-back',
  'background-check': '/offer/background-check',
  'vehicle-brand': '/offer/vehicle-brand',
  'vehicle-model': '/offer/vehicle-model',
  'vehicle-year': '/offer/vehicle-year',
  'vehicle-summary': '/offer/vehicle-summary',
  'license-plate': '/offer/license-plate',
  'review-pending': '/offer/review-pending',
  origin: '/offer/origin',
  destination: '/offer/destination',
  stops: '/offer/stops',
  stop: '/offer/stop',
  schedule: '/offer/schedule',
  'meeting-point': '/offer/meeting-point',
  seats: '/offer/seats',
  baggage: '/offer/baggage',
  'trip-preferences': '/offer/trip-preferences',
  price: '/offer/price',
  'payment-method-sheet': '/offer/payment-method-sheet',
  'add-card-sheet': '/offer/add-card-sheet',
  'bank-details-sheet': '/offer/bank-details-sheet',
  'pickup-review': '/offer/pickup-review',
  rating: '/offer/rating',
  'upcoming-trip': '/offer/upcoming-trip',
  'start-trip': '/offer/start-trip',
  'start-trip-detail': '/offer/start-trip-detail',
};

export function getOnboardingResumeHref(step: string | null): Href<string> {
  if (!step) {
    return '/onboarding/license-argentina';
  }

  return ONBOARDING_STEP_TO_ROUTE[step] ?? '/onboarding/license-argentina';
}

export function getOfferResumeHref(step: string | null): Href<string> {
  if (!step) {
    return '/offer/index';
  }

  return OFFER_STEP_TO_ROUTE[step] ?? '/offer/index';
}
