export type MarketingHeroExperimentVariant = 'control' | 'value-focused' | 'trust-focused';

export type FeatureFlagDefaults = {
  enableRidesNearbyInsights: boolean;
  enableDiditKycFlow: boolean;
  enableDlocalPayments: boolean;
  enableRidePublishFlow: boolean;
  enableBusTicketsFlow: boolean;
  marketingHeroExperiment: MarketingHeroExperimentVariant;
};

export const featureFlagDefaults: FeatureFlagDefaults = {
  enableRidesNearbyInsights: false,
  enableDiditKycFlow: true,
  enableDlocalPayments: true,
  enableRidePublishFlow: true,
  enableBusTicketsFlow: true,
  marketingHeroExperiment: 'control',
};

export type BooleanFeatureFlagKey = Exclude<
  {
    [K in keyof FeatureFlagDefaults]: FeatureFlagDefaults[K] extends boolean ? K : never;
  }[keyof FeatureFlagDefaults],
  undefined
>;

export type VariantFeatureFlagKey = Exclude<
  {
    [K in keyof FeatureFlagDefaults]: FeatureFlagDefaults[K] extends string ? K : never;
  }[keyof FeatureFlagDefaults],
  undefined
>;

export type FeatureFlagKey = keyof FeatureFlagDefaults;

export function isBooleanFeatureFlagKey(key: FeatureFlagKey): key is BooleanFeatureFlagKey {
  return typeof featureFlagDefaults[key] === 'boolean';
}

export function isVariantFeatureFlagKey(key: FeatureFlagKey): key is VariantFeatureFlagKey {
  return typeof featureFlagDefaults[key] === 'string';
}
