import type {
  CanDriveReasonCode,
  DriverDocumentStatus,
  VerificationLevel,
  VerificationOutcomeStatus,
  VerificationPurpose,
} from '../schemas/verification';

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

export type PaymentMethod = 'mercado_pago' | 'stripe' | 'manual_transfer';

export type LatLng = {
  latitude: number;
  longitude: number;
};

export type RideSummary = {
  id: string;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  seatPriceArsCents: number;
};

export type NearbyRide = RideSummary & {
  distanceMeters: number;
  destinationCoords: LatLng;
  originCoords?: LatLng;
};

export type NearbyRidesResponse = {
  items: NearbyRide[];
  total: number;
};

export type {
  CanDriveReasonCode,
  DriverDocumentStatus,
  VerificationLevel,
  VerificationOutcomeStatus,
  VerificationPurpose,
};
