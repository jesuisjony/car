import {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, PrimaryButton } from '@car/ui';

import {
  OfferButton,
  OfferHeader,
  OfferProgressBar,
  OfferTitleBlock,
  offerColors,
} from '../../src/components/offer/PaperOfferFlow';
import { RequestBottomSheet } from '../../src/components/request/PaperRequestFlow';
import { CalendarSheet } from '../../src/components/request/RequestSheets';
import { useOfferFormStore } from '../../src/store/offerForm';
import { tDynamic } from '../../src/i18n';

type ActiveSheet = 'date' | 'time' | null;

const DEFAULT_TIME = '18:45';
const HOURS = Array.from({ length: 24 }, (_, index) => index.toString().padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, index) => (index * 5).toString().padStart(2, '0'));

function formatShortDate(value: Date): string {
  return `${value.getDate().toString().padStart(2, '0')}/${(value.getMonth() + 1)
    .toString()
    .padStart(2, '0')}/${value.getFullYear().toString().slice(-2)}`;
}

function normalizeScheduleDate(value: string, today: Date): string {
  if (!value.trim() || value.toLowerCase().startsWith('hoy')) {
    return formatShortDate(today);
  }

  return value;
}

function dateFromTime(value: string): Date {
  const [hoursValue, minutesValue] = value.split(':');
  const hours = Number(hoursValue);
  const minutes = Number(minutesValue);
  const date = new Date();

  date.setHours(Number.isFinite(hours) ? hours : 18);
  date.setMinutes(Number.isFinite(minutes) ? minutes : 45);
  date.setSeconds(0);
  date.setMilliseconds(0);

  return date;
}

function formatTime(value: Date): string {
  const hours = value.getHours().toString().padStart(2, '0');
  const minutes = value.getMinutes().toString().padStart(2, '0');

  return `${hours}:${minutes}`;
}

export default function OfferScheduleScreen(): JSX.Element {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const storedDate = useOfferFormStore((state) => state.date);
  const storedTime = useOfferFormStore((state) => state.time);
  const setStoredDate = useOfferFormStore((state) => state.setDate);
  const setStoredTime = useOfferFormStore((state) => state.setTime);
  const [today] = useState(() => new Date());
  const date = normalizeScheduleDate(storedDate, today);
  const time = storedTime;
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [selectedHour, setSelectedHour] = useState(
    () => (time || DEFAULT_TIME).split(':')[0] ?? '18',
  );
  const [selectedMinute, setSelectedMinute] = useState(
    () => (time || DEFAULT_TIME).split(':')[1] ?? '45',
  );

  const handleTimePress = (): void => {
    const initialTime = dateFromTime(time || DEFAULT_TIME);

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initialTime,
        mode: 'time',
        is24Hour: true,
        onChange: (event: DateTimePickerEvent, selectedTime?: Date) => {
          if (event.type === 'set' && selectedTime) {
            setStoredTime(formatTime(selectedTime));
          }
        },
      });
      return;
    }

    const [hours = '18', minutes = '45'] = formatTime(initialTime).split(':');
    setSelectedHour(hours);
    setSelectedMinute(minutes);
    setActiveSheet('time');
  };

  const handleContinue = (): void => {
    if (!storedDate || storedDate.toLowerCase().startsWith('hoy')) {
      setStoredDate(formatShortDate(today));
    }

    if (!storedTime) {
      setStoredTime(DEFAULT_TIME);
    }

    router.push('/offer/seats');
  };

  return (
    <>
      <View style={styles.screen}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <OfferHeader
            stepText={tDynamic('offer.stepOf', { step: 4, total: 10 })}
            onBackPress={() => router.back()}
          />
          <OfferProgressBar step={4} total={10} />
          <OfferTitleBlock
            title={tDynamic('offer.whenDoYouLeave')}
            subtitle={tDynamic('offer.scheduleSubtitle')}
          />

          <View style={styles.scheduleGrid}>
            <ScheduleCard
              label={tDynamic('offer.date').toUpperCase()}
              value={date}
              placeholder={tDynamic('offer.chooseDate')}
              iconName="calendar"
              selected={Boolean(date)}
              onPress={() => setActiveSheet('date')}
            />
            <ScheduleCard
              label={tDynamic('offer.time').toUpperCase()}
              value={time}
              placeholder={tDynamic('offer.chooseTime')}
              iconName="clock"
              selected={Boolean(time)}
              onPress={handleTimePress}
            />
          </View>
        </ScrollView>

        {!activeSheet ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
            <PrimaryButton size="lg" onPress={handleContinue}>
              {tDynamic('common.continue')}
            </PrimaryButton>
          </View>
        ) : null}
      </View>

      {activeSheet === 'date' && (
        <RequestBottomSheet
          title={tDynamic('offer.chooseDate')}
          onClosePress={() => setActiveSheet(null)}
        >
          <CalendarSheet
            initialDate={date || undefined}
            outputFormat="short"
            onApply={(selectedDate) => {
              setStoredDate(selectedDate);
              setActiveSheet(null);
            }}
          />
        </RequestBottomSheet>
      )}

      {activeSheet === 'time' && Platform.OS !== 'android' && (
        <RequestBottomSheet
          title={tDynamic('offer.chooseTime')}
          onClosePress={() => setActiveSheet(null)}
        >
          <View style={styles.timeSheetContent}>
            <Text style={styles.selectedTimeText}>{`${selectedHour} : ${selectedMinute}`}</Text>
            <View style={styles.timePickerFrame}>
              <TimeColumn values={HOURS} selectedValue={selectedHour} onSelect={setSelectedHour} />
              <Text style={styles.timeSeparator}>:</Text>
              <TimeColumn
                values={MINUTES}
                selectedValue={selectedMinute}
                onSelect={(minute) => {
                  setSelectedMinute(minute);
                  setStoredTime(`${selectedHour}:${minute}`);
                  setActiveSheet(null);
                }}
              />
            </View>
            <OfferButton
              onPress={() => {
                setStoredTime(`${selectedHour}:${selectedMinute}`);
                setActiveSheet(null);
              }}
            >
              Aplicar
            </OfferButton>
          </View>
        </RequestBottomSheet>
      )}
    </>
  );
}

