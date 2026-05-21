import type { LuggageCapacity, LuggageSize } from '@car/shared';
import { Icon, PrimaryButton, type IconName } from '@car/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useOfferFormStore } from '../../src/store/offerForm';

const maxLuggageCount = 20;

type BaggageOption = {
  id: LuggageSize;
  title: string;
  description: string;
  iconName: Extract<IconName, 'backpack' | 'briefcase' | 'luggage'>;
};

const baggageOptions: BaggageOption[] = [
  {
    id: 'small',
    title: 'Mochilas',
    description: 'Bolsos chicos o equipaje que entra debajo del asiento.',
    iconName: 'backpack',
  },
  {
    id: 'medium',
    title: 'Valijas de cabina',
    description: 'Carry-on o bolsos medianos para el baúl.',
    iconName: 'briefcase',
  },
  {
    id: 'large',
    title: 'Valijas grandes',
    description: 'Equipaje grande que usa más espacio del baúl.',
    iconName: 'luggage',
  },
];

function updateLuggageCount(
  current: LuggageCapacity,
  size: LuggageSize,
  direction: -1 | 1,
): LuggageCapacity {
  return {
    ...current,
    [size]: Math.max(0, Math.min(maxLuggageCount, current[size] + direction)),
  };
}

function getSelectedTotal(baggage: LuggageCapacity): number {
  return baggage.small + baggage.medium + baggage.large;
}

export default function OfferBaggageScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const storedBaggage = useOfferFormStore((state) => state.baggage);
  const setStoredBaggage = useOfferFormStore((state) => state.setBaggage);
  const [baggage, setBaggage] = useState<LuggageCapacity>(storedBaggage);
  const selectedTotal = getSelectedTotal(baggage);

  const handleContinue = (): void => {
    setStoredBaggage(baggage);
    router.push('/offer/meeting-point');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <OfferHeader stepText="Paso 7 de 9" onBackPress={() => router.back()} />
        <OfferProgressBar step={7} total={9} />
        <OfferTitleBlock
          title="¿Cuánto equipaje aceptás?"
          subtitle="Definí el espacio disponible por tipo. Los pasajeros lo ven antes de solicitar."
        />

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>CAPACIDAD</Text>
          <Text style={styles.sectionMeta}>
            {selectedTotal === 0
              ? 'Sin equipaje'
              : `${selectedTotal} pieza${selectedTotal === 1 ? '' : 's'}`}
          </Text>
        </View>

        <OfferCard style={styles.card}>
          {baggageOptions.map((option) => {
            const count = baggage[option.id];
            const decrementDisabled = count === 0;
            const incrementDisabled = count === maxLuggageCount;

            return (
              <View key={option.id} style={styles.row}>
                <View style={styles.iconBox}>
                  <Icon
                    name={option.iconName}
                    size={20}
                    color={offerColors.primary}
                    strokeWidth={2.2}
                  />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{option.title}</Text>
                  <Text style={styles.rowDescription}>{option.description}</Text>
                </View>
                <View style={styles.stepper}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Restar ${option.title.toLowerCase()}`}
                    disabled={decrementDisabled}
                    onPress={() =>
                      setBaggage((current) => updateLuggageCount(current, option.id, -1))
                    }
                    style={[styles.stepperButton, decrementDisabled ? styles.disabledButton : null]}
                  >
                    <Text style={styles.stepperSymbol}>−</Text>
                  </Pressable>
                  <Text style={styles.count} numberOfLines={1}>
                    {count}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Sumar ${option.title.toLowerCase()}`}
                    disabled={incrementDisabled}
                    onPress={() =>
                      setBaggage((current) => updateLuggageCount(current, option.id, 1))
                    }
                    style={[styles.stepperButton, incrementDisabled ? styles.disabledButton : null]}
                  >
                    <Text style={styles.stepperSymbol}>+</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </OfferCard>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <PrimaryButton size="lg" onPress={handleContinue}>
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionLabel: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    lineHeight: 15,
  },
  sectionMeta: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    lineHeight: 16,
  },
  card: {
    gap: 10,
    padding: 16,
  },
  row: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: offerColors.border,
    borderRadius: 20,
    backgroundColor: offerColors.surface,
  },
  iconBox: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: offerColors.muted,
  },
  rowTextGroup: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 20,
  },
  rowDescription: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  stepper: {
    width: 118,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepperButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: offerColors.disabledBorder,
    borderRadius: 11,
    backgroundColor: offerColors.subtle,
  },
  disabledButton: {
    opacity: 0.35,
  },
  stepperSymbol: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 20,
    lineHeight: 24,
  },
  count: {
    width: 26,
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 24,
    lineHeight: 30,
    textAlign: 'center',
  },
});
