import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

type PaymentResultStatus = 'success' | 'failed';

type PaymentResultPayload = {
  status: PaymentResultStatus;
  title?: string;
  message?: string;
};

type AppOverlayContextValue = {
  showPaymentResult: (payload: PaymentResultPayload) => void;
  hidePaymentResult: () => void;
};

const AppOverlayContext = createContext<AppOverlayContextValue | null>(null);

export function AppOverlayProvider({ children }: PropsWithChildren): JSX.Element {
  const [paymentResult, setPaymentResult] = useState<PaymentResultPayload | null>(null);

  const hidePaymentResult = useCallback(() => {
    setPaymentResult(null);
  }, []);

  const showPaymentResult = useCallback((payload: PaymentResultPayload) => {
    setPaymentResult(payload);
  }, []);

  const value = useMemo<AppOverlayContextValue>(
    () => ({
      showPaymentResult,
      hidePaymentResult,
    }),
    [hidePaymentResult, showPaymentResult],
  );

  const isSuccess = paymentResult?.status === 'success';

  return (
    <AppOverlayContext.Provider value={value}>
      {children}
      <Modal
        transparent
        visible={Boolean(paymentResult)}
        animationType="fade"
        onRequestClose={hidePaymentResult}
      >
        <View className="flex-1 justify-end bg-black/40 px-4 pb-8">
          <View className="rounded-2xl bg-white p-5">
            <Text className={`text-lg font-bold ${isSuccess ? 'text-mint-700' : 'text-error'}`}>
              {paymentResult?.title ?? (isSuccess ? 'Pago procesado' : 'Pago fallido')}
            </Text>
            <Text className="mt-2 text-sm text-gray-600">
              {paymentResult?.message ??
                (isSuccess
                  ? 'Tu pago fue confirmado. Te avisaremos cuando el conductor confirme el viaje.'
                  : 'No pudimos procesar el pago. Podes intentar nuevamente desde tus metodos.')}
            </Text>
            <Pressable
              onPress={hidePaymentResult}
              className="mt-5 rounded-xl bg-primary-600 px-4 py-3"
            >
              <Text className="text-center font-semibold text-white">Aceptar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </AppOverlayContext.Provider>
  );
}

export function useAppOverlay(): AppOverlayContextValue {
  const context = useContext(AppOverlayContext);

  if (!context) {
    throw new Error('useAppOverlay must be used within AppOverlayProvider');
  }

  return context;
}
