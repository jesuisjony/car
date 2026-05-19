import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';

export default function OfferLicenseFrontScreen(): JSX.Element {
  const router = useRouter();

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => router.push('/offer/license-back')}>Continuar</OfferButton>
      }
    >
      <OfferHeader stepText="Paso 1 de 3" onBackPress={() => router.back()} />
      <OfferProgressBar step={1} total={3} />
      <Text
        style={{
          alignSelf: 'flex-start',
          color: offerColors.primary,
          fontFamily: 'PlusJakartaSans-ExtraBold',
          fontSize: 12,
          letterSpacing: 1.2,
          lineHeight: 16,
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: offerColors.accent,
        }}
      >
        LICENCIA DE CONDUCIR
      </Text>
      <OfferTitleBlock
        title="Subí el frente de tu licencia"
        subtitle="Foto clara del frente. Asegurate de que se vean todos los datos."
        compact
      />

      <OfferCard style={{ flex: 1, minHeight: 240, justifyContent: 'space-between', gap: 24 }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-ExtraBold',
              fontSize: 14,
              lineHeight: 18,
            }}
          >
            Frente de la licencia
          </Text>
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-ExtraBold',
              fontSize: 22,
              lineHeight: 26,
            }}
          >
            ↑
          </Text>
        </View>
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 18,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: offerColors.disabledBorder,
            paddingVertical: 40,
          }}
        >
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-ExtraBold',
              fontSize: 15,
              lineHeight: 20,
            }}
          >
            Alineá la licencia acá
          </Text>
        </View>
      </OfferCard>
    </OfferScreen>
  );
}
