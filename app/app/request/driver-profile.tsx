import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  getVerificationItemLabel,
  getVisibleVerificationItems,
  useUser,
  useUserVerifications,
} from '../../src/lib/user';
import {
  RequestHeader,
  RequestScreen,
  SectionLabel,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { tDynamic } from '../../src/i18n';

export default function RequestDriverProfileScreen(): JSX.Element {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: userData } = useUser(id ?? '');
  const { data: verificationsData } = useUserVerifications(id ?? '');
  const user = userData?.user;
  const verifications = getVisibleVerificationItems(verificationsData?.verifications);

  return (
    <RequestScreen>
      <RequestHeader onBackPress={() => router.back()} />

      <View style={styles.profileHero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.initials ?? 'CG'}</Text>
        </View>
        <View style={styles.nameGroup}>
          <Text style={styles.name}>{user?.name ?? tDynamic('request.driver')}</Text>
          <Text style={styles.meta}>
            {user?.location ?? 'Buenos Aires'} · {user?.rating ?? '4.8'} · {user?.tripCount ?? 34}{' '}
            {tDynamic('request.tripsLower')}
          </Text>
        </View>
      </View>

      <View style={styles.bioCard}>
        <Text style={styles.bioText}>{user?.bio ?? tDynamic('request.driverBioFallback')}</Text>
      </View>

      <View style={styles.sectionHeader}>
        <SectionLabel>{tDynamic('verification.verifications').toLocaleUpperCase()}</SectionLabel>
        <Text style={styles.sectionMeta}>
          {tDynamic('request.verificationsReady', {
            count: verifications.filter((item) => item.done).length,
          })}
        </Text>
      </View>

      <View style={styles.verificationCard}>
        {verifications.map((verification, index) => (
          <View
            key={`${verification.label}-${index}`}
            style={[
              styles.verificationRow,
              index === verifications.length - 1 ? styles.lastVerificationRow : null,
            ]}
          >
            <Text style={styles.verificationLabel}>{getVerificationItemLabel(verification)}</Text>
            <View style={verification.done ? styles.doneDot : styles.pendingDot} />
          </View>
        ))}
        {verifications.length === 0 ? (
          <Text style={styles.emptyText}>{tDynamic('request.noVisibleVerifications')}</Text>
        ) : null}
      </View>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  profileHero: {
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: requestColors.action,
    borderRadius: 999,
    backgroundColor: requestColors.subtle,
  },
  avatarText: {
    color: requestColors.primary,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  nameGroup: {
    alignItems: 'center',
    gap: 5,
  },
  name: {
    color: requestColors.primary,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '900',
  },
  meta: {
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  bioCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
  },
  bioText: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionMeta: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  verificationCard: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
  },
  verificationRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: requestColors.border,
  },
  lastVerificationRow: {
    borderBottomWidth: 0,
  },
  verificationLabel: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  doneDot: {
    width: 14,
    height: 14,
    borderRadius: 5,
    backgroundColor: requestColors.action,
  },
  pendingDot: {
    width: 14,
    height: 14,
    borderWidth: 1,
    borderColor: requestColors.disabledBorder,
    borderRadius: 5,
    backgroundColor: requestColors.muted,
  },
  emptyText: {
    padding: 16,
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
});
