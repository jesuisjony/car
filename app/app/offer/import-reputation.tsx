import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import {
  OfferButton,
  OfferHeader,
  OfferInput,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { useTranslation } from '../../src/i18n';
import { importExternalReputation, useDriverDashboard } from '../../src/lib/driver';
import { queryClient } from '../../src/lib/queryClient';
import { useCurrentUser } from '../../src/lib/user';
import carpoolearLogo from '../../assets/brands/carpoolear-logo.png';

export default function ImportReputationScreen(): JSX.Element {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: dashboard } = useDriverDashboard();
  const { data: userData } = useCurrentUser();
  const [externalEmail, setExternalEmail] = useState(userData?.user.email ?? '');
  const providerLabel = dashboard?.externalReputationImport?.providerLabel ?? 'Carpoolear';
  const fullName = userData?.user.name ?? '';

  useEffect(() => {
    if (!externalEmail && userData?.user.email) {
      setExternalEmail(userData.user.email);
    }
  }, [externalEmail, userData?.user.email]);
  const mutation = useMutation({
    mutationFn: () =>
      importExternalReputation({
        provider: 'carpoolear',
        externalEmail: externalEmail.trim(),
      }),
    onSuccess: async (payload) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['driver', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['users', 'me'] }),
      ]);
      Alert.alert(
        t('offer.externalReputationImportedTitle'),
        t('offer.externalReputationImportedBody', {
          trips: payload.summary.tripsCount,
          reviews: payload.summary.ratingsCount,
        }),
        [{ text: t('common.continue'), onPress: () => router.replace('/(root)/(tabs)') }],
      );
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : t('common.errorGeneric');
      Alert.alert(t('offer.externalReputationImportErrorTitle'), message);
    },
  });
  const canSubmit = externalEmail.trim().length > 0 && !mutation.isPending;

  return (
    <OfferScreen
      scroll
      footer={
        <OfferButton
          disabled={!canSubmit}
          onPress={() => {
            mutation.mutate();
          }}
        >
          {mutation.isPending
            ? t('offer.externalReputationImporting')
            : t('offer.externalReputationImportAction')}
        </OfferButton>
      }
    >
      <OfferHeader
        stepText={t('offer.externalReputationImportHeader')}
        onBackPress={() => router.back()}
      />

      <View style={styles.hero}>
        <Image source={carpoolearLogo} style={styles.logo} />
        <OfferTitleBlock
          title={t('offer.externalReputationImportTitle', { provider: providerLabel })}
          subtitle={t('offer.externalReputationImportSubtitle')}
          compact
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>{t('offer.externalReputationKycNameLabel')}</Text>
        <Text style={styles.fullName}>{fullName}</Text>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.label}>{t('offer.externalReputationEmailLabel')}</Text>
        <OfferInput
          value={externalEmail}
          onChangeText={setExternalEmail}
          placeholder={t('offer.externalReputationEmailPlaceholder')}
          autoCapitalize="none"
          keyboardType="email-address"
          maxLength={320}
        />
      </View>

      <View style={styles.auditNote}>
        <Icon
          name="badgeCheck"
          size={18}
          color={offerColors.primary}
          preserveColor
          strokeWidth={2.5}
        />
        <Text style={styles.auditText}>{t('offer.externalReputationKycNotice')}</Text>
      </View>
    </OfferScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: 18,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 18,
  },
  fieldGroup: {
    gap: 10,
  },
  label: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    lineHeight: 18,
  },
  fullName: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 20,
    lineHeight: 26,
  },
  auditNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: offerColors.border,
    borderRadius: 18,
    backgroundColor: '#F8F5EA',
    padding: 14,
  },
  auditText: {
    flex: 1,
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 13,
    lineHeight: 19,
  },
});
