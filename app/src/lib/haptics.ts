import { useEffect, useRef } from 'react';
import { Platform, Vibration } from 'react-native';

export function triggerSelectionHaptic(): void {
  if (Platform.OS === 'web') {
    return;
  }

  Vibration.vibrate(10);
}

export function triggerNavItemHaptic(): void {
  if (Platform.OS === 'web') {
    return;
  }

  Vibration.vibrate(6);
}

export function triggerBottomSheetAppearHaptic(): void {
  triggerSelectionHaptic();
}

export function useBottomSheetAppearHaptic(isVisible = true): void {
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (!isVisible) {
      wasVisibleRef.current = false;
      return;
    }

    if (wasVisibleRef.current) {
      return;
    }

    wasVisibleRef.current = true;
    triggerBottomSheetAppearHaptic();
  }, [isVisible]);
}
