import type { PropsWithChildren } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

export function KeyboardDismissRoot({ children }: PropsWithChildren): JSX.Element {
  return (
    <View
      style={styles.root}
      onStartShouldSetResponderCapture={() => {
        Keyboard.dismiss();
        return false;
      }}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
