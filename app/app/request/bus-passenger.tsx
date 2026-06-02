import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_COUNTRY_OPTIONS,
  getPhoneCountryOption,
  type BusDocumentType,
  type BusPassengerDetails,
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

import { createEmptyBusPassengerDetails, useRequestFormStore } from '../../src/store/requestForm';
import {
  PrimaryButton,
  RequestBottomSheet,
  RequestHeader,
  RequestScreen,
  SelectionChip,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { CalendarSheet } from '../../src/components/request/RequestSheets';
import { tDynamic } from '../../src/i18n';

const documentTypes: Array<{ id: BusDocumentType; labelKey: string }> = [
  { id: 'dni', labelKey: 'request.documentDni' },
  { id: 'passport', labelKey: 'request.documentPassport' },
  { id: 'foreign_id', labelKey: 'request.documentForeignId' },
];

const passengerTypes: Array<{ id: BusPassengerType; labelKey: string }> = [
  { id: 'adult', labelKey: 'request.passengerAdult' },
  { id: 'kid', labelKey: 'request.passengerKid' },
  { id: 'older', labelKey: 'request.passengerOlder' },
];

const genderOptions: Array<{ id: BusPassengerGender; labelKey: string }> = [
  { id: 'female', labelKey: 'request.genderFemale' },
  { id: 'male', labelKey: 'request.genderMale' },
  { id: 'non_binary', labelKey: 'request.genderNonBinary' },
  { id: 'prefer_not_to_say', labelKey: 'request.genderPreferNot' },
];

export default function BusPassengerDetailsScreen(): JSX.Element {
  const router = useRouter();
  const { selectedBusSeatNumbers, passengerDetails, setPassengerDetails } = useRequestFormStore();
  const [activePassengerIndex, setActivePassengerIndex] = useState(0);
  const [passengerForms, setPassengerForms] = useState<BusPassengerDetails[]>(() =>
    selectedBusSeatNumbers.map(
      (_, index) => passengerDetails[index] ?? createEmptyBusPassengerDetails(),
    ),
  );
  const [isDateOfBirthSheetOpen, setIsDateOfBirthSheetOpen] = useState(false);
  const activePassenger =
    passengerForms[activePassengerIndex] ?? passengerForms[0] ?? createEmptyBusPassengerDetails();
  const activeSeatNumber =
    selectedBusSeatNumbers[activePassengerIndex] ?? selectedBusSeatNumbers[0];
  const activeNationality = isSupportedPassengerCountry(activePassenger.nationality)
    ? activePassenger.nationality
    : DEFAULT_PHONE_COUNTRY;
  const activeIssuanceCountry = isSupportedPassengerCountry(
    activePassenger.document.issuanceCountry,
  )
    ? activePassenger.document.issuanceCountry
    : DEFAULT_PHONE_COUNTRY;

  const updateActivePassenger = (updates: Partial<BusPassengerDetails>): void => {
    setPassengerForms((currentForms) =>
      currentForms.map((passenger, index) =>
        index === activePassengerIndex
          ? {
              ...passenger,
              ...updates,
              document: {
                ...passenger.document,
                ...(updates.document ?? {}),
              },
            }
          : passenger,
      ),
    );
  };

  const canContinue =
    passengerForms.length === selectedBusSeatNumbers.length &&
    passengerForms.length > 0 &&
    passengerForms.every(isPassengerDetailsComplete);

  const continueFlow = (): void => {
    setPassengerDetails(passengerForms.map(normalizePassengerDetails));
    router.push('/request/bus-checkout');
  };

  return (
    <View style={styles.screenRoot}>
      <RequestScreen>
        <RequestHeader title={tDynamic('request.passenger')} onBackPress={() => router.back()} />

        <View style={styles.titleGroup}>
          <Text style={styles.eyebrow}>{tDynamic('request.passengerData')}</Text>
          <Text style={styles.title}>{tDynamic('request.whoTravels')}</Text>
          <Text style={styles.description}>{tDynamic('request.passengerDataDescription')}</Text>
        </View>

        <View style={styles.passengerTabs}>
          {selectedBusSeatNumbers.map((seatNumber, index) => {
            const selected = index === activePassengerIndex;
            const passengerComplete = isPassengerDetailsComplete(passengerForms[index]);

            return (
              <Pressable
                key={seatNumber}
                onPress={() => setActivePassengerIndex(index)}
                style={[styles.passengerTab, selected ? styles.passengerTabSelected : null]}
              >
                <Text
                  style={[
                    styles.passengerTabTitle,
                    selected ? styles.passengerTabTitleSelected : null,
                  ]}
                >
                  {tDynamic('request.passengerNumber', { number: index + 1 })}
                </Text>
                <Text
                  style={[
                    styles.passengerTabMeta,
                    selected ? styles.passengerTabMetaSelected : null,
                  ]}
                >
                  {tDynamic('request.seatNumberStatus', {
                    seat: seatNumber,
                    status: passengerComplete
                      ? tDynamic('request.ready')
                      : tDynamic('request.pending'),
                  })}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.formCard}>
          <Text style={styles.formSeatTitle}>
            {tDynamic('request.seatNumber', { seat: activeSeatNumber ?? '—' })}
          </Text>
          <View style={styles.documentTypeSection}>
            <Text style={styles.fieldLabel}>{tDynamic('request.passengerType')}</Text>
            <View style={styles.documentTypePills}>
              {passengerTypes.map((type) => (
                <SelectionChip
                  key={type.id}
                  testID={`bus-passenger-type-${type.id}`}
                  selected={activePassenger.passengerType === type.id}
                  onPress={() => updateActivePassenger({ passengerType: type.id })}
                >
                  {tDynamic(type.labelKey)}
                </SelectionChip>
              ))}
            </View>
          </View>

          <PassengerField
            label={tDynamic('auth.name')}
            testID="bus-passenger-name-input"
            value={activePassenger.name}
            onChangeText={(name) => updateActivePassenger({ name })}
            placeholder="Cecilia Greirson"
          />
          <PassengerField
            label="Email"
            testID="bus-passenger-email-input"
            value={activePassenger.email}
            onChangeText={(email) => updateActivePassenger({ email })}
            placeholder="cecilia@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <PassengerField
            label={tDynamic('auth.phone')}
            testID="bus-passenger-phone-input"
            value={activePassenger.phone}
            onChangeText={(phone) => updateActivePassenger({ phone })}
            placeholder="+54 9 11 2345-6789"
            keyboardType="phone-pad"
          />
          <PassengerDateField
            label={tDynamic('request.dateOfBirth')}
            testID="bus-passenger-date-of-birth-trigger"
            value={activePassenger.dateOfBirth}
            placeholder={tDynamic('request.dateOfBirthPlaceholder')}
            onPress={() => setIsDateOfBirthSheetOpen(true)}
          />
          <PassengerCountryField
            label={tDynamic('request.nationality')}
            value={activeNationality}
            onChange={(nationality) => updateActivePassenger({ nationality })}
          />
          <View style={styles.documentTypeSection}>
            <Text style={styles.fieldLabel}>{tDynamic('request.gender')}</Text>
            <View style={styles.documentTypePills}>
              {genderOptions.map((option) => (
                <SelectionChip
                  key={option.id}
                  testID={`bus-passenger-gender-${option.id}`}
                  selected={activePassenger.gender === option.id}
                  onPress={() => updateActivePassenger({ gender: option.id })}
                >
                  {tDynamic(option.labelKey)}
                </SelectionChip>
              ))}
            </View>
          </View>
          <PassengerCountryField
            label={tDynamic('request.issuanceCountry')}
            value={activeIssuanceCountry}
            onChange={(issuanceCountry) =>
              updateActivePassenger({
                document: { ...activePassenger.document, issuanceCountry },
              })
            }
          />

          <View style={styles.documentTypeSection}>
            <Text style={styles.fieldLabel}>{tDynamic('request.documentType')}</Text>
            <View style={styles.documentTypePills}>
              {documentTypes.map((type) => (
                <SelectionChip
                  key={type.id}
                  testID={`bus-passenger-document-type-${type.id}`}
                  selected={activePassenger.document.type === type.id}
                  onPress={() =>
                    updateActivePassenger({
                      document: { ...activePassenger.document, type: type.id },
                    })
                  }
                >
                  {tDynamic(type.labelKey)}
                </SelectionChip>
              ))}
            </View>
          </View>

          <PassengerField
            label={tDynamic('request.documentNumber')}
            testID="bus-passenger-document-number-input"
            value={activePassenger.document.number}
            onChangeText={(number) =>
              updateActivePassenger({
                document: { ...activePassenger.document, number },
              })
            }
            placeholder="30123456"
          />
        </View>

        <PrimaryButton
          testID="bus-passenger-continue-button"
          size="lg"
          disabled={!canContinue}
          onPress={continueFlow}
        >
          {tDynamic('request.continueToPayment')}
        </PrimaryButton>
      </RequestScreen>

      {isDateOfBirthSheetOpen ? (
        <RequestBottomSheet
          title={tDynamic('request.dateOfBirth')}
          onClosePress={() => setIsDateOfBirthSheetOpen(false)}
        >
          <CalendarSheet
            mode="dateOfBirth"
            outputFormat="iso"
            initialDate={activePassenger.dateOfBirth || undefined}
            onApply={(nextDateOfBirth) => {
              updateActivePassenger({ dateOfBirth: nextDateOfBirth });
              setIsDateOfBirthSheetOpen(false);
            }}
          />
        </RequestBottomSheet>
      ) : null}
    </View>
  );
}

function isPassengerDetailsComplete(passenger: BusPassengerDetails | undefined): boolean {
  if (!passenger) {
    return false;
  }

  return (
    passenger.name.trim().length >= 2 &&
    passenger.email.includes('@') &&
    passenger.phone.trim().length >= 8 &&
    /^\d{4}-\d{2}-\d{2}$/.test(passenger.dateOfBirth.trim()) &&
    passenger.nationality.trim().length === 2 &&
    passenger.document.issuanceCountry.trim().length === 2 &&
    passenger.document.number.trim().length >= 5
  );
}

function normalizePassengerDetails(passenger: BusPassengerDetails): BusPassengerDetails {
  return {
    passengerType: passenger.passengerType,
    name: passenger.name.trim(),
    email: passenger.email.trim(),
    phone: passenger.phone.trim(),
    dateOfBirth: passenger.dateOfBirth.trim(),
    nationality: passenger.nationality.trim().toUpperCase(),
    gender: passenger.gender,
    document: {
      issuanceCountry: passenger.document.issuanceCountry.trim().toUpperCase(),
      type: passenger.document.type,
      number: passenger.document.number.trim(),
    },
  };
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
            accessibilityLabel={tDynamic('phone.closeCountrySelector')}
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
              placeholder={tDynamic('phone.countrySearchPlaceholder')}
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
                <Text style={styles.countryEmptyText}>{tDynamic('phone.noCountriesFound')}</Text>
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
  testID,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
}: {
  label: string;
  testID?: string;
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
        testID={testID}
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
  testID,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  testID?: string;
  value: string;
  placeholder: string;
  onPress: () => void;
}): JSX.Element {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable testID={testID} onPress={onPress} style={styles.dateTrigger}>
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
  passengerTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  passengerTab: {
    minWidth: 132,
    flexGrow: 1,
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  passengerTabSelected: {
    borderColor: requestColors.action,
    backgroundColor: requestColors.action,
  },
  passengerTabTitle: {
    color: requestColors.primary,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '900',
  },
  passengerTabTitleSelected: {
    color: requestColors.primary,
  },
  passengerTabMeta: {
    color: requestColors.secondary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '800',
  },
  passengerTabMetaSelected: {
    color: requestColors.primary,
  },
  formCard: {
    gap: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 20,
    backgroundColor: requestColors.surface,
  },
  formSeatTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '900',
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
