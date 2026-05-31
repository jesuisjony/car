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
import { tDynamic } from '../../src/i18n';

const strengthKeyByCopy: Record<PasswordStrength['label'], string> = {
  'Too weak': 'auth.passwordStrength.tooWeak',
  Weak: 'auth.passwordStrength.weak',
  Good: 'auth.passwordStrength.good',
  Strong: 'auth.passwordStrength.strong',
};

const requirementKeyById: Record<PasswordStrength['requirements'][number]['id'], string> = {
  length: 'auth.passwordRequirement.length',
  letter: 'auth.passwordRequirement.letter',
  number: 'auth.passwordRequirement.number',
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
      setErrorMessage(tDynamic('auth.passwordRequirementError'));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await signUpWithEmail({
        fullName: params.fullName ?? 'New user',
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
      if (intent === 'verification') {
        router.replace({
          pathname: '/verification/license-choice',
          params: { next: String(redirectHref) },
        });
      } else {
        router.replace(redirectHref);
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.createAccountError'));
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
          {isSubmitting ? tDynamic('auth.creatingAccount') : tDynamic('auth.createAccount')}
        </AuthButton>
      }
    >
      <PaperAuthHeader
        stepText={tDynamic('auth.stepOf', { step: 6, total: 6 })}
        onBackPress={() => router.back()}
      />
      <AuthProgressBar step={6} total={6} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title={tDynamic('auth.createPasswordTitle')}
          subtitle={
            intent === 'verification'
              ? tDynamic('auth.createPasswordVerificationSubtitle')
              : tDynamic('auth.createPasswordSubtitle')
          }
        />

        <View style={{ gap: 12 }}>
          <AuthInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            placeholder={tDynamic('auth.password')}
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
            {tDynamic('auth.passwordSecurity', {
              strength: tDynamic(strengthKeyByCopy[passwordStrength.label]),
            })}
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
                  {tDynamic(requirementKeyById[requirement.id])}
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