function TimeColumn({
  values,
  selectedValue,
  onSelect,
}: {
  values: string[];
  selectedValue: string;
  onSelect: (value: string) => void;
}): JSX.Element {
  return (
    <ScrollView
      style={styles.timeColumn}
      contentContainerStyle={styles.timeColumnContent}
      showsVerticalScrollIndicator={false}
    >
      {values.map((value) => {
        const selected = value === selectedValue;

        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            onPress={() => onSelect(value)}
            style={[styles.timeOption, selected ? styles.selectedTimeOption : null]}
          >
            <Text style={[styles.timeOptionText, selected ? styles.selectedTimeOptionText : null]}>
              {value}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function ScheduleCard({
  label,
  value,
  placeholder,
  iconName,
  selected,
  onPress,
}: {
  label: string;
  value: string;
  placeholder: string;
  iconName: 'calendar' | 'clock';
  selected?: boolean;
  onPress: () => void;
}): JSX.Element {
  const hasValue = value.trim().length > 0;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.schedulePill, selected ? styles.selectedSchedulePill : null]}
    >
      <View style={styles.scheduleIcon}>
        <Icon name={iconName} size={16} color={offerColors.secondary} strokeWidth={2.4} />
      </View>
      <View style={styles.scheduleCopy}>
        <Text style={styles.scheduleLabel}>{label}</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
          style={[styles.scheduleValue, hasValue ? null : styles.schedulePlaceholder]}
        >
          {hasValue ? value : placeholder}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: offerColors.app,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    paddingHorizontal: 24,
    gap: 24,
    paddingBottom: 24,
  },
  footer: {
    flexShrink: 0,
    paddingHorizontal: 24,
    paddingTop: 12,
    backgroundColor: offerColors.app,
  },
  schedulePill: {
    flex: 1,
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: offerColors.border,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  selectedSchedulePill: {
    borderWidth: 1.5,
    borderColor: offerColors.action,
  },
  scheduleIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: offerColors.muted,
  },
  scheduleCopy: {
    minWidth: 0,
    flex: 1,
    gap: 4,
  },
  scheduleLabel: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
    lineHeight: 15,
  },
  scheduleValue: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 19,
    fontWeight: '900',
    lineHeight: 24,
  },
  schedulePlaceholder: {
    color: offerColors.tertiary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontWeight: '800',
  },
  timeSheetContent: {
    gap: 18,
  },
  selectedTimeText: {
    color: offerColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 42,
    textAlign: 'center',
  },
  timePickerFrame: {
    height: 216,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
    borderRadius: 18,
    backgroundColor: offerColors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  timeColumn: {
    flex: 1,
    height: '100%',
  },
  timeColumnContent: {
    gap: 8,
    paddingVertical: 4,
  },
  timeSeparator: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 36,
  },
  timeOption: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  selectedTimeOption: {
    backgroundColor: offerColors.action,
  },
  timeOptionText: {
    color: offerColors.secondary,
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 23,
  },
  selectedTimeOptionText: {
    color: offerColors.surface,
    fontFamily: 'PlusJakartaSans-Black',
    fontWeight: '900',
  },
  scheduleGrid: {
    flexDirection: 'row',
    gap: 12,
  },
});
