import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  AuthButton,
  AuthInput,
  AuthProgressBar,
  AuthScreen,
  AuthTitleBlock,
  PaperAuthHeader,
} from '../../src/components/auth/PaperAuthFlow';
import { getAuthEntryIntent, getAuthRedirectParam } from '../../src/lib/authRedirect';
import { tDynamic } from '../../src/i18n';

export default function SignUpNameScreen(): JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ intent?: string; mode?: string; next?: string }>();
  const intent = getAuthEntryIntent(params.intent);
  const next = getAuthRedirectParam(params.next);
  const mode = params.mode === 'social' ? 'social' : 'email';
  const totalSteps = mode === 'social' ? 5 : 6;
  const [fullName, setFullName] = useState('');

  return (
    <AuthScreen
      footer={
        <AuthButton
          disabled={fullName.trim().length < 2}
          onPress={() => {
            if (mode === 'social') {
              router.push({
                pathname: '/(auth)/sign-up-phone',
                params: { fullName, intent, mode, next },
              });
              return;
            }
            router.push({ pathname: '/(auth)/sign-up-email', params: { fullName, intent, next } });
          }}
        >
          {tDynamic('common.continue')}
        </AuthButton>
      }
    >
      <PaperAuthHeader
        stepText={tDynamic('auth.stepOf', { step: 1, total: totalSteps })}
        onBackPress={() => router.back()}
      />
      <AuthProgressBar step={1} total={totalSteps} />

      <View style={{ gap: 24 }}>
        <AuthTitleBlock
          compact
          title={tDynamic('auth.nameQuestion')}
          subtitle={
            intent === 'verification'
              ? tDynamic('auth.nameVerificationSubtitle')
              : tDynamic('auth.nameProfileSubtitle')
          }
        />

        <AuthInput
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          placeholder={tDynamic('auth.fullNamePlaceholder')}
        />
      </View>
    </AuthScreen>
  );
}
