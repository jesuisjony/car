import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type OptionItem<T extends string> = {
  id: T;
  label: string;
  description?: string;
  leadingIcon?: ReactNode;
  disabled?: boolean;
};

type OptionListProps<T extends string> = {
  options: OptionItem<T>[];
  selectedId?: T;
  onSelect: (id: T) => void;
  className?: string;
};

function joinClasses(...classNames: Array<string | undefined>): string {
  return classNames.filter(Boolean).join(' ');
}

export function OptionList<T extends string>({
  options,
  selectedId,
  onSelect,
  className,
}: OptionListProps<T>): JSX.Element {
  return (
    <View style={styles.list} className={joinClasses('gap-3', className)}>
      {options.map((option) => {
        const isSelected = option.id === selectedId;

        return (
          <Pressable
            key={option.id}
            style={[
              styles.option,
              isSelected ? styles.optionSelected : styles.optionDefault,
              option.disabled ? styles.optionDisabled : null,
            ]}
            className={joinClasses(
              'flex-row items-center gap-3 rounded-xl border bg-surface p-field',
              isSelected ? 'border-selection' : 'border-gray-200',
              option.disabled ? 'opacity-50' : undefined,
            )}
            onPress={() => {
              if (!option.disabled) {
                onSelect(option.id);
              }
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected, disabled: option.disabled }}
            disabled={option.disabled}
          >
            {option.leadingIcon ? (
              <View style={styles.leadingIcon} className="h-5 w-5 items-center justify-center">
                {option.leadingIcon}
              </View>
            ) : null}

            <View style={styles.optionTextGroup} className="flex-1 gap-1">
              <Text style={styles.optionLabel} className="text-body font-semibold text-primary-600">
                {option.label}
              </Text>
              {option.description ? (
                <Text style={styles.optionDescription} className="text-small text-gray-600">
                  {option.description}
                </Text>
              ) : null}
            </View>

            <View
              style={[styles.radio, isSelected ? styles.radioSelected : styles.radioDefault]}
              className={joinClasses(
                'h-5 w-5 rounded-full border',
                isSelected ? 'border-selection bg-selection' : 'border-gray-300',
              )}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  optionDefault: {
    borderColor: '#E5E2DA',
  },
  optionSelected: {
    borderColor: '#3DA970',
  },
  optionDisabled: {
    opacity: 0.5,
  },
  leadingIcon: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextGroup: {
    flex: 1,
    gap: 4,
  },
  optionLabel: {
    color: '#14213D',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  optionDescription: {
    color: '#635D52',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  radioDefault: {
    borderColor: '#C9C4B8',
    backgroundColor: 'transparent',
  },
  radioSelected: {
    borderColor: '#3DA970',
    backgroundColor: '#3DA970',
  },
});
