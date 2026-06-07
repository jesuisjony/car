import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@car/ui';

import {
  InfoRow,
  PrimaryButton,
  SecondaryButton,
  SheetHandle,
} from '../components/request/PaperRequestFlow';
import { useAppThemeColors } from '../lib/themeColors';
import { FloatingGlassBottomSheetBackground } from '../components/sheets/FloatingGlassBottomSheetBackground';
import {
  floatingBottomSheetMetrics,
  floatingBottomSheetSurfaceStyle,
  getFloatingBottomSheetBottomGap,
} from '../components/sheets/floatingBottomSheet';
import { useBottomSheetAppearHaptic } from '../lib/haptics';

type PaymentResultStatus = 'success' | 'failed';

type PaymentResultPayload = {
  status: PaymentResultStatus;
  title?: string;
  message?: string;
};

type MessageActionsPayload = {
  participantName?: string;
  onViewTrip?: () => void;
  onReport?: () => void;
  onBlock?: () => void;
};

type AppOverlayContextValue = {
  showPaymentResult: (payload: PaymentResultPayload) => void;
  hidePaymentResult: () => void;
  showMessageActions: (payload?: MessageActionsPayload) => void;
  hideMessageActions: () => void;
};

const AppOverlayContext = createContext<AppOverlayContextValue | null>(null);

function createOverlayStyles(colors: ReturnType<typeof useAppThemeColors>) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(28, 28, 28, 0.28)',
    },
    sheet: {
      minHeight: 560,
      paddingTop: floatingBottomSheetMetrics.paddingTop,
      paddingHorizontal: floatingBottomSheetMetrics.paddingHorizontal,
      paddingBottom: floatingBottomSheetMetrics.paddingBottom,
      ...floatingBottomSheetSurfaceStyle,
      borderColor: colors.headerBorder,
    },
    messageSheet: {
      paddingTop: floatingBottomSheetMetrics.paddingTop,
      paddingHorizontal: floatingBottomSheetMetrics.paddingHorizontal,
      paddingBottom: floatingBottomSheetMetrics.paddingBottom,
      ...floatingBottomSheetSurfaceStyle,
      borderColor: colors.headerBorder,
    },
    sheetContent: {
      gap: 16,
    },
    messageSheetContent: {
      gap: 12,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      flex: 1,
      color: colors.primary,
      fontSize: 22,
      lineHeight: 28,
      fontWeight: '800',
    },
    visual: {
      height: 142,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      backgroundColor: colors.subtle,
    },
    successVisual: {
      borderColor: colors.accent,
    },
    visualIcon: {
      width: 54,
      height: 54,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 999,
      backgroundColor: colors.muted,
    },
    successIcon: {
      backgroundColor: colors.accent,
    },
    visualTitle: {
      color: colors.primary,
      fontSize: 17,
      lineHeight: 22,
      fontWeight: '800',
    },
    message: {
      color: colors.secondary,
      fontSize: 15,
      lineHeight: 21,
      fontWeight: '500',
    },
    detailCard: {
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      backgroundColor: colors.subtle,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
    },
    detailNote: {
      color: colors.secondary,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '500',
    },
    receiptNote: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      backgroundColor: colors.subtle,
    },
    spacer: {
      flexGrow: 1,
    },
    actionRow: {
      minHeight: 52,
      justifyContent: 'center',
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    actionRowText: {
      color: colors.primary,
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '700',
    },
    destructiveText: {
      color: colors.danger,
    },
  });
}

