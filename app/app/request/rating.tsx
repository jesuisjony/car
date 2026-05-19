import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';

const highlightOptions = ['Puntual', 'Manejo seguro', 'Auto limpio', 'Buena charla'];

export default function RequestRatingScreen(): JSX.Element {
  const router = useRouter();
  const [selectedTags, setSelectedTags] = useState<string[]>([
    'Puntual',
    'Manejo seguro',
    'Auto limpio',
    'Buena charla',
  ]);

  const toggleTag = (tag: string): void => {
    setSelectedTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag],
    );
  };

  return (
    <RequestScreen>
      <RequestHeader title="Calificar viaje" onBackPress={() => router.push('/request/status')} />

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>CG</Text>
        </View>
        <View style={styles.profileTextGroup}>
          <Text style={styles.name}>Cecilia Greirson</Text>
          <Text style={styles.subtitle}>Conductora · Buenos Aires → Pinamar</Text>
        </View>
        <View style={styles.stars}>
          {[0, 1, 2, 3, 4].map((star) => (
            <Text key={star} style={[styles.star, star === 4 ? styles.starMuted : null]}>
              ★
            </Text>
          ))}
        </View>
        <Text style={styles.ratingCopy}>4.0 · Muy buen viaje</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>¿Qué querés destacar?</Text>
        <View style={styles.tagWrap}>
          {highlightOptions.map((tag) => {
            const selected = selectedTags.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                style={[styles.tag, selected ? styles.tagSelected : null]}
              >
                <Text style={styles.tagText}>{tag}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Comentario</Text>
        <View style={styles.commentBox}>
          <Text style={styles.commentText}>
            Muy puntual y clara para coordinar el punto de encuentro. El viaje fue cómodo y seguro.
          </Text>
        </View>
      </View>

      <View style={styles.publicNote}>
        <Text style={styles.publicTitle}>Reseña pública</Text>
        <Text style={styles.publicText}>
          Tu nombre, calificación y comentario pueden aparecer en el perfil público de Cecilia.
        </Text>
      </View>

      <View style={styles.spacer} />

      <PrimaryButton size="lg" onPress={() => router.push('/request')}>
        Enviar reseña
      </PrimaryButton>
      <Pressable onPress={() => router.push('/request')} accessibilityRole="button">
        <Text style={styles.skipText}>Omitir por ahora</Text>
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
