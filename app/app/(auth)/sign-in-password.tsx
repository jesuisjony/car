import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AuthButton,
  AuthErrorMessage,
  AuthInput,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';
import { captureAnalyticsEvent, identifyAnalyticsUser } from '../../src/lib/analytics';
import { signInWithEmail } from '../../src/lib/auth';
import { getAuthRedirectHref } from '../../src/lib/authRedirect';
import { tDynamic } from '../../src/i18n';

export default function SignInPasswordScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; next?: string }>();
  const email = params.email ?? '';
  const redirectHref = getAuthRedirectHref(params.next);
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (): Promise<void> => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const response = await signInWithEmail({ email, password });
      identifyAnalyticsUser(response.user.id, {
        authProvider: 'email_password',
        hasPhoneNumber: Boolean(response.user.phoneNumber),
        phoneNumberVerified: Boolean(response.user.phoneNumberVerified),
        verificationStatus: response.user.verificationStatus ?? null,
      });
      captureAnalyticsEvent('entry account sign in completed', {
        source: 'sign_in_password_screen',
      });
      router.replace(redirectHref);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : tDynamic('auth.signInError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreen
      footer={
        <AuthButton
          testID="sign-in-submit-button"
          disabled={!email || password.length < 8 || isSubmitting}
          onPress={() => {
            void handleSubmit();
          }}
        >
          {isSubmitting ? tDynamic('auth.signingIn') : tDynamic('common.continue')}
        </AuthButton>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          title={tDynamic('auth.passwordQuestion')}
          subtitle={tDynamic('auth.accountEmail', {
            email: email || tDynamic('auth.missingEmail'),
          })}
        />

        <AuthInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder={tDynamic('auth.passwordPlaceholder')}
          testID="sign-in-password-input"
        />

        {errorMessage ? <AuthErrorMessage>{errorMessage}</AuthErrorMessage> : null}
      </View>
    </AuthScreen>
  );
}
