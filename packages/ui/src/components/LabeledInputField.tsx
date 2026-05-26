import type { TextInputProps } from 'react-native';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { InlineError } from './InlineError';

type LabeledInputFieldProps = TextInputProps & {
  label: string;
  errorMessage?: string;
  helperText?: string;
  containerClassName?: string;
  inputClassName?: string;
  labelClassName?: string;
};

function joinClasses(...classNames: Array<string | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

export function LabeledInputField({
  label,
  errorMessage,
  helperText,
  containerClassName,
  inputClassName,
  labelClassName,
  editable = true,
  ...inputProps
}: LabeledInputFieldProps): JSX.Element {
  return (
    <View style={styles.container} className={joinClasses('gap-stack-sm', containerClassName)}>
      <Text
        style={styles.label}
        className={joinClasses(
          'text-small font-semibold text-gray-800 dark:text-dark-primary',
          labelClassName,
        )}
      >
        {label}
      </Text>

      <TextInput
        style={[styles.input, errorMessage ? styles.inputError : null]}
        className={joinClasses(
          'rounded-md border border-gray-200 bg-surface px-field py-3 text-body text-gray-800 dark:border-dark-border dark:bg-dark-surface dark:text-dark-primary',
          'placeholder:text-gray-400 dark:placeholder:text-dark-tertiary',
          !editable
            ? 'bg-muted text-gray-500 dark:bg-dark-muted dark:text-dark-tertiary'
            : undefined,
          errorMessage ? 'border-error' : 'focus:border-primary-700 dark:focus:border-dark-action',
          inputClassName,
        )}
        editable={editable}
        {...inputProps}
      />

      {helperText ? (
        <Text
          style={styles.helperText}
          className="text-caption text-gray-500 dark:text-dark-tertiary"
        >
          {helperText}
        </Text>
      ) : null}
      <InlineError message={errorMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 24,
  },
  inputError: {
    borderColor: '#A13D3D',
  },
  helperText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
