import { Linking, Platform } from 'react-native';

export type DiditSdkLaunchInput = {
  sessionToken: string;
  verificationUrl: string;
  languageCode?: string;
};

export type DiditSdkLaunchResult =
  | {
      type: 'completed';
      sessionId: string;
      sessionStatus: string;
    }
  | {
      type: 'cancelled';
    }
  | {
      type: 'failed';
      message: string;
      errorType: string;
    }
  | {
      type: 'opened_url';
    };

function shouldUseNativeSdk(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export async function startDiditVerification(
  input: DiditSdkLaunchInput,
): Promise<DiditSdkLaunchResult> {
  if (!shouldUseNativeSdk()) {
    await Linking.openURL(input.verificationUrl);
    return { type: 'opened_url' };
  }

  try {
    const sdk = await import('@didit-protocol/sdk-react-native');

    const result = await sdk.startVerification(input.sessionToken, {
      languageCode: input.languageCode ?? 'es',
      loggingEnabled: false,
    });

    if (result.type === 'completed') {
      return {
        type: 'completed',
        sessionId: result.session.sessionId,
        sessionStatus: String(result.session.status),
      };
    }

    if (result.type === 'cancelled') {
      return { type: 'cancelled' };
    }

    return {
      type: 'failed',
      message: result.error.message,
      errorType: result.error.type,
    };
  } catch (error) {
    if (input.verificationUrl) {
      await Linking.openURL(input.verificationUrl);
      return { type: 'opened_url' };
    }

    return {
      type: 'failed',
      message: error instanceof Error ? error.message : 'Didit SDK failed unexpectedly.',
      errorType: 'unknown',
    };
  }
}
