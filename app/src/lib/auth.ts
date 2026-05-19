import {
  DEFAULT_PHONE_COUNTRY,
  type AuthProvider,
  type PhoneOtpChannel,
  type SignInInput,
  type SignUpInput,
  type SupportedPhoneCountry,
} from '@car/shared';

import { identifyAnalyticsUser, resetAnalyticsUser } from './analytics';
import { apiRequest } from './api';
import { authClient } from './auth-client';

type LoginResponse = {
  user: {
    id: string;
    email: string;
    fullName?: string;
    phoneNumber?: string;
    phoneNumberVerified?: boolean;
    verificationStatus?: string;
  };
  session: {
    id: string;
  };
};

type AuthSessionResponse = {
  user: {
    id: string;
    email: string;
    name?: string | null;
    fullName?: string | null;
    phoneNumber?: string | null;
    phoneNumberVerified?: boolean | null;
    verificationStatus?: string | null;
  };
  session: {
    id: string;
  };
};

type AuthActionResult = {
  error: {
    message?: string;
  } | null;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function toLoginResponse(session: AuthSessionResponse): LoginResponse {
  return {
    user: {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName ?? session.user.name ?? undefined,
      phoneNumber: session.user.phoneNumber ?? undefined,
      phoneNumberVerified: session.user.phoneNumberVerified ?? undefined,
      verificationStatus: session.user.verificationStatus ?? undefined,
    },
    session: {
      id: session.session.id,
    },
  };
}

async function requireSession(): Promise<AuthSessionResponse> {
  const result = await authClient.getSession();

  if (result.error || !result.data) {
    throw new Error(result.error?.message ?? 'No active session was created');
  }

  return result.data as AuthSessionResponse;
}

function identifySessionUser(session: AuthSessionResponse, authProvider: string): void {
  identifyAnalyticsUser(session.user.id, {
    authProvider,
    hasPhoneNumber: Boolean(session.user.phoneNumber),
    phoneNumberVerified: Boolean(session.user.phoneNumberVerified),
    verificationStatus: session.user.verificationStatus ?? null,
  });
}

async function assertAuthAction(result: AuthActionResult, fallbackMessage: string): Promise<void> {
  if (result.error) {
    throw new Error(result.error.message ?? fallbackMessage);
  }
}

async function updateProfileAfterSignUp(input: SignUpInput): Promise<void> {
  await apiRequest('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify({
      fullName: input.fullName,
      phoneCountry: input.phoneCountry ?? DEFAULT_PHONE_COUNTRY,
      phoneNumber: input.phoneNumber,
    }),
  });
}

export function useAuthSession() {
  const session = authClient.useSession();

  return {
    ...session,
    isAuthenticated: Boolean(session.data?.session?.id),
    user: session.data?.user ?? null,
  };
}

export async function signInWithEmail(input: SignInInput): Promise<LoginResponse> {
  try {
    await assertAuthAction(
      await authClient.signIn.email({
        email: input.email,
        password: input.password,
      }),
      'Could not sign in with email and password',
    );

    const session = await requireSession();
    identifySessionUser(session, 'email_password');
    return toLoginResponse(session);
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Could not sign in with email and password'));
  }
}

export async function signUpWithEmail(input: SignUpInput): Promise<LoginResponse> {
  try {
    await assertAuthAction(
      await authClient.signUp.email({
        email: input.email,
        password: input.password,
        name: input.fullName,
      }),
      'Could not create your account',
    );

    await updateProfileAfterSignUp(input);

    const session = await requireSession();
    identifySessionUser(session, 'email_password');
    return toLoginResponse(session);
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Could not create your account'));
  }
}

export async function startSocialSignIn(
  provider: Extract<AuthProvider, 'google' | 'apple' | 'telegram'>,
): Promise<void> {
  if (provider === 'telegram') {
    throw new Error('Telegram sign-in has not been migrated to the Better Auth client yet');
  }

  await assertAuthAction(
    await authClient.signIn.social({
      provider,
      callbackURL: '/',
    }),
    `Could not start ${provider} sign-in`,
  );

  const session = await authClient.getSession();

  if (session.data) {
    identifySessionUser(session.data as AuthSessionResponse, provider);
  }
}

export async function signOut(): Promise<void> {
  const result = await authClient.signOut();

  if (result.error) {
    throw new Error(result.error.message ?? 'Could not sign out');
  }

  resetAnalyticsUser();
}

export async function sendPhoneOtp(
  phoneNumber: string,
  channel: PhoneOtpChannel,
  phoneCountry: SupportedPhoneCountry = DEFAULT_PHONE_COUNTRY,
): Promise<void> {
  await apiRequest('/auth/phone/send-otp', {
    method: 'POST',
    body: JSON.stringify({
      phoneNumber,
      phoneCountry,
      channel,
    }),
  });
}

export async function verifyPhoneOtp(phoneNumber: string, code: string): Promise<void> {
  await apiRequest('/auth/phone/verify', {
    method: 'POST',
    body: JSON.stringify({
      phoneNumber,
      code,
    }),
  });
}
