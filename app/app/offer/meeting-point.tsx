import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@car/ui';

import {
  OfferField,
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';
import { getCurrentNumberLocale } from '../../src/lib/i18n/format';
import {
  LocationRow,
  RequestBottomSheet,
  SectionLabel,
  SheetSearchField,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { useCitySearch } from '../../src/lib/cities';
import { useTripDropoffAddressSearch } from '../../src/lib/trips';
import { useOfferFormStore } from '../../src/store/offerForm';

const DEFAULT_ORIGIN = 'Buenos Aires';

function normalizeCityName(value: string): string {
  return value.trim().toLocaleLowerCase(getCurrentNumberLocale());
}

export default function OfferMeetingPointScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const origin = useOfferFormStore((state) => state.origin);
  const storedMeetingPoint = useOfferFormStore((state) => state.meetingPoint);
  const setStoredMeetingPoint = useOfferFormStore((state) => state.setMeetingPoint);
  const [meetingPoint, setMeetingPoint] = useState(storedMeetingPoint);
  const [searchQuery, setSearchQuery] = useState(storedMeetingPoint);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const originCity = origin || DEFAULT_ORIGIN;
  const { data: cityData, isFetching: isFetchingCities } = useCitySearch(originCity, {
    enabled: isSheetOpen,
    limit: 6,
  });
  const originCityId = useMemo(() => {
    const cities = cityData?.items ?? [];
    const normalizedOrigin = normalizeCityName(originCity);
    const exactMatch = cities.find((city) => normalizeCityName(city.name) === normalizedOrigin);

    return exactMatch?.id ?? cities[0]?.id;
  }, [cityData?.items, originCity]);
  const {
    data: addressData,
    error: addressError,
    isFetching: isFetchingAddresses,
  } = useTripDropoffAddressSearch(originCityId, searchQuery, {
    fallbackCity: originCity,
    enabled: isSheetOpen,
    limit: 8,
  });
  const addressResults = addressData?.items ?? [];
  const canUseManualValue = searchQuery.trim().length >= 5;

  const chooseMeetingPoint = (value: string): void => {
    const trimmedValue = value.trim();

    setMeetingPoint(trimmedValue);
    setStoredMeetingPoint(trimmedValue);
    setSearchQuery(trimmedValue);
    setIsSheetOpen(false);
  };

  const handleContinue = (): void => {
    setStoredMeetingPoint(meetingPoint.trim());
    router.push('/offer/pickup-review');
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
          <OfferHeader
            stepText={tDynamic('offer.stepOf', { step: 9, total: 10 })}
            onBackPress={() => router.back()}
          />
          <OfferProgressBar step={9} total={10} />
          <OfferTitleBlock
            title={tDynamic('offer.meetingPointQuestion')}
            subtitle={tDynamic('offer.meetingPointSubtitle')}
          />
          <OfferField
            label={tDynamic('offer.meetingPointTitle')}
            value={meetingPoint}
            placeholder={tDynamic('offer.meetingPointPlaceholder')}
            iconName="search"
            onPress={() => setIsSheetOpen(true)}
          />
        </ScrollView>

        {!isSheetOpen ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
            <PrimaryButton
              size="lg"
              disabled={meetingPoint.trim().length < 5}
              onPress={handleContinue}
            >
              {tDynamic('common.continue')}
            </PrimaryButton>
          </View>
        ) : null}
      </View>

      {isSheetOpen ? (
        <RequestBottomSheet
          title={tDynamic('offer.meetingPointTitle')}
          onClosePress={() => setIsSheetOpen(false)}
        >
          <SheetSearchField
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={tDynamic('offer.meetingPointPlaceholder')}
            autoFocus
          />

          <SectionLabel>{originCity.toUpperCase()}</SectionLabel>

          <View>
            {addressResults.map((address) => (
              <LocationRow
                key={address.providerId}
                title={address.label}
                subtitle={address.displayName}
                meta={address.houseNumber ? tDynamic('offer.streetNumberMeta') : undefined}
                emphasized={Boolean(address.houseNumber)}
                onPress={() => chooseMeetingPoint(address.label)}
              />
            ))}

            {canUseManualValue ? (
              <LocationRow
                title={tDynamic('offer.useManualMeetingPoint', { value: searchQuery.trim() })}
                subtitle={tDynamic('offer.saveAsMeetingPoint')}
                meta={tDynamic('offer.manualMeta')}
                onPress={() => chooseMeetingPoint(searchQuery)}
              />
            ) : null}

            {isFetchingCities || isFetchingAddresses ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={requestColors.secondary} />
              </View>
            ) : null}

            {!isFetchingCities &&
            !isFetchingAddresses &&
            searchQuery.trim().length >= 3 &&
            addressResults.length === 0 &&
            !addressError ? (
              <Text style={styles.helperText}>{tDynamic('offer.noAddressResults')}</Text>
            ) : null}

            {!isFetchingCities && !originCityId ? (
              <Text style={styles.helperText}>{tDynamic('offer.originCityLookupError')}</Text>
            ) : null}

            {!isFetchingAddresses && addressError ? (
              <Text style={styles.helperText}>{tDynamic('offer.addressLookupError')}</Text>
            ) : null}

            {searchQuery.trim().length > 0 && searchQuery.trim().length < 3 ? (
              <Text style={styles.helperText}>
                {tDynamic('offer.typeAtLeastChars', { count: 3 })}
              </Text>
            ) : null}
          </View>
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
  footer: {
    flexShrink: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: offerColors.app,
  },
  loadingRow: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  helperText: {
    color: requestColors.secondary,
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 12,
  },
});
