export type FeatureFlagDefaults = {
  busTrips: boolean;
  freeDriverRidePosting: boolean;
};

export const featureFlagDefaults: FeatureFlagDefaults = {
  busTrips: true,
  freeDriverRidePosting: false,
};

export type FeatureFlagKey = keyof FeatureFlagDefaults;

export type BooleanFeatureFlagKey = FeatureFlagKey;
