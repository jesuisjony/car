import type { LuggageCapacity, TripPreferences } from '@car/shared';
import { PrimaryButton } from '@car/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import {
  TripPreferenceIcon,
  tripPreferenceItems,
  type TripPreferenceKey,
} from '../../src/components/TripPreferenceIcons';
import { tDynamic } from '../../src/i18n';
import { apiRequest } from '../../src/lib/api';
import { useCurrentUser } from '../../src/lib/user';
import { useOfferFormStore } from '../../src/store/offerForm';

function resolveDefaultLuggageCapacity(value: LuggageCapacity | undefined): LuggageCapacity {
  return (
    value ?? {
      small: 0,
      medium: 1,
      large: 0,
    }
  );
}

export default function OfferTripPreferencesScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: userData } = useCurrentUser();
  const storedBaggage = useOfferFormStore((state) => state.baggage);
  const storedTripPreferences = useOfferFormStore((state) => state.tripPreferences);
  const setStoredTripPreferences = useOfferFormStore((state) => state.setTripPreferences);
  const initializedFromDefaultsRef = useRef(false);
  const [preferences, setPreferences] = useState<TripPreferences>(storedTripPreferences);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initializedFromDefaultsRef.current) {
      return;
    }

    const defaults = userData?.user.driverPreferences?.defaultTripPreferences;

    if (!defaults) {
      return;
    }

    initializedFromDefaultsRef.current = true;
    setPreferences(defaults);
    setStoredTripPreferences(defaults);
  }, [setStoredTripPreferences, userData?.user.driverPreferences?.defaultTripPreferences]);

  const togglePreference = (key: TripPreferenceKey): void => {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const handleContinue = async (): Promise<void> => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setStoredTripPreferences(preferences);

    try {
      await apiRequest('/users/me/driver-preferences', {
        method: 'PATCH',
        body: JSON.stringify({
          defaultLuggageCapacity: resolveDefaultLuggageCapacity(storedBaggage),
          defaultTripPreferences: preferences,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      router.push('/offer/meeting-point');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('common.errorGeneric'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <OfferHeader
          stepText={tDynamic('offer.stepOf', { step: 8, total: 10 })}
          onBackPress={() => router.back()}
        />
        <OfferProgressBar step={8} total={10} />
        <OfferTitleBlock
          title={tDynamic('offer.tripPreferencesQuestion')}
          subtitle={tDynamic('offer.tripPreferencesSubtitle')}
        />

        <OfferCard style={styles.card}>
          {tripPreferenceItems.map((item) => {
            const allowed = preferences[item.key];

            return (
              <Pressable
                key={item.key}
                accessibilityRole="switch"
                accessibilityState={{ checked: allowed }}
                onPress={() => togglePreference(item.key)}
                style={[styles.preferenceRow, !allowed ? styles.preferenceRowDisabled : null]}
              >
                <TripPreferenceIcon
                  iconName={item.iconName}
                  allowed={allowed}
                  color={offerColors.primary}
                  disabledColor={offerColors.tertiary}
                  backgroundColor={offerColors.muted}
                  borderColor={offerColors.border}
                  size={46}
                />
                <View style={styles.preferenceCopy}>
                  <Text style={styles.preferenceTitle}>{tDynamic(item.labelKey)}</Text>
                  <Text style={styles.preferenceDescription}>{tDynamic(item.descriptionKey)}</Text>
                </View>
                <Text style={[styles.preferenceState, !allowed ? styles.stateDisabled : null]}>
                  {tDynamic(allowed ? 'tripPreferences.allowed' : 'tripPreferences.notAllowed')}
                </Text>
              </Pressable>
            );
          })}
        </OfferCard>

        {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <PrimaryButton size="lg" onPress={() => void handleContinue()} disabled={isSaving}>
          {isSaving ? tDynamic('common.loading') : tDynamic('common.continue')}
        </PrimaryButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: offerColors.app,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    paddingHorizontal: 24,
    gap: 24,
    paddingBottom: 24,
  },
  footer: {
    flexShrink: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: offerColors.app,
  },
  card: {
    gap: 10,
    padding: 16,
  },
  preferenceRow: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: offerColors.border,
    borderRadius: 20,
    backgroundColor: offerColors.surface,
    padding: 14,
  },
  preferenceRowDisabled: {
    backgroundColor: offerColors.subtle,
  },
  preferenceCopy: {
    minWidth: 0,
    flex: 1,
    gap: 4,
  },
  preferenceTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 20,
  },
  preferenceDescription: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  preferenceState: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 15,
    textTransform: 'uppercase',
  },
  stateDisabled: {
    color: offerColors.tertiary,
  },
  errorText: {
    color: '#B42318',
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    lineHeight: 19,
  },
});
