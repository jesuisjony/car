import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import {
  PrimaryButton,
  RequestBottomSheetState,
  SelectionChip,
  requestColors,
} from '../../src/components/request/PaperRequestFlow';
import { tDynamic } from '../../src/i18n';
import { useRequestFormStore } from '../../src/store/requestForm';

const days = [
  '',
  '',
  '',
  '1',
  '2',
  '3',
  '4',
  '5',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
  '19',
  '20',
  '21',
  '22',
  '23',
  '24',
];

export default function RequestCalendarScreen(): JSX.Element {
  const router = useRouter();
  const { origin, destination, setDate } = useRequestFormStore();
  const today = new Date();
  const isCurrentStaticMonth = today.getFullYear() === 2026 && today.getMonth() === 4;
  const currentDay = isCurrentStaticMonth ? today.getDate() : 1;
  const [selectedDate, setSelectedDate] = useState(
    isCurrentStaticMonth ? `${currentDay} de mayo` : '5 de mayo',
  );
  const [quickPick, setQuickPick] = useState<'today' | 'tomorrow' | 'weekend'>('today');

  const applyDate = (): void => {
    setDate(selectedDate);
    router.push('/request/origin');
  };

  return (
    <RequestBottomSheetState
      origin={origin || 'Buenos Aires'}
      destination={destination || 'Pinamar'}
      title={tDynamic('request.dateSheetTitle')}
      onClosePress={() => router.back()}
      onOriginPress={() => router.push('/request/origin')}
      onDestinationPress={() => router.push('/request/destination')}
      onDatePress={() => undefined}
      onSearchPress={() => router.push('/request/results')}
    >
      <View style={styles.quickRow}>
        <SelectionChip
          selected={quickPick === 'today'}
          onPress={() => {
            setQuickPick('today');
            setSelectedDate(tDynamic('request.demoTodayDate'));
          }}
        >
          {tDynamic('common.today')}
        </SelectionChip>
        <SelectionChip
          selected={quickPick === 'tomorrow'}
          onPress={() => {
            setQuickPick('tomorrow');
            setSelectedDate(tDynamic('request.demoTomorrowDate'));
          }}
        >
          {tDynamic('common.tomorrow')}
        </SelectionChip>
        <SelectionChip
          selected={quickPick === 'weekend'}
          onPress={() => {
            setQuickPick('weekend');
            setSelectedDate(tDynamic('request.demoWeekendDate'));
          }}
        >
          {tDynamic('request.thisWeekend')}
        </SelectionChip>
      </View>

      <View style={styles.monthHeader}>
        <Text style={styles.monthTitle}>Mayo 2026</Text>
        <View style={styles.monthControls}>
          <View style={styles.monthArrowButton}>
            <Icon name="chevronLeft" size={17} color={requestColors.secondary} strokeWidth={2.5} />
          </View>
          <View style={styles.monthArrowButton}>
            <Icon name="chevronRight" size={17} color={requestColors.secondary} strokeWidth={2.5} />
          </View>
        </View>
      </View>

      <View style={styles.weekRow}>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
          <Text key={`${day}-${index}`} style={styles.weekLabel}>
            {day}
          </Text>
        ))}
      </View>

      <View style={styles.calendarGrid}>
        {days.map((day, index) => {
          const dayNumber = Number(day);
          const disabled = !day || (Number.isFinite(dayNumber) && dayNumber < currentDay);
          const selected = day ? selectedDate.startsWith(`${day} de mayo`) : false;

          return (
            <Pressable
              key={`${day}-${index}`}
              accessibilityState={disabled ? { disabled: true } : undefined}
              style={[
                styles.dayCell,
                disabled && day ? styles.dayCellDisabled : null,
                selected ? styles.dayCellSelected : null,
              ]}
              disabled={disabled}
              onPress={() => {
                if (!disabled && day) {
                  setSelectedDate(`${day} de mayo`);
                }
              }}
            >
              <Text
                style={[
                  styles.dayText,
                  disabled && day ? styles.dayTextDisabled : null,
                  selected ? styles.dayTextSelected : null,
                ]}
              >
                {day}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.selectedFooter}>
        <View>
          <Text style={styles.selectedLabel}>SELECCIONADO</Text>
          <Text style={styles.selectedValue}>{selectedDate}</Text>
        </View>
        <PrimaryButton size="md" onPress={applyDate} className="w-32 rounded-xl">
          Aplicar
        </PrimaryButton>
      </View>
    </RequestBottomSheetState>
  );
}

const styles = StyleSheet.create({
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  monthHeader: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  monthControls: {
    flexDirection: 'row',
    gap: 8,
  },
  monthArrowButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 10,
    backgroundColor: requestColors.surface,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekLabel: {
    width: 38,
    color: requestColors.secondary,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayCell: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  dayCellSelected: {
    borderWidth: 1,
    borderColor: requestColors.accentBorder,
    backgroundColor: requestColors.accent,
  },
  dayCellDisabled: {
    backgroundColor: requestColors.subtle,
    opacity: 0.45,
  },
  dayText: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  dayTextSelected: {
    fontWeight: '900',
  },
  dayTextDisabled: {
    color: requestColors.tertiary,
  },
  selectedFooter: {
    marginTop: 'auto',
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedLabel: {
    color: requestColors.secondary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
  selectedValue: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
});
