import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  AuthButton,
  AuthLogoMark,
  AuthScreen,
  AuthTitleBlock,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { getAuthEntryIntent, getAuthRedirectParam } from '../../src/lib/authRedirect';

export default function AuthWelcomeScreen(): JSX.Element {
  const params = useLocalSearchParams<{ intent?: string; next?: string }>();
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const authParams = intent ? { intent, next } : next ? { next } : undefined;

  return (
    <AuthScreen
      footer={
        <View style={styles.actions}>
          <Link href={{ pathname: '/(auth)/sign-up', params: authParams }} asChild>
            <AuthButton>Crear cuenta</AuthButton>
          </Link>

          <Link href={{ pathname: '/(auth)/sign-in', params: authParams }} asChild>
            <AuthButton variant="secondary">Ya tengo cuenta</AuthButton>
          </Link>
        </View>
      }
    >
      <View style={styles.hero}>
        <AuthLogoMark />
        <AuthTitleBlock
          title={intent === 'verification' ? 'Antes de verificarte.' : 'Compartí el viaje.'}
          subtitle={
            intent === 'verification'
              ? 'Necesitamos que inicies sesión o crees tu cuenta antes de continuar con la verificación.'
              : 'Movete por Buenos Aires y alrededores compartiendo gastos con personas verificadas.'
          }
        />
        <View style={styles.routeCard}>
          <Text style={styles.routeLabel}>
            {intent === 'verification' ? 'VERIFICACIÓN DE IDENTIDAD' : 'RUTA FRECUENTE'}
          </Text>
          <Text style={styles.routeTitle}>
            {intent === 'verification' ? 'Cuenta primero, KYC después' : 'Buenos Aires → Pinamar'}
          </Text>
          <Text style={styles.routeMeta}>
            {intent === 'verification'
              ? 'Guardamos tu avance y te llevamos al siguiente paso.'
              : 'Hoy · 18:45 · desde ARS 2.500'}
          </Text>
        </View>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    justifyContent: 'center',
    gap: 24,
  },
  routeCard: {
    gap: 4,
    padding: 16,
    borderWidth: 1,
    borderColor: authColors.border,
    borderRadius: 20,
    backgroundColor: authColors.surface,
  },
  routeLabel: {
    color: authColors.tertiary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  routeTitle: {
    color: authColors.primary,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
  },
  routeMeta: {
    color: authColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  actions: {
    gap: 12,
  },
});
