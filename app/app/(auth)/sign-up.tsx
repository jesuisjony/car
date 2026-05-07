import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, TextInput, View } from 'react-native';

import { signUpSchema, type SignUpInput } from '@car/shared';

import { captureAnalyticsEvent } from '../../src/lib/analytics';
import { signUpWithEmail } from '../../src/lib/auth';
import { PhoneInput } from '../../src/components/PhoneInput';

export default function SignUpScreen(): JSX.Element {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      dni: '',
      phoneCountry: 'AR',
      phoneNumber: ''
    }
  });

  const selectedPhoneCountry = form.watch('phoneCountry') ?? 'AR';

  const onSubmit = form.handleSubmit(async (values) => {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await signUpWithEmail(values);

      captureAnalyticsEvent('user sign up submitted', {
        source: 'app_sign_up_screen',
        hasPhoneNumber: Boolean(values.phoneNumber?.trim())
      });

      router.replace('/(auth)/sign-in');
    } catch (error) {
      if (__DEV__) {
        router.replace('/(auth)/sign-in');
        return;
      }

      setErrorMessage(error instanceof Error ? error.message : 'Unable to create account right now');
    } finally {
      setIsSubmitting(false);
    }
  });

  const inputTestIds: Record<keyof SignUpInput, string> = {
    fullName: 'sign-up-full-name-input',
    email: 'sign-up-email-input',
    password: 'sign-up-password-input',
    dni: 'sign-up-dni-input'
  };

  return (
    <View className="flex-1 justify-center bg-brand-50 px-6">
      <Text className="mb-2 text-3xl font-bold text-brand-950">Create account</Text>
      <Text className="mb-6 text-sm text-slate-600">
        Argentina-first profile with DNI support and trust checks.
      </Text>

      {errorMessage ? <Text className="mb-3 text-sm text-red-600">{errorMessage}</Text> : null}

      {(['fullName', 'email', 'dni', 'password'] as const).map((fieldName) => (
        <Controller
          key={fieldName}
          control={form.control}
          name={fieldName}
          render={({ field: { onChange, value } }) => (
            <TextInput
              testID={inputTestIds[fieldName]}
              autoCapitalize={fieldName === 'fullName' ? 'words' : 'none'}
              secureTextEntry={fieldName === 'password'}
              onChangeText={onChange}
              placeholder={fieldName}
              value={value}
              className="mb-3 rounded-xl border border-slate-300 bg-white px-4 py-3"
            />
          )}
        />
      ))}

      <Controller
        control={form.control}
        name="phoneNumber"
        render={({ field: { onChange, onBlur, value } }) => (
          <PhoneInput
            testIDPrefix="sign-up-phone-input"
            value={value ?? ''}
            onChange={onChange}
            onBlur={onBlur}
            country={selectedPhoneCountry}
            onCountryChange={(country) => {
              form.setValue('phoneCountry', country, {
                shouldDirty: true,
                shouldValidate: true
              });
            }}
            error={form.formState.errors.phoneNumber?.message}
          />
        )}
      />

      <Pressable
        testID="sign-up-submit-button"
        onPress={onSubmit}
        disabled={isSubmitting}
        className="rounded-xl bg-accent px-4 py-3 disabled:opacity-60"
      >
        <Text className="text-center font-semibold text-white">
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Text>
      </Pressable>

      <Link testID="go-to-sign-in-link" href="/(auth)/sign-in" className="mt-4 text-center text-sm text-slate-700">
        Already registered? Sign in
      </Link>
    </View>
  );
}
