import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, PrimaryButton } from '@car/ui';

import {
  OfferCard,
  OfferField,
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { RequestBottomSheet } from '../../src/components/request/PaperRequestFlow';
import { CitySearchSheet } from '../../src/components/request/RequestSheets';
import { useOfferFormStore } from '../../src/store/offerForm';

export default function OfferStopsScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const stops = useOfferFormStore((state) => state.stops);
  const addStop = useOfferFormStore((state) => state.addStop);
  const removeStop = useOfferFormStore((state) => state.removeStop);
  const [isCitySheetOpen, setIsCitySheetOpen] = useState(false);

  const handleSelectStop = (city: string): void => {
    addStop(city);
    setIsCitySheetOpen(false);
  };

  const handleContinue = (): void => {
    router.push('/offer/schedule');
  };

  return (
    <>
      <View style={styles.screen}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <OfferHeader stepText="Paso 3 de 9" onBackPress={() => router.back()} />
          <OfferProgressBar step={3} total={10} />
          <OfferTitleBlock
            title="¿Hacés paradas?"
            subtitle="Agregá paradas intermedias para que más pasajeros encuentren tu viaje."
          />

          <View style={styles.stopsSection}>
            {stops.map((stop, index) => (
              <OfferCard key={`${stop}-${index}`} style={styles.stopCard}>
                <View style={styles.stopCopy}>
                  <Text style={styles.stopLabel}>PARADA {index + 1}</Text>
                  <Text style={styles.stopTitle}>{stop}</Text>
                </View>
                <Pressable
                  accessibilityLabel={`Eliminar parada ${stop}`}
                  accessibilityRole="button"
                  onPress={() => removeStop(index)}
                  style={styles.removeButton}
                >
                  <Icon name="x" size={18} color={offerColors.secondary} strokeWidth={2.5} />
                </Pressable>
              </OfferCard>
            ))}

            <OfferField
              label="Ciudad de parada"
              placeholder="Agregar parada"
              iconName="search"
              onPress={() => setIsCitySheetOpen(true)}
            />
          </View>
        </ScrollView>

        <View
          style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}
          pointerEvents="box-none"
        >
          <PrimaryButton size="lg" onPress={handleContinue}>
            Continuar
          </PrimaryButton>
          {stops.length === 0 ? (
            <Text style={styles.footerHint}>Las paradas son opcionales</Text>
          ) : null}
        </View>
      </View>

      {isCitySheetOpen ? (
        <RequestBottomSheet title="Ciudad de parada" onClosePress={() => setIsCitySheetOpen(false)}>
          <CitySearchSheet
            initialQuery=""
            placeholder="Buscar ciudad"
            autoFocus
            idleSectionLabel="SUGERIDAS"
            idleLocations={[
              {
                title: 'La Plata',
                subtitle: 'Buenos Aires, AR',
                meta: 'ruta demo',
                emphasized: true,
              },
              {
                title: 'Rosario',
                subtitle: 'Santa Fe, AR',
                meta: 'popular',
              },
              {
                title: 'Mar del Plata',
                subtitle: 'Buenos Aires, AR',
                meta: 'popular',
              },
            ]}
            onSelect={handleSelectStop}
          />
        </RequestBottomSheet>
      ) : null}
    </>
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
  stopsSection: {
    gap: 12,
  },
  footer: {
    flexShrink: 0,
    gap: 8,
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: offerColors.app,
  },
  footerHint: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  stopCard: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
  },
  stopCopy: {
    flex: 1,
    gap: 3,
  },
  stopLabel: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    lineHeight: 14,
  },
  stopTitle: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 19,
    lineHeight: 24,
  },
  removeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.subtle,
  },
});
