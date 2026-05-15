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
        className={joinClasses('text-small font-semibold text-primary-600', labelClassName)}
      >
        {label}
      </Text>

      <TextInput
        style={[
          styles.input,
          !editable ? styles.inputDisabled : null,
          errorMessage ? styles.inputError : null,
        ]}
        className={joinClasses(
          'rounded-md border border-gray-200 bg-surface px-field py-3 text-body text-gray-800',
          'placeholder:text-gray-400',
          !editable ? 'bg-muted text-gray-500' : undefined,
          errorMessage ? 'border-error' : 'focus:border-primary-600',
          inputClassName,
        )}
        editable={editable}
        {...inputProps}
      />

      {helperText ? (
        <Text style={styles.helperText} className="text-caption text-gray-500">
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
    color: '#14213D',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E2DA',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: '#292621',
    fontSize: 16,
    lineHeight: 24,
  },
  inputDisabled: {
    backgroundColor: '#F4F2EE',
    color: '#847D6E',
  },
  inputError: {
    borderColor: '#C75370',
  },
  helperText: {
    color: '#847D6E',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
