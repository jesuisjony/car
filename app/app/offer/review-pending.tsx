import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import {
  OfferButton,
  OfferScreen,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { tDynamic } from '../../src/i18n';

export default function OfferReviewPendingScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ result?: string }>();
  const isTripCreated = params.result === 'trip-created';

  return (
    <OfferScreen
      footer={
        <OfferButton onPress={() => router.replace('/(root)/(tabs)')}>
          {tDynamic('common.backHome')}
        </OfferButton>
      }
    >
      <View style={styles.content}>
        {isTripCreated ? <AnimatedCheckMark /> : <PendingBadge />}

        <OfferTitleBlock
          title={isTripCreated ? tDynamic('offer.tripCreated') : tDynamic('verification.inReview')}
          subtitle={
            isTripCreated
              ? tDynamic('offer.tripCreatedSubtitle')
              : tDynamic('offer.reviewPendingSubtitle')
          }
          compact
        />

        {isTripCreated ? (
          <View style={styles.nextStepPill}>
            <Icon name="badgeCheck" size={16} color={offerColors.primary} strokeWidth={2.5} />
            <Text style={styles.nextStepText}>{tDynamic('offer.readyForRequests')}</Text>
          </View>
        ) : null}
      </View>
    </OfferScreen>
  );
}

function AnimatedCheckMark(): JSX.Element {
  const scale = useRef(new Animated.Value(0.72)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        damping: 10,
        stiffness: 120,
        mass: 0.8,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(ringScale, {
          toValue: 1.08,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(ringScale, {
          toValue: 1,
          damping: 9,
          stiffness: 130,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [opacity, ringScale, scale]);

  return (
    <Animated.View
      style={[styles.successRing, { opacity, transform: [{ scale: ringScale }] }]}
      accessibilityRole="image"
      accessibilityLabel={tDynamic('offer.tripCreatedAccessibility')}
    >
      <Animated.View style={[styles.successCircle, { transform: [{ scale }] }]}>
        <Icon name="check" size={48} color={offerColors.primary} strokeWidth={3.2} />
      </Animated.View>
    </Animated.View>
  );
}

function PendingBadge(): JSX.Element {
  return (
    <View style={styles.pendingCircle}>
      <Text style={styles.pendingCircleText}>Listo</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: 24,
    paddingBottom: 44,
  },
  successRing: {
    width: 128,
    height: 128,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: '#F3F8B8',
  },
  successCircle: {
    width: 104,
    height: 104,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: offerColors.accentBorder,
    backgroundColor: offerColors.accent,
  },
  pendingCircle: {
    width: 108,
    height: 108,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: offerColors.accentBorder,
    backgroundColor: offerColors.accent,
  },
  pendingCircleText: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 32,
    lineHeight: 38,
  },
  nextStepPill: {
    minHeight: 44,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: offerColors.accentBorder,
    backgroundColor: offerColors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  nextStepText: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
  },
});
