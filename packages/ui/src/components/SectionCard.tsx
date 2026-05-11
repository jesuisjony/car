import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

type SectionCardProps = PropsWithChildren<{
  title: string;
  className?: string;
  titleClassName?: string;
  contentClassName?: string;
}>;

function joinClasses(...classNames: Array<string | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

export function SectionCard({
  title,
  children,
  className,
  titleClassName,
  contentClassName,
}: SectionCardProps): JSX.Element {
  return (
    <View
      style={styles.card}
      className={joinClasses(
        'rounded-2xl border border-gray-200 bg-surface p-card shadow-card',
        className,
      )}
    >
      <Text
        style={styles.title}
        className={joinClasses('mb-2 text-heading font-semibold text-primary-600', titleClassName)}
      >
        {title}
      </Text>
      <View style={styles.content} className={joinClasses('gap-stack-sm', contentClassName)}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E5E2DA',
    backgroundColor: '#FFFFFF',
    padding: 16,
    shadowColor: '#14213D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  title: {
    marginBottom: 8,
    color: '#14213D',
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
  },
  content: {
    gap: 8,
  },
});
