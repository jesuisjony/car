import { useRouter } from 'expo-router';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

import {
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useCarBooleanFeatureFlag } from '../../src/lib/analytics';
import { useBusPriceReference } from '../../src/lib/bus';
import { formatLocalizedPriceInput, sanitizeLocalizedPriceInput } from '../../src/lib/priceFormat';
import { useOfferFormStore } from '../../src/store/offerForm';
import { tDynamic } from '../../src/i18n';

function formatBusReferencePrice(value: number): string {
  return `ARS ${(value / 100).toLocaleString(getCurrentNumberLocale(), { maximumFractionDigits: 0 })}`;
}

function formatBusReferenceTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleTimeString(getCurrentNumberLocale(), {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OfferPriceScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const busTripsEnabled = useCarBooleanFeatureFlag('busTrips');
  const origin = useOfferFormStore((state) => state.origin);
  const destination = useOfferFormStore((state) => state.destination);
  const date = useOfferFormStore((state) => state.date);
  const storedPrice = useOfferFormStore((state) => state.price);
  const setStoredPrice = useOfferFormStore((state) => state.setPrice);
  const [price, setPrice] = useState(storedPrice);
  const inputRef = useRef<TextInput>(null);
  const numberScale = useRef(new Animated.Value(1)).current;
  const numberTranslateY = useRef(new Animated.Value(0)).current;
  const formattedPrice = formatLocalizedPriceInput(price);
  const hasReferenceSearchInput =
    origin.trim().length > 0 && destination.trim().length > 0 && date.trim().length > 0;
  const busPriceReferenceQuery = useBusPriceReference({
    origin,
    destination,
    date,
    enabled: busTripsEnabled && hasReferenceSearchInput,
  });
  const busPriceReference = busPriceReferenceQuery.data?.reference ?? null;
  const busReferenceTime = busPriceReference
    ? formatBusReferenceTime(busPriceReference.departureAt)
    : '';

  useEffect(() => {
    Animated.parallel([
      Animated.sequence([
        Animated.timing(numberScale, {
          toValue: 1.04,
          duration: 70,
          useNativeDriver: true,
        }),
        Animated.spring(numberScale, {
          toValue: 1,
          damping: 10,
          stiffness: 260,
          mass: 0.6,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(numberTranslateY, {
          toValue: -4,
          duration: 70,
          useNativeDriver: true,
        }),
        Animated.spring(numberTranslateY, {
          toValue: 0,
          damping: 11,
          stiffness: 240,
          mass: 0.6,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [numberScale, numberTranslateY, price]);

  const handlePriceChange = (value: string): void => {
    setPrice(sanitizeLocalizedPriceInput(value));
  };

  const handleContinue = (): void => {
    setStoredPrice(price);
    router.push('/offer/baggage');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <OfferHeader
          stepText={tDynamic('offer.stepOf', { step: 6, total: 10 })}
          onBackPress={() => router.back()}
        />
        <OfferProgressBar step={6} total={10} />
        <OfferTitleBlock
          title={tDynamic('offer.priceQuestion')}
          subtitle={tDynamic('offer.priceSubtitle')}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => inputRef.current?.focus()}
          style={styles.amountSurface}
        >
          <Text style={styles.currencyLabel}>ARS</Text>
          <Animated.Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={[
              styles.amountValue,
              {
                transform: [{ scale: numberScale }, { translateY: numberTranslateY }],
              },
            ]}
          >
            {formattedPrice}
          </Animated.Text>
          <TextInput
            ref={inputRef}
            value={price ? formattedPrice : ''}
            onChangeText={handlePriceChange}
            keyboardType="decimal-pad"
            inputMode="decimal"
            maxLength={16}
            autoFocus
            caretHidden
            contextMenuHidden
            style={styles.hiddenInput}
          />
        </Pressable>

        {busTripsEnabled && hasReferenceSearchInput ? (
          <View style={styles.referenceCard}>
            <View style={styles.referenceHeader}>
              <Text style={styles.referenceEyebrow}>
                {tDynamic('offer.busReference').toUpperCase()}
              </Text>
              {busPriceReferenceQuery.isLoading ? (
                <ActivityIndicator size="small" color={offerColors.primary} />
              ) : null}
            </View>
            {busPriceReferenceQuery.isLoading ? (
              <Text style={styles.referenceSubtitle}>{tDynamic('offer.searchingBusTickets')}</Text>
            ) : busPriceReference ? (
              <>
                <Text style={styles.referenceTitle}>
                  {tDynamic('offer.busFromPrice', {
                    price: formatBusReferencePrice(busPriceReference.lowestPriceArsCents),
                  })}
                </Text>
                <Text style={styles.referenceSubtitle}>
                  {busPriceReference.companyName} · {busPriceReference.seatTypeLabel}
                  {busReferenceTime ? ` · ${busReferenceTime}` : ''}
                </Text>
              </>
            ) : (
              <Text style={styles.referenceSubtitle}>
                {tDynamic('offer.noBusTicketsForRouteDate')}
              </Text>
            )}
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <PrimaryButton size="lg" disabled={price.trim().length === 0} onPress={handleContinue}>
          Continuar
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
  amountSurface: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  currencyLabel: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.3,
    lineHeight: 18,
  },
  amountValue: {
    maxWidth: '100%',
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 76,
    fontWeight: '900',
    lineHeight: 86,
    textAlign: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  referenceCard: {
    gap: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  referenceHeader: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  referenceEyebrow: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    lineHeight: 14,
  },
  referenceTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 28,
  },
  referenceSubtitle: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
});
