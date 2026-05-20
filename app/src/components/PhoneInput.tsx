import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_COUNTRY_OPTIONS,
  formatPhoneNumberAsYouType,
  getPhoneExample,
  getPhoneCountryOption,
  type PhoneCountryOption,
  type SupportedPhoneCountry,
} from '@car/shared';
import { Icon } from '@car/ui';

import { authColors } from './auth/PaperAuthFlow';

type PhoneInputProps = {
  value: string;
  country: SupportedPhoneCountry;
  onChange: (value: string) => void;
  onBlur?: () => void;
  onCountryChange: (country: SupportedPhoneCountry) => void;
  allowedCountries?: readonly SupportedPhoneCountry[];
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  testIDPrefix?: string;
  variant?: 'default' | 'authCard';
};

type CountryMenuAnchor = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function PhoneInput({
  value,
  country,
  onChange,
  onBlur,
  onCountryChange,
  allowedCountries,
  label = 'Teléfono',
  placeholder,
  error,
  disabled,
  testIDPrefix = 'phone-input',
  variant = 'default',
}: PhoneInputProps): JSX.Element {
  const countryTriggerRef = useRef<View>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [countryMenuAnchor, setCountryMenuAnchor] = useState<CountryMenuAnchor | null>(null);
  const { width: windowWidth } = useWindowDimensions();

  const countryOptions = useMemo(() => {
    if (!allowedCountries || allowedCountries.length === 0) {
      return PHONE_COUNTRY_OPTIONS;
    }

    const allowedCountrySet = new Set<SupportedPhoneCountry>(allowedCountries);
    return PHONE_COUNTRY_OPTIONS.filter((option) => allowedCountrySet.has(option.code));
  }, [allowedCountries]);

  const filteredCountryOptions = useMemo(() => {
    const normalizedSearch = countrySearch.trim().toLowerCase();

    if (!normalizedSearch) {
      return countryOptions;
    }

    return countryOptions.filter((option) =>
      [option.label, option.code, option.dialCode, option.example]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalizedSearch)),
    );
  }, [countryOptions, countrySearch]);

  const selectedCountry = getPhoneCountryOption(country ?? DEFAULT_PHONE_COUNTRY);
  const example = getPhoneExample(selectedCountry.code);
  const isAuthCard = variant === 'authCard';

  const inputPlaceholder = placeholder ?? `Ej: ${example}`;
  const countryMenuWidth = isAuthCard ? 330 : 320;
  const countryMenuLeft = Math.min(
    Math.max(countryMenuAnchor?.x ?? 16, 12),
    Math.max(12, windowWidth - countryMenuWidth - 12),
  );
  const countryMenuTop =
    (countryMenuAnchor ? countryMenuAnchor.y + countryMenuAnchor.height : 120) + 8;

  const closeCountrySelector = useCallback(() => {
    setCountrySearch('');
    setIsSelectorOpen(false);
  }, []);

  const openCountrySelector = useCallback(() => {
    countryTriggerRef.current?.measureInWindow((x, y, width, height) => {
      setCountryMenuAnchor({ x, y, width, height });
    });
    setIsSelectorOpen(true);
  }, []);

  const handleCountrySelectorPress = useCallback(() => {
    if (isSelectorOpen) {
      closeCountrySelector();
      return;
    }

    openCountrySelector();
  }, [closeCountrySelector, isSelectorOpen, openCountrySelector]);

  const countrySummary = (
    <View style={[styles.countryValueRow, isAuthCard ? styles.countryValueRowCard : null]}>
      <View style={isAuthCard ? styles.countryValueStack : styles.countryValueInline}>
        <Text style={[styles.countryFlag, isAuthCard ? styles.countryFlagCard : null]}>
          {selectedCountry.flag}
        </Text>
        <Text style={[styles.countryValue, isAuthCard ? styles.countryValueCard : null]}>
          {selectedCountry.dialCode}
        </Text>
      </View>
      <Icon name="chevronDown" size={14} color={authColors.tertiary} strokeWidth={2.5} />
    </View>
  );

  return (
    <View>
      {label ? (
        <Text style={[styles.label, isAuthCard ? styles.labelCard : null]}>{label}</Text>
      ) : null}

      <View style={[styles.row, isAuthCard ? styles.rowCard : null]}>
        <View style={[styles.countryColumn, isAuthCard ? styles.countryColumnCard : null]}>
          <Pressable
            ref={countryTriggerRef}
            testID={`${testIDPrefix}-country-selector`}
            disabled={disabled}
            onPress={handleCountrySelectorPress}
            style={[styles.countryTrigger, isAuthCard ? styles.countryTriggerCard : null]}
          >
            {countrySummary}
          </Pressable>
        </View>

        <View style={styles.inputColumn}>
          <TextInput
            testID={testIDPrefix}
            keyboardType="phone-pad"
            inputMode="tel"
            autoCapitalize="none"
            editable={!disabled}
            placeholder={inputPlaceholder}
            value={value}
            onBlur={onBlur}
            onChangeText={(nextValue) => {
              onChange(formatPhoneNumberAsYouType(nextValue, country));
            }}
            placeholderTextColor={authColors.tertiary}
            style={[styles.input, isAuthCard ? styles.inputCard : null]}
          />
          {isAuthCard ? null : <Text style={styles.helperText}>Formato: {example}</Text>}
        </View>
      </View>

      <Modal
        transparent
        visible={isSelectorOpen}
        animationType="none"
        onRequestClose={closeCountrySelector}
      >
        <View style={styles.countryModalRoot}>
          <Pressable
            accessibilityLabel="Cerrar selector de país"
            style={StyleSheet.absoluteFill}
            onPress={closeCountrySelector}
          />
          <View
            style={[
              styles.countryMenu,
              isAuthCard ? styles.countryMenuCard : null,
              {
                left: countryMenuLeft,
                top: countryMenuTop,
                width: countryMenuWidth,
              },
            ]}
          >
            <TextInput
              testID={`${testIDPrefix}-country-search`}
              value={countrySearch}
              onChangeText={setCountrySearch}
              placeholder="Buscar país o código"
              autoCapitalize="none"
              autoCorrect={false}
              placeholderTextColor={authColors.tertiary}
              style={styles.countrySearchInput}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={styles.countryOptionsList}
              nestedScrollEnabled
            >
              {filteredCountryOptions.map((option) => (
                <CountryOptionRow
                  key={option.code}
                  option={option}
                  active={option.code === country}
                  testIDPrefix={testIDPrefix}
                  onPress={() => {
                    onCountryChange(option.code);
                    onChange(formatPhoneNumberAsYouType(value, option.code));
                    closeCountrySelector();
                  }}
                />
              ))}
              {filteredCountryOptions.length === 0 ? (
                <Text style={styles.countryEmptyText}>No encontramos países</Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

type CountryOptionRowProps = {
  option: PhoneCountryOption;
  active: boolean;
  testIDPrefix: string;
  onPress: () => void;
};

function CountryOptionRow({
  option,
  active,
  testIDPrefix,
  onPress,
}: CountryOptionRowProps): JSX.Element {
  return (
    <Pressable
      testID={`${testIDPrefix}-country-option-${option.code}`}
      onPress={onPress}
      style={[styles.countryOption, active ? styles.countryOptionActive : null]}
    >
      <View style={styles.countryOptionRow}>
        <Text style={styles.countryOptionFlag}>{option.flag}</Text>
        <View style={styles.countryOptionMain}>
          <Text style={styles.countryOptionText}>{option.label}</Text>
        </View>
        <View style={styles.countryOptionDialBlock}>
          <Text style={styles.countryOptionDial}>{option.dialCode}</Text>
          {option.example ? (
            <Text style={styles.countryOptionExample}>{option.example}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: 6,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: authColors.secondary,
  },
  labelCard: {
    marginBottom: 10,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: authColors.primary,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  rowCard: {
    minHeight: 64,
    gap: 8,
    marginBottom: 0,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: authColors.action,
    borderRadius: 18,
    backgroundColor: authColors.surface,
    padding: 6,
  },
  countryColumn: {
    width: '38%',
    zIndex: 20,
  },
  countryColumnCard: {
    width: 104,
  },
  countryTrigger: {
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: authColors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  countryTriggerCard: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 0,
    backgroundColor: authColors.muted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  countryValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  countryValueRowCard: {
    width: '100%',
    justifyContent: 'space-between',
  },
  countryValueInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  countryValueStack: {
    alignItems: 'flex-start',
    gap: 0,
  },
  countryFlag: {
    fontSize: 16,
    lineHeight: 20,
  },
  countryFlagCard: {
    fontSize: 17,
    lineHeight: 20,
  },
  countryValue: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: authColors.primary,
  },
  countryValueCard: {
    fontSize: 17,
    lineHeight: 20,
    fontWeight: '900',
  },
  countryModalRoot: {
    flex: 1,
  },
  countryMenu: {
    position: 'absolute',
    maxHeight: 360,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: authColors.surface,
    overflow: 'hidden',
    zIndex: 30,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 12,
  },
  countryMenuCard: {
    borderRadius: 18,
    borderColor: authColors.border,
  },
  countrySearchInput: {
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: authColors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    lineHeight: 20,
    color: authColors.primary,
  },
  countryOptionsList: {
    maxHeight: 300,
  },
  countryOption: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  countryOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  countryOptionFlag: {
    width: 28,
    fontSize: 20,
    lineHeight: 24,
  },
  countryOptionMain: {
    flex: 1,
    minWidth: 0,
  },
  countryOptionActive: {
    backgroundColor: authColors.accent,
  },
  countryOptionText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: authColors.primary,
  },
  countryOptionDialBlock: {
    alignItems: 'flex-end',
    maxWidth: 120,
  },
  countryOptionDial: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
    color: authColors.primary,
  },
  countryOptionExample: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
    color: authColors.tertiary,
  },
  countryEmptyText: {
    paddingHorizontal: 14,
    paddingVertical: 18,
    fontSize: 13,
    lineHeight: 18,
    color: authColors.tertiary,
  },
  inputColumn: {
    flex: 1,
  },
  input: {
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: authColors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 22,
    color: authColors.primary,
  },
  inputCard: {
    minHeight: 52,
    borderWidth: 0,
    borderRadius: 14,
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
  },
  helperText: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 16,
    color: authColors.tertiary,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12,
    lineHeight: 16,
    color: authColors.error,
  },
});
