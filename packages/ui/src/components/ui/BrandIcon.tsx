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
    backgroundColor: '#F4F4F5',
    borderColor: '#D4D4D8',
    color: '#27272A',
  },
  dlocal: {
    label: 'dL',
    backgroundColor: '#111827',
    color: '#FFFFFF',
  },
  'google-maps': {
    label: 'G',
    backgroundColor: '#E8F0FE',
    borderColor: '#C2D7FF',
    color: '#1A73E8',
  },
  mastercard: {
    label: 'MC',
    backgroundColor: '#FFF4E5',
    borderColor: '#FFD599',
    color: '#B45309',
  },
  'mercado-pago': {
    label: 'MP',
    backgroundColor: '#E3F4FF',
    borderColor: '#A9DBFF',
    color: '#007EB5',
  },
  stripe: {
    label: 'S',
    backgroundColor: '#F0EBFF',
    borderColor: '#D7CBFF',
    color: '#635BFF',
  },
  visa: {
    label: 'V',
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
    color: '#1A1F71',
  },
  waze: {
    label: 'W',
    backgroundColor: '#E7F8FF',
    borderColor: '#B8EAFF',
    color: '#1687A7',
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
