export type FeatureFlagDefaults = {
  busTrips: boolean;
  freeDriverTripPosting: boolean;
  externalReputationImport: boolean;
};

export const featureFlagDefaults: FeatureFlagDefaults = {
  busTrips: true,
  freeDriverTripPosting: false,
  externalReputationImport: false,
};

export type FeatureFlagKey = keyof FeatureFlagDefaults;

export type BooleanFeatureFlagKey = FeatureFlagKey;
