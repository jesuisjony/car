import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AuthButton,
  AuthInput,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';
import { getAuthEntryIntent, getAuthRedirectParam } from '../../src/lib/authRedirect';
import { tDynamic } from '../../src/i18n';

export default function SignInEmailScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ intent?: string; next?: string }>();
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const [email, setEmail] = useState('');

  return (
    <AuthScreen
      footer={
        <AuthButton
          testID="sign-in-email-continue-button"
          disabled={!email.includes('@')}
          onPress={() => {
            router.push({ pathname: '/(auth)/sign-in-password', params: { email, intent, next } });
          }}
        >
          {tDynamic('common.continue')}
        </AuthButton>
      }
    >
      <PaperAuthHeader onBackPress={() => router.back()} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          title={tDynamic('auth.emailQuestion')}
          subtitle={
            intent === 'verification'
              ? tDynamic('auth.emailSignInVerificationSubtitle')
              : tDynamic('auth.emailSignInSubtitle')
          }
        />

        <AuthInput
          testID="sign-in-email-input"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="tu@email.com"
        />
      </View>
    </AuthScreen>
  );
}
