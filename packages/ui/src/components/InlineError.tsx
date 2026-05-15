import { StyleSheet, Text } from 'react-native';

type InlineErrorProps = {
  message?: string;
  className?: string;
};

function joinClasses(...classNames: Array<string | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

export function InlineError({ message, className }: InlineErrorProps): JSX.Element | null {
  if (!message) {
    return null;
  }

  return (
    <Text style={styles.error} className={joinClasses('text-small text-error', className)}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  error: {
    color: '#C75370',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
});
