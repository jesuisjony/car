import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import {
  OfferButton,
  OfferCard,
  OfferHeader,
  OfferProgressBar,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useAuthSession } from '../../src/lib/auth';
import { useDriverDashboard } from '../../src/lib/driver';
import {
  triggerDiditDriverBackgroundCheckVerification,
  triggerDiditDriverLicenseVerification,
} from '../../src/lib/identityVerification';
import { useCurrentUser } from '../../src/lib/user';
import { useOfferFormStore } from '../../src/store/offerForm';

export default function OfferPickupReviewScreen(): JSX.Element {
  const router = useRouter();
  const { user: sessionUser } = useAuthSession();
  const { data: userData } = useCurrentUser();
  const { data: dashboardData, refetch: refetchDriverDashboard } = useDriverDashboard();
  const { origin, destination, date, time, seats, baggage, price, meetingPoint } =
    useOfferFormStore();
  const [isPublishing, setIsPublishing] = useState(false);
  const userId = sessionUser?.id ?? userData?.user?.id ?? '';
  const missingRequirements = dashboardData?.profile.missingRequirements ?? [];

  const handlePublishPress = async (): Promise<void> => {
    if (isPublishing) {
      return;
    }

    if (!userId) {
      Alert.alert('Iniciá sesión', 'Necesitás una cuenta para publicar viajes.');
      return;
    }

    setIsPublishing(true);

    try {
      const activeMissingRequirements =
        dashboardData?.profile.missingRequirements ??
        (await refetchDriverDashboard()).data?.profile.missingRequirements ??
        [];

      if (activeMissingRequirements.length === 0) {
        router.replace('/(root)/(tabs)');
        return;
      }

      if (activeMissingRequirements.includes('driver_license')) {
        await triggerDiditDriverLicenseVerification(userId);
      }

      if (activeMissingRequirements.includes('background_check')) {
        await triggerDiditDriverBackgroundCheckVerification(userId);
      }

      await refetchDriverDashboard();
      router.replace('/offer/review-pending');
    } catch (error) {
      Alert.alert(
        'No pudimos abrir la verificación',
        error instanceof Error ? error.message : 'Intentá de nuevo en unos minutos.',
      );
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => void handlePublishPress()} disabled={isPublishing}>
          {isPublishing ? 'Abriendo verificación...' : 'Publicar viaje'}
        </OfferButton>
      }
    >
      <OfferHeader stepText="Paso 9 de 9" onBackPress={() => router.back()} />
      <OfferProgressBar step={9} total={9} />
      <OfferTitleBlock
        title="Revisá tu viaje"
        subtitle="Esto es lo que ven los pasajeros antes de pedir un asiento."
      />

      <OfferCard style={{ gap: 12 }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text
            style={{
              color: offerColors.primary,
              flex: 1,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 16,
              lineHeight: 20,
            }}
          >
            {origin || 'Origen'} → {destination || 'Destino'}
          </Text>
          <Text
            style={{
              color: offerColors.primary,
              fontFamily: 'PlusJakartaSans-Black',
              fontSize: 16,
              lineHeight: 20,
            }}
          >
            ARS {price || '0'}
          </Text>
        </View>
        <View style={{ height: 1, backgroundColor: offerColors.border }} />
        <View style={{ gap: 4 }}>
          {[
            `${date || 'Fecha'} · ${time || 'Hora'}`,
            `${seats} asiento${seats !== 1 ? 's' : ''} · ${
              baggage === 'none' ? 'Sin equipaje' : baggage
            }`,
            `Punto: ${meetingPoint || 'A definir'}`,
          ].map((line) => (
            <Text
              key={line}
              style={{
                color: offerColors.secondary,
                fontFamily: 'PlusJakartaSans-Regular',
                fontSize: 14,
                lineHeight: 20,
              }}
            >
              {line}
            </Text>
          ))}
        </View>
      </OfferCard>

      {missingRequirements.length > 0 || !dashboardData ? (
        <Text
          style={{
            color: offerColors.secondary,
            fontFamily: 'PlusJakartaSans-Medium',
            fontSize: 13,
            lineHeight: 19,
          }}
        >
          Al publicar vamos a abrir Didit si falta completar tu licencia o antecedentes.
        </Text>
      ) : (
        <Text
          style={{
            color: offerColors.secondary,
            fontFamily: 'PlusJakartaSans-Medium',
            fontSize: 13,
            lineHeight: 19,
          }}
        >
          Tu licencia está verificada, así que este viaje puede publicarse.
        </Text>
      )}
    </OfferScreen>
  );
}
