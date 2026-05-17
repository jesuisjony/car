import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  PrimaryButton,
  RequestHeader,
  RequestScreen,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { useSessionStore } from '../../src/store/session';
import type { BaggageOption } from '../../src/store/requestForm';
import { useRequestFormStore } from '../../src/store/requestForm';

type BaggageItem = {
  id: BaggageOption;
  title: string;
  subtitle: string;
  icon: string;
};

const baggageItems: BaggageItem[] = [
  {
    id: 'backpack',
    title: 'Mochila',
    subtitle: 'Equipaje liviano y compacto',
    icon: 'M',
  },
  {
    id: 'carry-on',
    title: 'Carry-on',
    subtitle: 'Valija de cabina',
    icon: 'C',
  },
  {
    id: 'large-suitcase',
    title: 'Valija grande',
    subtitle: 'Sujeto a disponibilidad del baúl',
    icon: 'V',
  },
];

export default function RequestBaggageScreen(): JSX.Element {
  const router = useRouter();
  const accessToken = useSessionStore((state) => state.accessToken);
  const { baggage, setBaggage } = useRequestFormStore();
  const [selectedBaggage, setSelectedBaggage] = useState<BaggageOption>(baggage);

  const continueFlow = (): void => {
    setBaggage(selectedBaggage);
    router.push(accessToken ? '/request/payment-method' : '/(auth)');
  };

  return (
    <RequestScreen>
      <RequestHeader title="Equipaje" onBackPress={() => router.push('/request/results')} />

      <View style={styles.titleGroup}>
        <Text style={styles.eyebrow}>EQUIPAJE</Text>
        <Text style={styles.title}>Confirmá tu equipaje</Text>
        <Text style={styles.description}>
          El conductor confirma el espacio disponible antes de aceptar la solicitud.
        </Text>
      </View>

      <View style={styles.card}>
        {baggageItems.map((item) => {
          const selected = item.id === selectedBaggage;

          return (
            <Pressable
              key={item.id}
              onPress={() => setSelectedBaggage(item.id)}
              style={[styles.row, selected ? styles.rowSelected : null]}
            >
              <View style={styles.iconBox}>
                <Text style={styles.iconText}>{item.icon}</Text>
              </View>
              <View style={styles.rowTextGroup}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.rowSubtitle}>{item.subtitle}</Text>
              </View>
              <View style={styles.counter}>
                <Text style={styles.counterText}>{selected ? '1' : '0'}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.toggleCard}>
        <View>
          <Text style={styles.toggleTitle}>Compartir baúl</Text>
          <Text style={styles.toggleSubtitle}>Acepto coordinar el espacio con el conductor.</Text>
        </View>
        <View style={styles.toggle} />
      </View>

      <View style={styles.spacer} />

      <PrimaryButton size="lg" onPress={continueFlow}>
        {accessToken ? 'Continuar al pago' : 'Crear cuenta para continuar'}
      </PrimaryButton>
      <Text style={styles.footerNote}>Todavía no se te cobra.</Text>
    </RequestScreen>
  );
}

const styles = StyleSheet.create({
  titleGroup: {
    gap: 8,
  },
  eyebrow: {
    color: requestColors.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  title: {
    color: requestColors.primary,
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '900',
  },
  description: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  card: {
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  row: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  rowSelected: {
    borderColor: requestColors.accentBorder,
    backgroundColor: requestColors.subtle,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 14,
    backgroundColor: requestColors.muted,
  },
  iconText: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  rowTextGroup: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  rowSubtitle: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  counter: {
    minWidth: 30,
    alignItems: 'center',
  },
  counterText: {
    color: requestColors.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  toggleTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  toggleSubtitle: {
    marginTop: 4,
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  toggle: {
    width: 46,
    height: 28,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 999,
    backgroundColor: requestColors.muted,
  },
  spacer: {
    flexGrow: 1,
  },
  footerNote: {
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
});
