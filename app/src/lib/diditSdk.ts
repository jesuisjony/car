import * as WebBrowser from 'expo-web-browser';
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

async function openDiditVerificationUrl(verificationUrl: string): Promise<DiditSdkLaunchResult> {
  try {
    const result = await WebBrowser.openBrowserAsync(verificationUrl, {
      controlsColor: '#111111',
      dismissButtonStyle: 'close',
      enableBarCollapsing: true,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
      showInRecents: false,
      showTitle: true,
      toolbarColor: '#ffffff',
    });

    if (
      result.type === WebBrowser.WebBrowserResultType.CANCEL ||
      result.type === WebBrowser.WebBrowserResultType.DISMISS
    ) {
      return { type: 'cancelled' };
    }

    return { type: 'opened_url' };
  } catch (error) {
    try {
      await Linking.openURL(verificationUrl);
      return { type: 'opened_url' };
    } catch (fallbackError) {
      const message =
        fallbackError instanceof Error
          ? fallbackError.message
          : error instanceof Error
            ? error.message
            : 'Could not open Didit verification URL.';

      return {
        type: 'failed',
        message,
        errorType: 'browser_unavailable',
      };
    }
  }
}

export async function startDiditVerification(
  input: DiditSdkLaunchInput,
): Promise<DiditSdkLaunchResult> {
  if (!shouldUseNativeSdk()) {
    return await openDiditVerificationUrl(input.verificationUrl);
  }

  if (!input.sessionToken.trim()) {
    return await openDiditVerificationUrl(input.verificationUrl);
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
      return await openDiditVerificationUrl(input.verificationUrl);
    }

    return {
      type: 'failed',
      message: error instanceof Error ? error.message : 'Didit SDK failed unexpectedly.',
      errorType: 'unknown',
    };
  }
}
