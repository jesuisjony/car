export type FeatureFlagDefaults = {
  busTrips: boolean;
};

export const featureFlagDefaults: FeatureFlagDefaults = {
  busTrips: true,
};

export type FeatureFlagKey = keyof FeatureFlagDefaults;

export type BooleanFeatureFlagKey = FeatureFlagKey;
