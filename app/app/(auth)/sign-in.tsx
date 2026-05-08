import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, TextInput, View } from 'react-native';

import { signInSchema, type SignInInput } from '@car/shared';

import { captureAnalyticsEvent, identifyAnalyticsUser } from '../../src/lib/analytics';
import { signInWithEmail, startSocialSignIn } from '../../src/lib/auth';
import { setSessionTokens } from '../../src/store/session';

export default function SignInScreen(): JSX.Element {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSocialSubmitting, setIsSocialSubmitting] = useState<
    null | 'google' | 'apple' | 'telegram'
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setErrorMessage(null);
    setIsSubmitting(true);

    const distinctId = `user-${values.email.toLowerCase()}`;

    try {
      const loginResult = await signInWithEmail(values);

      identifyAnalyticsUser(distinctId, {
        email: values.email.toLowerCase(),
      });

      captureAnalyticsEvent('user signed in', {
        source: 'app_sign_in_screen',
        provider: 'email_password',
      });

      setSessionTokens({
        accessToken: loginResult.session.id,
        refreshToken: loginResult.session.id,
      });

      router.replace('/(root)/(tabs)');
    } catch (error) {
      if (__DEV__) {
        setSessionTokens({
          accessToken: `demo-access-${values.email}`,
          refreshToken: 'demo-refresh-token',
        });
        router.replace('/(root)/(tabs)');
        return;
      }

      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign in right now');
    } finally {
      setIsSubmitting(false);
    }
  });

  const handleSocialSignIn = async (provider: 'google' | 'apple' | 'telegram'): Promise<void> => {
    setErrorMessage(null);
    setIsSocialSubmitting(provider);

    try {
      await startSocialSignIn(provider);

      captureAnalyticsEvent('social auth started', {
        source: 'app_sign_in_screen',
        provider,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to start social login');
    } finally {
      setIsSocialSubmitting(null);
    }
  };

  return (
    <View className="flex-1 justify-center bg-brand-50 px-6">
      <Text className="mb-2 text-3xl font-bold text-brand-950">Welcome back</Text>
      <Text className="mb-6 text-sm text-slate-600">Sign in to find or publish rides.</Text>

      {errorMessage ? <Text className="mb-3 text-sm text-red-600">{errorMessage}</Text> : null}

      <Controller
        control={form.control}
        name="email"
        render={({ field: { onChange, value } }) => (
          <TextInput
            testID="sign-in-email-input"
            autoCapitalize="none"
            keyboardType="email-address"
            onChangeText={onChange}
            placeholder="you@example.com"
            value={value}
            className="mb-3 rounded-xl border border-slate-300 bg-white px-4 py-3"
          />
        )}
      />
      {form.formState.errors.email ? (
        <Text className="mb-2 text-xs text-red-600">{form.formState.errors.email.message}</Text>
      ) : null}

      <Controller
        control={form.control}
        name="password"
        render={({ field: { onChange, value } }) => (
          <TextInput
            testID="sign-in-password-input"
            secureTextEntry
            onChangeText={onChange}
            placeholder="Your password"
            value={value}
            className="mb-3 rounded-xl border border-slate-300 bg-white px-4 py-3"
          />
        )}
      />
      {form.formState.errors.password ? (
        <Text className="mb-2 text-xs text-red-600">{form.formState.errors.password.message}</Text>
      ) : null}

      <Pressable
        testID="sign-in-submit-button"
        onPress={onSubmit}
        disabled={isSubmitting}
        className="rounded-xl bg-brand-700 px-4 py-3 disabled:opacity-70"
      >
        <Text className="text-center font-semibold text-white">
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Text>
      </Pressable>

      <View className="mt-4 gap-2">
        <Pressable
          onPress={() => {
            void handleSocialSignIn('google');
          }}
          disabled={isSocialSubmitting !== null}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3"
        >
          <Text className="text-center font-semibold text-slate-900">
            {isSocialSubmitting === 'google' ? 'Opening Google...' : 'Continue with Google'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void handleSocialSignIn('apple');
          }}
          disabled={isSocialSubmitting !== null}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3"
        >
          <Text className="text-center font-semibold text-slate-900">
            {isSocialSubmitting === 'apple' ? 'Opening Apple...' : 'Continue with Apple'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void handleSocialSignIn('telegram');
          }}
          disabled={isSocialSubmitting !== null}
          className="rounded-xl border border-slate-300 bg-white px-4 py-3"
        >
          <Text className="text-center font-semibold text-slate-900">
            {isSocialSubmitting === 'telegram' ? 'Opening Telegram...' : 'Continue with Telegram'}
          </Text>
        </Pressable>
      </View>

      <Link href="/(auth)/phone-verify" className="mt-4 text-center text-sm text-brand-800">
        Verify phone with SMS or WhatsApp
      </Link>

      <Link
        testID="go-to-sign-up-link"
        href="/(auth)/sign-up"
        className="mt-4 text-center text-sm text-slate-700"
      >
        Need an account? Create one
      </Link>
    </View>
  );
}
