import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import {
  DEFAULT_PHONE_COUNTRY,
  SUPPORTED_PHONE_COUNTRIES,
  formatPhoneNumberAsYouType,
  getPhoneExample,
  type SupportedPhoneCountry,
} from '@car/shared';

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
};

type CountryOption = {
  code: SupportedPhoneCountry;
  label: string;
  dialCode: string;
};

const COUNTRY_OPTIONS: Record<SupportedPhoneCountry, CountryOption> = {
  AR: {
    code: 'AR',
    label: 'Argentina',
    dialCode: '+54',
  },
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
}: PhoneInputProps): JSX.Element {
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);

  const countryOptions = useMemo(
    () =>
      (allowedCountries && allowedCountries.length > 0
        ? allowedCountries
        : SUPPORTED_PHONE_COUNTRIES
      ).map((countryCode) => COUNTRY_OPTIONS[countryCode]),
    [allowedCountries],
  );

  const selectedCountry = COUNTRY_OPTIONS[country] ?? COUNTRY_OPTIONS[DEFAULT_PHONE_COUNTRY];
  const example = getPhoneExample(selectedCountry.code);

  const inputPlaceholder = placeholder ?? `Ej: ${example}`;

  return (
    <View>
      <Text className="mb-1 text-sm font-medium text-gray-700">{label}</Text>

      <View className="mb-2 flex-row gap-2">
        <View className="w-[38%]">
          <Pressable
            testID={`${testIDPrefix}-country-selector`}
            disabled={disabled}
            onPress={() => setIsSelectorOpen((current) => !current)}
            className="rounded-xl border border-gray-200 bg-white px-3 py-3"
          >
            <Text className="text-xs text-gray-500">País</Text>
            <Text className="mt-1 text-sm font-semibold text-gray-900">
              {selectedCountry.code} {selectedCountry.dialCode}
            </Text>
          </Pressable>

          {isSelectorOpen ? (
            <View className="mt-2 rounded-xl border border-gray-200 bg-white">
              {countryOptions.map((option) => (
                <Pressable
                  key={option.code}
                  testID={`${testIDPrefix}-country-option-${option.code}`}
                  onPress={() => {
                    onCountryChange(option.code);
                    onChange(formatPhoneNumberAsYouType(value, option.code));
                    setIsSelectorOpen(false);
                  }}
                  className={`px-3 py-2 ${option.code === country ? 'bg-accent-50' : ''}`}
                >
                  <Text className="text-sm font-medium text-gray-800">
                    {option.label} ({option.code})
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View className="flex-1">
          <TextInput
            testID={testIDPrefix}
            keyboardType="phone-pad"
            autoCapitalize="none"
            editable={!disabled}
            placeholder={inputPlaceholder}
            value={value}
            onBlur={onBlur}
            onChangeText={(nextValue) => {
              onChange(formatPhoneNumberAsYouType(nextValue, country));
            }}
            placeholderTextColor="#8A8A8A"
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-800"
          />
          <Text className="mt-1 text-xs text-gray-500">Formato: {example}</Text>
        </View>
      </View>

      {error ? <Text className="mb-2 text-xs text-error">{error}</Text> : null}
    </View>
  );
}
