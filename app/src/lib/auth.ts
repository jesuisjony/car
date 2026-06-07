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
import { isStaticDemoMode } from './demoMode';
import { queryClient } from './queryClient';
import { signInStaticDemo, signOutStaticDemo, useStaticDemoSession } from './staticDemoAuth';
import { changeAppLanguage, isLanguageCode } from '../i18n';

type LoginResponse = {
  user: {
    id: string;
    email: string;
    fullName?: string;
    phoneNumber?: string;
    phoneNumberVerified?: boolean;
    verificationStatus?: string;
    preferredLanguage?: string;
  };
  session: {
    id: string;
  };
};

type AuthSessionResponse = {
  user: {
    id: string;
    email: string;
    emailVerified?: boolean | null;
    name?: string | null;
    fullName?: string | null;
    phoneNumber?: string | null;
    phoneNumberVerified?: boolean | null;
    verificationStatus?: string | null;
    preferredLanguage?: string | null;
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

type OtpSendResponse = {
  success: boolean;
  alreadyVerified?: boolean;
  devCode?: string;
};

export type EmailVerificationConfirmResponse = {
  success: boolean;
  email: string;
  emailVerified: boolean;
};

type SignupEmailOtpVerifyResponse = {
  success: boolean;
  token: string;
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
      preferredLanguage: session.user.preferredLanguage ?? undefined,
    },
    session: {
      id: session.session.id,
    },
  };
}

function logDevOtp(label: string, code: string | undefined): void {
  if (__DEV__ && code) {
    console.log(`[dev otp] ${label}: ${code}`);
  }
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

function applyServerLanguageIfPresent(preferredLanguage?: string): void {
  if (preferredLanguage && isLanguageCode(preferredLanguage)) {
    // Fire and forget — user experience is already updated locally if they just chose a language
    void changeAppLanguage(preferredLanguage);
  }
}

async function assertAuthAction(result: AuthActionResult, fallbackMessage: string): Promise<void> {
  if (result.error) {
    throw new Error(result.error.message ?? fallbackMessage);
  }
}

type EmailSignUpInput = SignUpInput & {
  emailVerificationToken?: string;
};

export async function updateAuthenticatedProfile(input: {
  fullName?: string;
  phoneCountry?: SupportedPhoneCountry;
  phoneNumber?: string;
  bio?: string;
}): Promise<void> {
  await apiRequest('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify({
      fullName: input.fullName,
      phoneCountry: input.phoneCountry ?? DEFAULT_PHONE_COUNTRY,
      phoneNumber: input.phoneNumber,
      bio: input.bio,
    }),
  });
}

async function updateProfileAfterSignUp(input: SignUpInput): Promise<void> {
  await updateAuthenticatedProfile(input);
}

export function useAuthSession() {
  if (isStaticDemoMode()) {
    return useStaticDemoSession();
  }

  const session = authClient.useSession();
  const user = session.data?.user as AuthSessionResponse['user'] | undefined;

  return {
    ...session,
    isAuthenticated: Boolean(session.data?.session?.id),
    user: user ?? null,
  };
}

export async function signInWithEmail(input: SignInInput): Promise<LoginResponse> {
  if (isStaticDemoMode()) {
    const session = await signInStaticDemo(input);
    identifyAnalyticsUser(session.user.id, {
      authProvider: 'email_password',
      hasPhoneNumber: Boolean(session.user.phoneNumber),
      phoneNumberVerified: Boolean(session.user.phoneNumberVerified),
      verificationStatus: session.user.verificationStatus ?? null,
    });

    return {
      user: {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
        phoneNumber: session.user.phoneNumber,
        phoneNumberVerified: session.user.phoneNumberVerified,
        verificationStatus: session.user.verificationStatus,
        preferredLanguage: session.user.preferredLanguage,
      },
      session: session.session,
    };
  }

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
    const response = toLoginResponse(session);
    applyServerLanguageIfPresent(response.user.preferredLanguage);
    return response;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Could not sign in with email and password'));
  }
}

export async function signUpWithEmail(input: EmailSignUpInput): Promise<LoginResponse> {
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

    if (input.emailVerificationToken) {
      await confirmSignupEmailVerification(input.email, input.emailVerificationToken);
    }

    const session = await requireSession();
    identifySessionUser(session, 'email_password');
    const response = toLoginResponse(session);
    applyServerLanguageIfPresent(response.user.preferredLanguage);
    return response;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Could not create your account'));
  }
}

export async function startSocialSignIn(
  provider: Extract<AuthProvider, 'google' | 'apple' | 'telegram'>,
  callbackURL = '/',
): Promise<void> {
  if (provider === 'telegram') {
    throw new Error('Telegram sign-in has not been migrated to the Better Auth client yet');
  }

  await assertAuthAction(
    await authClient.signIn.social({
      provider,
      callbackURL,
    }),
    `Could not start ${provider} sign-in`,
  );

  const session = await authClient.getSession();

  if (session.data) {
    identifySessionUser(session.data as AuthSessionResponse, provider);
    const lang = (session.data as AuthSessionResponse).user?.preferredLanguage ?? undefined;
    applyServerLanguageIfPresent(lang);
  }
}

export async function signOut(): Promise<void> {
  if (isStaticDemoMode()) {
    signOutStaticDemo();
    queryClient.clear();
    resetAnalyticsUser();
    return;
  }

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
  const response = await apiRequest<OtpSendResponse>('/auth/phone/send-otp', {
    method: 'POST',
    body: JSON.stringify({
      phoneNumber,
      phoneCountry,
      channel,
    }),
  });

  logDevOtp(`Phone OTP for ${phoneNumber}`, response.devCode);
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

export async function sendEmailVerificationOtp(): Promise<OtpSendResponse> {
  const response = await apiRequest<OtpSendResponse>('/auth/email/send-otp', {
    method: 'POST',
  });

  logDevOtp('Email OTP', response.devCode);

  return response;
}

export async function verifyEmailVerificationOtp(code: string): Promise<void> {
  await apiRequest('/auth/email/verify-otp', {
    method: 'POST',
    body: JSON.stringify({
      code,
    }),
  });
}

export async function sendSignupEmailOtp(email: string): Promise<OtpSendResponse> {
  const response = await apiRequest<OtpSendResponse>('/auth/signup/email/send-otp', {
    method: 'POST',
    body: JSON.stringify({
      email,
    }),
  });

  logDevOtp(`Signup email OTP for ${email}`, response.devCode);

  return response;
}

export async function verifySignupEmailOtp(email: string, code: string): Promise<string> {
  const response = await apiRequest<SignupEmailOtpVerifyResponse>('/auth/signup/email/verify-otp', {
    method: 'POST',
    body: JSON.stringify({
      email,
      code,
    }),
  });

  return response.token;
}

export async function confirmSignupEmailVerification(
  email: string,
  token: string,
): Promise<EmailVerificationConfirmResponse> {
  return await apiRequest<EmailVerificationConfirmResponse>('/auth/signup/email/confirm-verified', {
    method: 'POST',
    body: JSON.stringify({
      email,
      token,
    }),
  });
}
