import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { RequestBottomSheet } from '../../src/components/request/PaperRequestFlow';
import { CitySearchSheet } from '../../src/components/request/RequestSheets';
import { useOfferFormStore } from '../../src/store/offerForm';

export default function OfferStopsScreen(): JSX.Element {
  const router = useRouter();
  const stops = useOfferFormStore((state) => state.stops);
  const addStop = useOfferFormStore((state) => state.addStop);
  const removeStop = useOfferFormStore((state) => state.removeStop);
  const [isCitySheetOpen, setIsCitySheetOpen] = useState(false);

  const handleSelectStop = (city: string): void => {
    addStop(city);
    setIsCitySheetOpen(false);
  };

  return (
    <OfferScreen
      footer={<OfferButton onPress={() => router.push('/offer/schedule')}>Continuar</OfferButton>}
    >
      <OfferHeader stepText="Paso 3 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={3} total={9} />
      <OfferTitleBlock
        title="¿Hacés paradas?"
        subtitle="Agregá paradas intermedias para que más pasajeros encuentren tu viaje."
      />

      <View style={{ gap: 12 }}>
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

        <Pressable
          accessibilityRole="button"
          onPress={() => setIsCitySheetOpen(true)}
          style={styles.cityField}
        >
          <View style={styles.cityFieldCopy}>
            <Text style={styles.cityFieldLabel}>CIUDAD DE PARADA</Text>
            <Text style={styles.cityFieldValue}>Agregar parada</Text>
          </View>
          <Icon name="search" size={20} color={offerColors.secondary} strokeWidth={2.4} />
        </Pressable>
      </View>

      {isCitySheetOpen ? (
        <RequestBottomSheet
          title="Ciudad de parada"
          onClosePress={() => setIsCitySheetOpen(false)}
        >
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
    </OfferScreen>
  );
}

const styles = StyleSheet.create({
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
  cityField: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cityFieldCopy: {
    flex: 1,
    gap: 3,
  },
  cityFieldLabel: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    lineHeight: 14,
  },
  cityFieldValue: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 19,
    lineHeight: 24,
  },
});
