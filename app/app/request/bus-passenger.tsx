import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_COUNTRY_OPTIONS,
  getPhoneCountryOption,
  type BusDocumentType,
  type BusPassengerGender,
  type BusPassengerType,
  type SupportedPhoneCountry,
} from '@car/shared';
import { useRouter } from 'expo-router';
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
import { Icon } from '@car/ui';

import { useRequestFormStore } from '../../src/store/requestForm';
import {
  PrimaryButton,
  RequestBottomSheet,
  RequestHeader,
  RequestScreen,
  SelectionChip,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { CalendarSheet } from '../../src/components/request/RequestSheets';

const documentTypes: Array<{ id: BusDocumentType; label: string }> = [
  { id: 'dni', label: 'DNI' },
  { id: 'passport', label: 'Pasaporte' },
  { id: 'foreign_id', label: 'Documento extranjero' },
];

const passengerTypes: Array<{ id: BusPassengerType; label: string }> = [
  { id: 'adult', label: 'Adulto' },
  { id: 'kid', label: 'Menor' },
  { id: 'older', label: 'Mayor' },
];

const genderOptions: Array<{ id: BusPassengerGender; label: string }> = [
  { id: 'female', label: 'Femenino' },
  { id: 'male', label: 'Masculino' },
  { id: 'non_binary', label: 'No binario' },
  { id: 'prefer_not_to_say', label: 'Prefiero no decir' },
];

export default function BusPassengerDetailsScreen(): JSX.Element {
  const router = useRouter();
  const { passengerDetails, setPassengerDetails } = useRequestFormStore();
  const [passengerType, setPassengerType] = useState<BusPassengerType>(
    passengerDetails.passengerType,
  );
  const [name, setName] = useState(passengerDetails.name);
  const [email, setEmail] = useState(passengerDetails.email);
  const [phone, setPhone] = useState(passengerDetails.phone);
  const [dateOfBirth, setDateOfBirth] = useState(passengerDetails.dateOfBirth);
  const [isDateOfBirthSheetOpen, setIsDateOfBirthSheetOpen] = useState(false);
  const [nationality, setNationality] = useState<SupportedPhoneCountry>(
    isSupportedPassengerCountry(passengerDetails.nationality)
      ? passengerDetails.nationality
      : DEFAULT_PHONE_COUNTRY,
  );
  const [gender, setGender] = useState<BusPassengerGender>(passengerDetails.gender);
  const [issuanceCountry, setIssuanceCountry] = useState<SupportedPhoneCountry>(
    isSupportedPassengerCountry(passengerDetails.document.issuanceCountry)
      ? passengerDetails.document.issuanceCountry
      : DEFAULT_PHONE_COUNTRY,
  );
  const [documentType, setDocumentType] = useState<BusDocumentType>(passengerDetails.document.type);
  const [documentNumber, setDocumentNumber] = useState(passengerDetails.document.number);

  const canContinue =
    name.trim().length >= 2 &&
    email.includes('@') &&
    phone.trim().length >= 8 &&
    /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim()) &&
    nationality.trim().length === 2 &&
    issuanceCountry.trim().length === 2 &&
    documentNumber.trim().length >= 5;

  const continueFlow = (): void => {
    setPassengerDetails({
      passengerType,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      dateOfBirth: dateOfBirth.trim(),
      nationality: nationality.trim().toUpperCase(),
      gender,
      document: {
        issuanceCountry: issuanceCountry.trim().toUpperCase(),
        type: documentType,
        number: documentNumber.trim(),
      },
    });
    router.push('/request/bus-checkout');
  };

  return (
    <View style={styles.screenRoot}>
      <RequestScreen>
        <RequestHeader title="Pasajero" onBackPress={() => router.back()} />

        <View style={styles.titleGroup}>
          <Text style={styles.eyebrow}>DATOS DEL PASAJERO</Text>
          <Text style={styles.title}>¿Quién viaja?</Text>
          <Text style={styles.description}>
            Estos datos se usan para emitir el pasaje. No necesitás verificar tu identidad para
            comprar.
          </Text>
        </View>

        <View style={styles.formCard}>
          <View style={styles.documentTypeSection}>
            <Text style={styles.fieldLabel}>Tipo de pasajero</Text>
            <View style={styles.documentTypePills}>
              {passengerTypes.map((type) => (
                <SelectionChip
                  key={type.id}
                  selected={passengerType === type.id}
                  onPress={() => setPassengerType(type.id)}
                >
                  {type.label}
                </SelectionChip>
              ))}
            </View>
          </View>

          <PassengerField
            label="Nombre"
            value={name}
            onChangeText={setName}
            placeholder="Cecilia Greirson"
          />
          <PassengerField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="cecilia@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <PassengerField
            label="Teléfono"
            value={phone}
            onChangeText={setPhone}
            placeholder="+54 9 11 2345-6789"
            keyboardType="phone-pad"
          />
          <PassengerDateField
            label="Fecha de nacimiento"
            value={dateOfBirth}
            placeholder="Elegí año, mes y día"
            onPress={() => setIsDateOfBirthSheetOpen(true)}
          />
          <PassengerCountryField
            label="Nacionalidad"
            value={nationality}
            onChange={setNationality}
          />
          <View style={styles.documentTypeSection}>
            <Text style={styles.fieldLabel}>Género</Text>
            <View style={styles.documentTypePills}>
              {genderOptions.map((option) => (
                <SelectionChip
                  key={option.id}
                  selected={gender === option.id}
                  onPress={() => setGender(option.id)}
                >
                  {option.label}
                </SelectionChip>
              ))}
            </View>
          </View>
          <PassengerCountryField
            label="País de emisión"
            value={issuanceCountry}
            onChange={setIssuanceCountry}
          />

          <View style={styles.documentTypeSection}>
            <Text style={styles.fieldLabel}>Tipo de documento</Text>
            <View style={styles.documentTypePills}>
              {documentTypes.map((type) => (
                <SelectionChip
                  key={type.id}
                  selected={documentType === type.id}
                  onPress={() => setDocumentType(type.id)}
                >
                  {type.label}
                </SelectionChip>
              ))}
            </View>
          </View>

          <PassengerField
            label="Número de documento"
            value={documentNumber}
            onChangeText={setDocumentNumber}
            placeholder="30123456"
          />
        </View>

        <PrimaryButton size="lg" disabled={!canContinue} onPress={continueFlow}>
          Continuar al pago
        </PrimaryButton>
      </RequestScreen>

      {isDateOfBirthSheetOpen ? (
        <RequestBottomSheet
          title="Fecha de nacimiento"
          onClosePress={() => setIsDateOfBirthSheetOpen(false)}
        >
          <CalendarSheet
            mode="dateOfBirth"
            outputFormat="iso"
            initialDate={dateOfBirth || undefined}
            onApply={(nextDateOfBirth) => {
              setDateOfBirth(nextDateOfBirth);
              setIsDateOfBirthSheetOpen(false);
            }}
          />
        </RequestBottomSheet>
      ) : null}
    </View>
  );
}

