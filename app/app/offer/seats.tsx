import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

import {
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferFormStore } from '../../src/store/offerForm';
import { tDynamic } from '../../src/i18n';

export default function OfferSeatsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ returnTo?: string }>();
  const storedSeats = useOfferFormStore((state) => state.seats);
  const setStoredSeats = useOfferFormStore((state) => state.setSeats);
  const [seats, setSeats] = useState(storedSeats);
  const shouldReturnToHome = params.returnTo === 'offer-home';
  const nextRoute = shouldReturnToHome ? '/offer' : '/offer/price';

  const handleContinue = (): void => {
    setStoredSeats(seats);
    router.push(nextRoute);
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
          stepText={tDynamic('offer.stepOf', { step: 5, total: 10 })}
          onBackPress={() => router.back()}
        />
        <OfferProgressBar step={5} total={10} />
        <OfferTitleBlock
          title={tDynamic('offer.seatsQuestion')}
          subtitle={tDynamic('offer.seatsSubtitle')}
        />

        <OfferCard style={styles.card}>
          <Text style={styles.cardLabel}>ASIENTOS DISPONIBLES</Text>
          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => setSeats(Math.max(1, seats - 1))}
              style={styles.stepperButton}
            >
              <Text style={styles.stepperSymbol}>−</Text>
            </Pressable>
            <Text style={styles.seatCount}>{seats}</Text>
            <Pressable
              onPress={() => setSeats(Math.min(4, seats + 1))}
              style={styles.stepperButton}
            >
              <Text style={styles.stepperSymbol}>+</Text>
            </Pressable>
          </View>
        </OfferCard>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <PrimaryButton size="lg" onPress={handleContinue}>
          {tDynamic('common.continue')}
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
    alignItems: 'center',
    gap: 14,
    paddingVertical: 22,
  },
  cardLabel: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    lineHeight: 15,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  stepperButton: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: offerColors.disabledBorder,
    backgroundColor: offerColors.subtle,
  },
  stepperSymbol: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
  },
  seatCount: {
    minWidth: 90,
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 72,
    fontWeight: '900',
    lineHeight: 80,
    textAlign: 'center',
  },
});
