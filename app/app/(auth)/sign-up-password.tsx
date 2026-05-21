import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  DEFAULT_PHONE_COUNTRY,
  getPasswordStrength,
  type PasswordStrength,
  type SupportedPhoneCountry,
} from '@car/shared';

import {
  AuthButton,
  AuthErrorMessage,
  AuthInput,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
  authColors,
} from '../../src/components/auth/PaperAuthFlow';
import { captureAnalyticsEvent, identifyAnalyticsUser } from '../../src/lib/analytics';
import { signUpWithEmail } from '../../src/lib/auth';
import { getAuthEntryIntent, getAuthRedirectHref } from '../../src/lib/authRedirect';
import { triggerDiditIdentityVerification } from '../../src/lib/identityVerification';

const strengthLabelByCopy: Record<PasswordStrength['label'], string> = {
  'Too weak': 'Muy débil',
  Weak: 'Débil',
  Good: 'Buena',
  Strong: 'Fuerte',
};

const requirementCopyById: Record<PasswordStrength['requirements'][number]['id'], string> = {
  length: 'Al menos 8 caracteres',
  letter: 'Una letra',
  number: 'Un número',
};

export default function SignUpPasswordScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    fullName?: string;
    email?: string;
    emailVerificationToken?: string;
    intent?: string;
    next?: string;
    phoneCountry?: string;
    phoneNumber?: string;
  }>();
  const intent = getAuthEntryIntent(params.intent);
  const redirectHref = getAuthRedirectHref(params.next);
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const passwordStrength = getPasswordStrength(password);

  const handleSubmit = async (): Promise<void> => {
    setErrorMessage(null);
    if (!passwordStrength.isValid) {
      setErrorMessage('La contraseña debe tener 8 caracteres, una letra y un número.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await signUpWithEmail({
        fullName: params.fullName ?? 'Nuevo usuario',
        email: params.email ?? `usuario${Date.now()}@example.com`,
        password,
        dni: '00000000',
        phoneCountry:
          (params.phoneCountry as SupportedPhoneCountry | undefined) ?? DEFAULT_PHONE_COUNTRY,
        phoneNumber: params.phoneNumber ?? undefined,
        emailVerificationToken: params.emailVerificationToken,
      });
      captureAnalyticsEvent('entry account sign up completed', {
        source: 'sign_up_password_screen',
      });
      identifyAnalyticsUser(response.user.id, {
        authProvider: 'email_password',
        hasPhoneNumber: Boolean(response.user.phoneNumber),
        phoneNumberVerified: Boolean(response.user.phoneNumberVerified),
        verificationStatus: response.user.verificationStatus ?? null,
      });
      try {
        await triggerDiditIdentityVerification(response.user.id);
      } catch {
        // The banner on request and offer screens lets the user resume verification.
      }
      router.replace(redirectHref);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos crear la cuenta');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={!passwordStrength.isValid || isSubmitting}
          onPress={() => {
            void handleSubmit();
          }}
          testID="sign-up-submit-button"
        >
          {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </AuthButton>
      }
    >
      <PaperAuthHeader stepText="Paso 6 de 6" onBackPress={() => router.back()} />
      <AuthProgressBar step={6} total={6} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title="Creá una contraseña"
          subtitle={
            intent === 'verification'
              ? 'Protegé tu cuenta antes de pasar a la verificación.'
              : 'Usá al menos 8 caracteres para proteger tu cuenta.'
          }
        />

        <View style={{ gap: 12 }}>
          <AuthInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholder="Contraseña"
            testID="sign-up-password-input"
          />

          <View style={styles.strengthTrack}>
            {[1, 2, 3].map((segment) => (
              <View
                key={segment}
                style={[
                  styles.strengthSegment,
                  segment <= passwordStrength.score
                    ? styles.strengthSegmentActive
                    : styles.strengthSegmentInactive,
                ]}
              />
            ))}
          </View>
          <Text style={styles.strengthText}>
            Seguridad {strengthLabelByCopy[passwordStrength.label]}
          </Text>

          <View style={styles.requirementsList}>
            {passwordStrength.requirements.map((requirement) => (
              <View key={requirement.id} style={styles.requirementRow}>
                <View
                  style={[
                    styles.requirementDot,
                    requirement.isMet ? styles.requirementDotMet : styles.requirementDotPending,
                  ]}
                />
                <Text
                  style={[
                    styles.requirementText,
                    requirement.isMet ? styles.requirementTextMet : null,
                  ]}
                >
                  {requirementCopyById[requirement.id]}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  strengthTrack: {
    flexDirection: 'row',
    gap: 8,
  },
  strengthSegment: {
    flex: 1,
    height: 8,
    borderRadius: 999,
  },
  strengthSegmentActive: {
    backgroundColor: authColors.action,
  },
  strengthSegmentInactive: {
    backgroundColor: authColors.border,
  },
  strengthText: {
    color: authColors.primary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
  requirementsList: {
    gap: 8,
    paddingTop: 2,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  requirementDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  requirementDotMet: {
    backgroundColor: authColors.action,
  },
  requirementDotPending: {
    backgroundColor: authColors.disabledBorder,
  },
  requirementText: {
    color: authColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  requirementTextMet: {
    color: authColors.primary,
  },
});
