import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { startDiditVerification } from '../../../src/lib/diditSdk';
import { useCarBooleanFeatureFlag } from '../../../src/lib/analytics';
import { createDiditKycSession, getDiditKycStatus } from '../../../src/lib/verification';
import { clearSessionTokens, useSessionStore } from '../../../src/store/session';

export default function ProfileTab(): JSX.Element {
  const accessToken = useSessionStore((state) => state.accessToken);
  const [isStartingVerification, setIsStartingVerification] = useState(false);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [kycMessage, setKycMessage] = useState<string | null>(null);
  const diditFlowEnabled = useCarBooleanFeatureFlag('enableDiditKycFlow');

  const demoUserId = process.env.EXPO_PUBLIC_KYC_USER_ID;

  const handleStartDidit = async (): Promise<void> => {
    if (!demoUserId) {
      setKycMessage('Missing EXPO_PUBLIC_KYC_USER_ID. Set it to an existing API user UUID first.');
      return;
    }

    if (!diditFlowEnabled) {
      setKycMessage('Didit KYC is temporarily disabled by feature flag.');
      return;
    }

    if (!consentAccepted) {
      setKycMessage('Please accept verification consent before starting Didit KYC.');
      return;
    }

    setIsStartingVerification(true);
    setKycMessage(null);

    try {
      const response = await createDiditKycSession({
        userId: demoUserId,
        consentVersion: 'v1.0.0',
        language: 'es'
      });

      const sdkResult = await startDiditVerification({
        sessionToken: response.sessionToken,
        verificationUrl: response.verificationUrl,
        languageCode: 'es'
      });

      if (sdkResult.type === 'completed') {
        setKycMessage(
          `Verification flow completed with ${sdkResult.sessionStatus}. Final status is confirmed by webhook processing.`
        );
      } else if (sdkResult.type === 'cancelled') {
        setKycMessage('Verification was cancelled. You can retry when ready.');
      } else if (sdkResult.type === 'failed') {
        setKycMessage(`Didit SDK error (${sdkResult.errorType}): ${sdkResult.message}`);
      } else {
        setKycMessage('Opened Didit verification page in browser (web fallback).');
      }
    } catch (error) {
      setKycMessage(error instanceof Error ? error.message : 'Could not start Didit verification.');
    } finally {
      setIsStartingVerification(false);
    }
  };

  const handleRefreshDiditStatus = async (): Promise<void> => {
    if (!demoUserId) {
      setKycMessage('Missing EXPO_PUBLIC_KYC_USER_ID.');
      return;
    }

    setIsRefreshingStatus(true);

    try {
      const response = await getDiditKycStatus(demoUserId);
      const providerStatus = response.providerStatus ?? 'No provider status yet';
      setKycMessage(`Local status: ${response.localStatus}. Provider status: ${providerStatus}.`);
    } catch (error) {
      setKycMessage(error instanceof Error ? error.message : 'Could not refresh KYC status.');
    } finally {
      setIsRefreshingStatus(false);
    }
  };

  return (
    <View testID="profile-screen" className="flex-1 bg-cream-50 px-5 py-12">
      <Text testID="profile-screen-title" className="text-2xl font-bold text-gray-800">Profile and trust</Text>
      <Text className="mt-2 text-gray-600">DNI, selfie, and vehicle checks live in Integrations AR workflows.</Text>
      <Text testID="profile-session-status" className="mt-6 rounded-lg bg-white px-3 py-2 text-xs text-gray-700">
        Session token: {accessToken ? 'Active' : 'Missing'}
      </Text>
      <Pressable testID="profile-sign-out-button" className="mt-6 rounded-xl bg-gray-800 px-4 py-3" onPress={clearSessionTokens}>
        <Text className="text-center font-semibold text-white">Sign out</Text>
      </Pressable>

      <View className="mt-8 rounded-xl border border-gray-200 bg-white p-4">
        <Text className="text-base font-semibold text-gray-800">Didit KYC</Text>
        <Text className="mt-2 text-xs text-gray-600">
          This setup uses the native Didit SDK on iOS/Android and browser fallback on web.
        </Text>
        {!diditFlowEnabled ? (
          <Text className="mt-2 text-xs font-medium text-amber-700">
            Didit KYC is disabled by feature flag.
          </Text>
        ) : null}
        <Text className="mt-2 text-xs text-gray-600">
          By continuing, you consent to document, selfie, and liveness verification processing.
        </Text>
        <Pressable
          testID="profile-didit-consent-toggle"
          className={`mt-3 rounded-xl border px-3 py-2 ${consentAccepted ? 'border-mint-500 bg-mint-50' : 'border-gray-200 bg-gray-50'}`}
          onPress={() => {
            setConsentAccepted((previous) => !previous);
          }}
        >
          <Text className={`text-xs font-medium ${consentAccepted ? 'text-mint-700' : 'text-gray-700'}`}>
            {consentAccepted ? 'Consent accepted' : 'Tap to accept consent before verification'}
          </Text>
        </Pressable>
        <Pressable
          testID="profile-start-didit-button"
          className="mt-4 rounded-xl bg-primary-600 px-4 py-3"
          onPress={() => {
            void handleStartDidit();
          }}
          disabled={isStartingVerification || !diditFlowEnabled}
        >
          <Text className="text-center font-semibold text-white">
            {isStartingVerification ? 'Starting verification...' : 'Start Didit verification'}
          </Text>
        </Pressable>
        <Pressable
          testID="profile-refresh-didit-status-button"
          className="mt-3 rounded-xl bg-gray-100 px-4 py-3"
          onPress={() => {
            void handleRefreshDiditStatus();
          }}
          disabled={isRefreshingStatus}
        >
          <Text className="text-center font-semibold text-gray-800">
            {isRefreshingStatus ? 'Refreshing status...' : 'Refresh Didit status'}
          </Text>
        </Pressable>
        {kycMessage ? (
          <Text testID="profile-didit-status-message" className="mt-3 text-xs text-gray-700">
            {kycMessage}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
