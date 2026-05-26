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
        'rounded-2xl border border-gray-200 bg-surface p-card shadow-card dark:border-dark-border dark:bg-dark-surface',
        className,
      )}
    >
      <Text
        style={styles.title}
        className={joinClasses(
          'mb-2 text-heading font-semibold text-gray-800 dark:text-dark-primary',
          titleClassName,
        )}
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
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  title: {
    marginBottom: 8,
    fontSize: 20,
    lineHeight: 27,
    fontWeight: '600',
  },
  content: {
    gap: 8,
  },
});
