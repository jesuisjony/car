import { View, Text } from 'react-native';

type StatusBadgeVariant = 'success' | 'info' | 'warning' | 'default';

type StatusBadgeProps = {
  label: string;
  variant: StatusBadgeVariant;
};

const variantMap: Record<StatusBadgeVariant, { container: string; text: string }> = {
  success: { container: 'bg-accent-50', text: 'text-gray-800' },
  info: { container: 'bg-gray-50', text: 'text-gray-700' },
  warning: { container: 'bg-gray-100', text: 'text-gray-800' },
  default: { container: 'bg-muted', text: 'text-gray-700' },
};

export function StatusBadge({ label, variant }: StatusBadgeProps): JSX.Element {
  const styles = variantMap[variant];
  return (
    <View className={`h-6 items-center justify-center rounded-pill px-2.5 ${styles.container}`}>
      <Text className={`text-[11px] font-bold leading-[14px] ${styles.text}`}>{label}</Text>
    </View>
  );
}
