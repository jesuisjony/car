import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { tDynamic } from '../../src/i18n';
import { useTrip } from '../../src/lib/trips';

const highlightOptions = [
  'request.ratingPunctual',
  'request.ratingSafeDriving',
  'request.ratingCleanCar',
  'request.ratingGoodChat',
];

export default function RequestRatingScreen(): JSX.Element {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { data } = useTrip(tripId ?? '');
  const trip = data?.trip;

  const [rating, setRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment] = useState('');

  const toggleTag = (tag: string): void => {
    setSelectedTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  };

  const driverFirstName = trip?.driverName?.split(' ')[0] ?? tDynamic('request.theDriver');
  const driverInitials = trip?.driverInitials ?? '—';
  const routeLabel = trip ? `${trip.origin} → ${trip.destination}` : '';

  return (
    <RequestScreen>
      <RequestHeader title={tDynamic('request.rateTrip')} onBackPress={() => router.back()} />

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{driverInitials}</Text>
        </View>
        <View style={styles.profileTextGroup}>
          <Text style={styles.name}>
            {tDynamic('request.rateTripQuestion', { driver: driverFirstName })}
          </Text>
          {routeLabel ? <Text style={styles.subtitle}>{routeLabel}</Text> : null}
        </View>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Pressable key={star} onPress={() => setRating(star)}>
              <Text style={[styles.star, star > rating ? styles.starMuted : null]}>★</Text>
            </Pressable>
          ))}
        </View>
        {rating > 0 ? (
          <Text style={styles.ratingCopy}>
            {rating.toFixed(1).replace('.', ',')} ·{' '}
            {rating >= 5
              ? tDynamic('request.ratingExcellent')
              : rating >= 4
                ? tDynamic('request.ratingVeryGood')
                : rating >= 3
                  ? tDynamic('request.ratingGood')
                  : rating >= 2
                    ? tDynamic('request.ratingRegular')
                    : tDynamic('request.ratingNeedsImprovement')}
          </Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{tDynamic('request.ratingHighlightsTitle')}</Text>
        <View style={styles.tagWrap}>
          {highlightOptions.map((tag) => {
            const selected = selectedTags.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                style={[styles.tag, selected ? styles.tagSelected : null]}
              >
                <Text style={styles.tagText}>{tDynamic(tag)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{tDynamic('request.comment')}</Text>
        <Pressable
          style={styles.commentBox}
          onPress={() => {
            /* noop — in a real app this would focus a TextInput */
          }}
        >
          <Text style={styles.commentText}>
            {comment || tDynamic('request.commentPlaceholder')}
          </Text>
        </Pressable>
      </View>

      <View style={styles.publicNote}>
        <Text style={styles.publicTitle}>{tDynamic('request.publicReview')}</Text>
        <Text style={styles.publicText}>
          {tDynamic('request.publicReviewDescription', { driver: driverFirstName })}
        </Text>
      </View>

      <View style={styles.spacer} />

      <PrimaryButton size="lg" disabled={rating === 0} onPress={() => router.push('/request')}>
        {tDynamic('request.sendReview')}
      </PrimaryButton>
      <Pressable onPress={() => router.push('/request')} accessibilityRole="button">
        <Text style={styles.skipText}>{tDynamic('request.skipForNow')}</Text>
      </Pressable>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  profileCard: {
    alignItems: 'center',
    gap: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  avatar: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.accentBorder,
    borderRadius: 999,
    backgroundColor: requestColors.accent,
  },
  avatarText: {
    color: requestColors.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  profileTextGroup: {
    alignItems: 'center',
    gap: 4,
  },
  name: {
    color: requestColors.primary,
    textAlign: 'center',
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  subtitle: {
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  stars: {
    flexDirection: 'row',
    gap: 4,
  },
  star: {
    color: requestColors.primary,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
  },
  starMuted: {
    color: requestColors.tertiary,
  },
  ratingCopy: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '800',
  },
  card: {
    gap: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  cardTitle: {
    color: requestColors.primary,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 12,
    backgroundColor: requestColors.subtle,
  },
  tagSelected: {
    borderColor: requestColors.accentBorder,
    backgroundColor: requestColors.accent,
  },
  tagText: {
    color: requestColors.primary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
  commentBox: {
    minHeight: 86,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.subtle,
  },
  commentText: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  publicNote: {
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  publicTitle: {
    color: requestColors.primary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
  publicText: {
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  spacer: {
    flexGrow: 1,
  },
  skipText: {
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
});