type PassengerCountryFieldProps = {
  label: string;
  value: SupportedPhoneCountry;
  onChange: (country: SupportedPhoneCountry) => void;
};

type CountryMenuAnchor = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function PassengerCountryField({
  label,
  value,
  onChange,
}: PassengerCountryFieldProps): JSX.Element {
  const countryTriggerRef = useRef<View>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [countryMenuAnchor, setCountryMenuAnchor] = useState<CountryMenuAnchor | null>(null);
  const { width: windowWidth } = useWindowDimensions();

  const selectedCountry = getPhoneCountryOption(value);

  const filteredCountries = useMemo(() => {
    const normalizedSearch = countrySearch.trim().toLowerCase();

    if (!normalizedSearch) {
      return PHONE_COUNTRY_OPTIONS;
    }

    return PHONE_COUNTRY_OPTIONS.filter((country) =>
      [country.label, country.code].some((countryValue) =>
        countryValue.toLowerCase().includes(normalizedSearch),
      ),
    );
  }, [countrySearch]);

  const countryMenuWidth = 320;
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

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        ref={countryTriggerRef}
        onPress={openCountrySelector}
        style={styles.countryTrigger}
      >
        <View style={styles.countrySelectedRow}>
          <Text style={styles.countrySelectedFlag}>{selectedCountry.flag}</Text>
          <View style={styles.countrySelectedTextGroup}>
            <Text style={styles.countrySelectedName}>{selectedCountry.label}</Text>
          </View>
          <Icon name="chevronDown" size={16} color={requestColors.tertiary} strokeWidth={2.5} />
        </View>
      </Pressable>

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
              {
                left: countryMenuLeft,
                top: countryMenuTop,
                width: countryMenuWidth,
              },
            ]}
          >
            <TextInput
              value={countrySearch}
              onChangeText={setCountrySearch}
              placeholder="Buscar país"
              autoCapitalize="none"
              autoCorrect={false}
              placeholderTextColor={requestColors.tertiary}
              style={styles.countrySearchInput}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={styles.countryOptionsList}
              nestedScrollEnabled
            >
              {filteredCountries.map((country) => (
                <Pressable
                  key={country.code}
                  onPress={() => {
                    onChange(country.code);
                    closeCountrySelector();
                  }}
                  style={[
                    styles.countryOption,
                    country.code === value ? styles.countryOptionActive : null,
                  ]}
                >
                  <View style={styles.countryOptionRow}>
                    <Text style={styles.countryOptionFlag}>{country.flag}</Text>
                    <View style={styles.countryOptionMain}>
                      <Text style={styles.countryOptionName}>{country.label}</Text>
                    </View>
                  </View>
                </Pressable>
              ))}
              {filteredCountries.length === 0 ? (
                <Text style={styles.countryEmptyText}>No encontramos países</Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function isSupportedPassengerCountry(country: string): country is SupportedPhoneCountry {
  return PHONE_COUNTRY_OPTIONS.some((option) => option.code === country);
}

function PassengerField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}): JSX.Element {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={requestColors.tertiary}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        style={styles.input}
      />
    </View>
  );
}