export function AppOverlayProvider({ children }: PropsWithChildren): JSX.Element {
  const colors = useAppThemeColors();
  const styles = useMemo(() => createOverlayStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [paymentResult, setPaymentResult] = useState<PaymentResultPayload | null>(null);
  const [messageActions, setMessageActions] = useState<MessageActionsPayload | null>(null);
  const floatingSheetOverlayStyle = useMemo(
    () => ({
      paddingHorizontal: floatingBottomSheetMetrics.horizontalInset,
      paddingBottom: getFloatingBottomSheetBottomGap(insets.bottom),
    }),
    [insets.bottom],
  );

  useBottomSheetAppearHaptic(Boolean(paymentResult));
  useBottomSheetAppearHaptic(Boolean(messageActions));

  const hidePaymentResult = useCallback(() => {
    setPaymentResult(null);
  }, []);

  const showPaymentResult = useCallback((payload: PaymentResultPayload) => {
    setPaymentResult(payload);
  }, []);

  const hideMessageActions = useCallback(() => {
    setMessageActions(null);
  }, []);

  const showMessageActions = useCallback((payload?: MessageActionsPayload) => {
    setMessageActions(payload ?? {});
  }, []);

  const value = useMemo<AppOverlayContextValue>(
    () => ({
      showPaymentResult,
      hidePaymentResult,
      showMessageActions,
      hideMessageActions,
    }),
    [hideMessageActions, hidePaymentResult, showMessageActions, showPaymentResult],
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
        <View style={[styles.overlay, floatingSheetOverlayStyle]}>
          <View style={styles.sheet}>
            <FloatingGlassBottomSheetBackground />
            <View testID="payment-result-sheet" style={styles.sheetContent}>
              <SheetHandle />
              <View style={styles.header}>
                <Text style={styles.title}>
                  {paymentResult?.title ??
                    (isSuccess ? 'Pago procesado' : 'No pudimos procesar el pago')}
                </Text>
                <Pressable onPress={hidePaymentResult} accessibilityRole="button">
                  <Icon name="x" size={22} color={colors.secondary} strokeWidth={2.5} />
                </Pressable>
              </View>

              <View style={[styles.visual, isSuccess ? styles.successVisual : null]}>
                <View style={[styles.visualIcon, isSuccess ? styles.successIcon : null]}>
                  <Icon
                    name={isSuccess ? 'circleCheck' : 'circleAlert'}
                    size={32}
                    color={colors.primary}
                    strokeWidth={2.25}
                  />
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

              <PrimaryButton testID="payment-result-primary-button" onPress={hidePaymentResult}>
                {isSuccess ? 'Continuar' : 'Intentar de nuevo'}
              </PrimaryButton>
              {!isSuccess ? (
                <SecondaryButton onPress={hidePaymentResult}>Usar otra tarjeta</SecondaryButton>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        transparent
        visible={Boolean(messageActions)}
        animationType="fade"
        onRequestClose={hideMessageActions}
      >
        <View style={[styles.overlay, floatingSheetOverlayStyle]}>
          <View style={styles.messageSheet}>
            <FloatingGlassBottomSheetBackground />
            <View style={styles.messageSheetContent}>
              <SheetHandle />
              <View style={styles.header}>
                <Text style={styles.title}>Acciones del mensaje</Text>
                <Pressable onPress={hideMessageActions} accessibilityRole="button">
                  <Icon name="x" size={22} color={colors.secondary} strokeWidth={2.5} />
                </Pressable>
              </View>
              {messageActions?.participantName ? (
                <Text style={styles.message}>
                  Conversación con {messageActions.participantName}
                </Text>
              ) : null}
              <MessageActionRow
                styles={styles}
                label="Ver contexto del viaje"
                onPress={() => {
                  hideMessageActions();
                  messageActions?.onViewTrip?.();
                }}
              />
              <MessageActionRow
                styles={styles}
                label="Reportar conversación"
                onPress={() => {
                  hideMessageActions();
                  messageActions?.onReport?.();
                }}
              />
              <MessageActionRow
                styles={styles}
                label="Bloquear contacto"
                destructive
                onPress={() => {
                  hideMessageActions();
                  messageActions?.onBlock?.();
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </AppOverlayContext.Provider>
  );
}

function MessageActionRow({
  styles,
  label,
  destructive,
  onPress,
}: {
  styles: ReturnType<typeof createOverlayStyles>;
  label: string;
  destructive?: boolean;
  onPress: () => void;
}): JSX.Element {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.actionRow}>
      <Text style={[styles.actionRowText, destructive ? styles.destructiveText : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function useAppOverlay(): AppOverlayContextValue {
  const context = useContext(AppOverlayContext);

  if (!context) {
    throw new Error('useAppOverlay must be used within AppOverlayProvider');
  }

  return context;
}
