import type {
  CanDriveReasonCode,
  DriverDocumentStatus,
  VerificationLevel,
  VerificationOutcomeStatus,
  VerificationPurpose,
} from '../schemas/verification';
import type {
  SubmitTripReviewInput,
  TripParticipantRole,
  TripReview,
  TripReviewEligibility,
  UserRatingSummary,
} from '../schemas/trip-reviews';
import type { LuggageCapacity, TripPreferences } from '../schemas/trips';

export type VerificationStatus =
  | 'unverified'
  | 'email_verified'
  | 'phone_verified'
  | 'dni_pending'
  | 'dni_verified'
  | 'rejected'
  | 'in_review'
  | 'expired'
  | 'abandoned'
  | 'resubmitted';

export type DriverDocumentType = 'argentina_driver_license';

export type CanDriveResult = {
  userId: string;
  canDrive: boolean;
  level: VerificationLevel;
  reasonCode: CanDriveReasonCode;
  requiredAction: string | null;
};

export type PaymentMethod = 'dlocal' | 'manual_transfer';

export type LatLng = {
  latitude: number;
  longitude: number;
};

export type TripSummary = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
  luggageCapacity: LuggageCapacity;
  tripPreferences: TripPreferences;
};

export type VehicleSummary = {
  brand: string;
  model: string;
  year: number;
};

export type NearbyTrip = TripSummary & {
  distanceMeters: number;
  destinationCoords: LatLng;
  originCoords?: LatLng;
  driverId?: string;
  driverName?: string;
  driverInitials?: string;
  driverRating?: number;
  vehicle?: VehicleSummary;
  availableSeats?: number;
  duration?: string;
  routeCoordinates?: Array<{ latitude: number; longitude: number }>;
};

export type NearbyTripsResponse = {
  items: NearbyTrip[];
  total: number;
};

export type {
  SubmitTripReviewInput,
  TripParticipantRole,
  TripReview,
  TripReviewEligibility,
  UserRatingSummary,
};

export type {
  CanDriveReasonCode,
  DriverDocumentStatus,
  VerificationLevel,
  VerificationOutcomeStatus,
  VerificationPurpose,
};