function PassengerDateField({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  value: string;
  placeholder: string;
  onPress: () => void;
}): JSX.Element {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable onPress={onPress} style={styles.dateTrigger}>
        <Text style={[styles.dateTriggerText, value ? null : styles.dateTriggerPlaceholder]}>
          {value || placeholder}
        </Text>
        <Icon name="calendar" size={17} color={requestColors.tertiary} strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: requestColors.app,
  },
  titleGroup: {
    gap: 8,
  },
  eyebrow: {
    color: requestColors.tertiary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  title: {
    color: requestColors.primary,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  description: {
    color: requestColors.secondary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
  },
  formCard: {
    gap: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabel: {
    color: requestColors.primary,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '900',
  },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    color: requestColors.primary,
    backgroundColor: requestColors.subtle,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  dateTrigger: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.subtle,
  },
  dateTriggerText: {
    flex: 1,
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  dateTriggerPlaceholder: {
    color: requestColors.tertiary,
  },
  countryTrigger: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.subtle,
  },
  countrySelectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countrySelectedFlag: {
    width: 30,
    fontSize: 22,
    lineHeight: 26,
  },
  countrySelectedTextGroup: {
    flex: 1,
    minWidth: 0,
  },
  countrySelectedName: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  countryModalRoot: {
    flex: 1,
  },
  countryMenu: {
    position: 'absolute',
    maxHeight: 360,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 12,
  },
  countrySearchInput: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: requestColors.border,
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  countryOptionsList: {
    maxHeight: 300,
  },
  countryOption: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  countryOptionActive: {
    backgroundColor: requestColors.subtle,
  },
  countryOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  countryOptionFlag: {
    width: 30,
    fontSize: 22,
    lineHeight: 26,
  },
  countryOptionMain: {
    flex: 1,
    minWidth: 0,
  },
  countryOptionName: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  countryEmptyText: {
    paddingHorizontal: 14,
    paddingVertical: 18,
    color: requestColors.tertiary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  documentTypeSection: {
    gap: 8,
  },
  documentTypePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
