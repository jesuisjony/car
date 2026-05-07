export type VerificationStatus =
  | 'unverified'
  | 'email_verified'
  | 'phone_verified'
  | 'dni_pending'
  | 'dni_verified'
  | 'rejected';

export type VerificationLevel = 'unverified' | 'identity_verified' | 'driver_license_verified';

export type VerificationPurpose =
  | 'onboarding_identity'
  | 'onboarding_driver_license'
  | 'driver_upgrade';

export type VerificationOutcomeStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'requires_review'
  | 'expired';

export type DriverDocumentType = 'argentina_driver_license';

export type DriverDocumentStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'requires_review'
  | 'expired';

export type CanDriveReasonCode =
  | 'OK'
  | 'ARGENTINE_LICENSE_REQUIRED'
  | 'DRIVER_LICENSE_PENDING'
  | 'DRIVER_LICENSE_REJECTED'
  | 'USER_NOT_FOUND';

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
