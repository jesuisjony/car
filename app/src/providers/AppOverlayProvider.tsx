import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  InfoRow,
  PrimaryButton,
  SecondaryButton,
  SheetHandle,
  requestColors,
} from '../components/request/PaperRequestFlow';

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
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <SheetHandle />
            <View style={styles.header}>
              <Text style={styles.title}>
                {paymentResult?.title ??
                  (isSuccess ? 'Pago procesado' : 'No pudimos procesar el pago')}
              </Text>
              <Pressable onPress={hidePaymentResult} accessibilityRole="button">
                <Text style={styles.close}>×</Text>
              </Pressable>
            </View>

            <View style={[styles.visual, isSuccess ? styles.successVisual : null]}>
              <View style={[styles.visualIcon, isSuccess ? styles.successIcon : null]}>
                <Text style={styles.visualIconText}>{isSuccess ? '✓' : '×'}</Text>
              </View>
              <Text style={styles.visualTitle}>
                {isSuccess ? 'Pago de reserva confirmado' : 'Transacción rechazada'}
              </Text>
            </View>

            <Text style={styles.message}>
              {paymentResult?.message ??
                (isSuccess
                  ? 'Ya podés continuar. Le avisamos al conductor que solicitaste un asiento.'
                  : 'La tarjeta no autorizó el cobro del asiento y la comisión. No se solicitó el viaje todavía.')}
            </Text>

            <View style={styles.detailCard}>
              <InfoRow label="Asiento" value="ARS 2.500" />
              <InfoRow label="Comisión 12%" value="ARS 300" />
              <View style={styles.divider} />
              {isSuccess ? (
                <InfoRow label="Total pagado" value="ARS 2.800" />
              ) : (
                <Text style={styles.detailNote}>Probá nuevamente o agregá otra tarjeta.</Text>
              )}
            </View>

            {isSuccess ? (
              <View style={styles.receiptNote}>
                <Text style={styles.detailNote}>
                  Te mandamos el comprobante al email de tu cuenta.
                </Text>
              </View>
            ) : null}

            <View style={styles.spacer} />

            <PrimaryButton onPress={hidePaymentResult}>
              {isSuccess ? 'Continuar' : 'Intentar de nuevo'}
            </PrimaryButton>
            {!isSuccess ? (
              <SecondaryButton onPress={hidePaymentResult}>Usar otra tarjeta</SecondaryButton>
            ) : null}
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

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(28, 28, 28, 0.28)',
  },
  sheet: {
    minHeight: 560,
    gap: 16,
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 24,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderColor: requestColors.border,
    backgroundColor: requestColors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    color: requestColors.primary,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
  },
  close: {
    color: requestColors.secondary,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '800',
  },
  visual: {
    height: 142,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.subtle,
  },
  successVisual: {
    borderColor: requestColors.accent,
  },
  visualIcon: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: requestColors.muted,
  },
  successIcon: {
    backgroundColor: requestColors.accent,
  },
  visualIconText: {
    color: requestColors.primary,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
  },
  visualTitle: {
    color: requestColors.primary,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },
  message: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
  },
  detailCard: {
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.subtle,
  },
  divider: {
    height: 1,
    backgroundColor: requestColors.border,
  },
  detailNote: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  receiptNote: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.subtle,
  },
  spacer: {
    flexGrow: 1,
  },
});
