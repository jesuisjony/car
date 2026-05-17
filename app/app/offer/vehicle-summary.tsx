import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferVehicleSummaryScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => router.push('/offer/background-check')}>
          Confirmar vehículo
        </OfferButton>
      }
    >
      <OfferHeader onBackPress={() => router.back()} />
      <OfferTitleBlock
        title="Resumen del vehículo"
        subtitle="Verificá que los datos sean correctos."
        compact
      />

      <OfferCard style={{ gap: 12 }}>
        {[
          { label: 'Marca', value: 'Toyota' },
          { label: 'Modelo', value: 'Corolla' },
          { label: 'Año', value: '2019' },
          { label: 'Patente', value: 'ABC 123' },
        ].map((item) => (
          <View key={item.label} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text
              style={{
                color: offerColors.secondary,
                fontFamily: 'PlusJakartaSans-Bold',
                fontSize: 14,
                lineHeight: 18,
              }}
            >
              {item.label}
            </Text>
            <Text
              style={{
                color: offerColors.primary,
                fontFamily: 'PlusJakartaSans-Black',
                fontSize: 16,
                lineHeight: 20,
              }}
            >
              {item.value}
            </Text>
          </View>
        ))}
      </OfferCard>
    </OfferScreen>
  );
}
