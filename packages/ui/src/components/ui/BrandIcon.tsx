import { StyleSheet, Text, View } from 'react-native';

export type BrandIconName =
  | 'apple-maps'
  | 'dlocal'
  | 'google-maps'
  | 'mastercard'
  | 'mercado-pago'
  | 'stripe'
  | 'visa'
  | 'waze';

type BrandIconDefinition = {
  label: string;
  backgroundColor: string;
  color: string;
  borderColor?: string;
};

const brandIconDefinitions: Record<BrandIconName, BrandIconDefinition> = {
  'apple-maps': {
    label: 'A',
    backgroundColor: '#FAF9F5',
    borderColor: '#E5E3D9',
    color: '#1C1C1C',
  },
  dlocal: {
    label: 'dL',
    backgroundColor: '#111111',
    color: '#FFFFFF',
  },
  'google-maps': {
    label: 'G',
    backgroundColor: '#FCFDEB',
    borderColor: '#ECF39E',
    color: '#55610E',
  },
  mastercard: {
    label: 'MC',
    backgroundColor: '#F1EFE7',
    borderColor: '#E5E3D9',
    color: '#3A3A3A',
  },
  'mercado-pago': {
    label: 'MP',
    backgroundColor: '#F1EFE7',
    borderColor: '#E5E3D9',
    color: '#1C1C1C',
  },
  stripe: {
    label: 'S',
    backgroundColor: '#F1EFE7',
    borderColor: '#E5E3D9',
    color: '#1C1C1C',
  },
  visa: {
    label: 'V',
    backgroundColor: '#F1EFE7',
    borderColor: '#E5E3D9',
    color: '#1C1C1C',
  },
  waze: {
    label: 'W',
    backgroundColor: '#FCFDEB',
    borderColor: '#ECF39E',
    color: '#55610E',
  },
};

export type BrandIconProps = {
  name: BrandIconName;
  size?: number;
};

export function BrandIcon({ name, size = 24 }: BrandIconProps): JSX.Element {
  const definition = brandIconDefinitions[name];
  const fontSize = Math.max(10, Math.round(size * 0.42));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[
        styles.root,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          backgroundColor: definition.backgroundColor,
          borderColor: definition.borderColor ?? definition.backgroundColor,
        },
      ]}
    >
      <Text style={[styles.label, { color: definition.color, fontSize, lineHeight: fontSize + 2 }]}>
        {definition.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  label: {
    fontWeight: '900',
    letterSpacing: 0,
  },
});
