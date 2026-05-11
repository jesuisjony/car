import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, SectionHeader, UpcomingTripCard } from '@car/ui';

export default function OfferHomeScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-cream-50"
      contentContainerStyle={{
        paddingTop: insets.top + 24,
        paddingBottom: Math.max(insets.bottom, 16) + 32,
        paddingHorizontal: 24,
        gap: 24,
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <View className="flex size-11 items-center justify-center rounded-full bg-brand-100">
            <Text
              className="text-base font-bold text-brand-800"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              CG
            </Text>
          </View>
          <View>
            <Text
              className="text-[13px] font-medium text-warm-600"
              style={{ fontFamily: 'PlusJakartaSans-Medium' }}
            >
              Buen día,
            </Text>
            <Text
              className="text-lg font-bold text-primary-600"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              Cecilia
            </Text>
          </View>
        </View>
      </View>

      {/* Earnings card */}
      <View className="relative overflow-hidden rounded-3xl bg-primary-600 p-5" style={{ gap: 16 }}>
        <View
          className="absolute -right-8 -top-8 size-35 rounded-full bg-white/15"
          style={{ zIndex: 0 }}
        />
        <View
          className="absolute bottom-10 right-10 size-22.5 rounded-full bg-white/10"
          style={{ zIndex: 0 }}
        />

        <View className="relative flex-row items-start justify-between" style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <Text
              className="text-xs font-semibold tracking-widest text-white/90"
              style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
            >
              GANASTE ESTA SEMANA
            </Text>
            <Text
              className="text-3xl font-black text-white"
              style={{ fontFamily: 'PlusJakartaSans-Black', fontVariationSettings: "'wght' 900" }}
            >
              ARS 12.400
            </Text>
          </View>
          <View className="flex-row items-center gap-1 rounded-full bg-white/25 px-2.5 py-1.5">
            <Text
              className="text-xs font-bold text-white"
              style={{ fontFamily: 'PlusJakartaSans-Bold' }}
            >
              +18%
            </Text>
          </View>
        </View>

        <View className="relative flex-row items-center justify-between border-t border-white/25 pt-2">
          <Text
            className="text-[13px] font-medium text-white/90"
            style={{ fontFamily: 'PlusJakartaSans-Medium' }}
          >
            4 viajes · 12,4 kg CO₂ evitados
          </Text>
          <Text
            className="text-[13px] font-semibold text-white"
            style={{ fontFamily: 'PlusJakartaSans-SemiBold' }}
          >
            Ver todo ›
          </Text>
        </View>
      </View>

      {/* Mode toggle */}
      <View className="flex-row rounded-lg bg-mint-50 p-1">
        <View className="flex-1 flex-row items-center justify-center gap-2 rounded-[14px] py-2.5">
          <Text
            className="text-[15px] font-bold text-warm-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Buscar
          </Text>
        </View>
        <View className="flex-1 flex-row items-center justify-center gap-2 rounded-[14px] bg-white py-2.5 shadow-sm">
          <Text
            className="text-[15px] font-bold text-primary-600"
            style={{ fontFamily: 'PlusJakartaSans-Bold' }}
          >
            Ofrecer
          </Text>
        </View>
      </View>

      {/* CTA */}
      <PrimaryButton label="Publicar un viaje" onPress={() => router.push('/offer/origin')} />

      {/* Upcoming trip */}
      <View>
        <SectionHeader title="Próximo viaje" />
        <UpcomingTripCard
          trips={[
            {
              id: 'offer-1',
              origin: 'Buenos Aires',
              destination: 'Pinamar',
              date: 'Sábado 17 de mayo',
              time: '08:30',
              price: 'ARS 18.500',
              status: 'PENDIENTE',
              driver: 'Vos',
            },
          ]}
          onTripPress={() => router.push('/offer/upcoming-trip')}
        />
      </View>
    </ScrollView>
  );
}
