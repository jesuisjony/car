declare module 'react-native-safe-area-context' {
  import type { PropsWithChildren } from 'react';

  export type EdgeInsets = {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };

  export function SafeAreaProvider({ children }: PropsWithChildren): JSX.Element;
  export function useSafeAreaInsets(): EdgeInsets;
}
