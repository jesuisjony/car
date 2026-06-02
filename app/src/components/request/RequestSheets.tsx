import type { DesignTokenSet } from '@car/ui';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import { getCurrentNumberLocale, useTranslation } from '../../i18n';
import { useCitySearch } from '../../lib/cities';
import { useAppThemeColors } from '../../lib/themeColors';
import { LocationRow, SectionLabel, SelectionChip, SheetSearchField } from './PaperRequestFlow';

function useRequestSheetTheme() {
  const colors = useAppThemeColors();
  const styles = useMemo(() => createRequestSheetStyles(colors), [colors]);
  const calendarStyles = useMemo(() => createCalendarStyles(colors), [colors]);
  return { colors, styles, calendarStyles };
}

const CURRENT_CITY = 'Buenos Aires';
const CURRENT_CITY_SUBTITLE = 'Argentina';
const RECENT_DESTINATIONS = [
  {
    title: 'Pinamar',
    subtitle: 'Buenos Aires, AR',
    meta: 'reciente',
    emphasized: true,
  },
  {
    title: 'Mar del Plata',
    subtitle: 'Buenos Aires, AR',
    meta: 'reciente',
  },
  {
    title: 'Rosario',
    subtitle: 'Santa Fe, AR',
    meta: 'reciente',
  },
];

type IdleLocation = {
  title: string;
  subtitle: string;
  meta?: string;
  emphasized?: boolean;
};

export function CitySearchSheet({
  initialQuery,
  placeholder,
  autoFocus = false,
  idleSectionLabel,
  idleLocations,
  onSelect,
}: {
  initialQuery: string;
  placeholder: string;
  autoFocus?: boolean;
  idleSectionLabel?: string;
  idleLocations?: IdleLocation[];
  onSelect: (value: string) => void;
}): JSX.Element {
  const { t } = useTranslation();
  const { colors, styles } = useRequestSheetTheme();
  const [query, setQuery] = useState(initialQuery);
  const { data, isLoading } = useCitySearch(query, { limit: 8 });
  const hasQuery = query.trim().length > 0;
  const results = data?.items ?? [];
  const resolvedIdleSectionLabel = idleSectionLabel ?? t('request.currentLocation');
  const resolvedIdleLocations = idleLocations ?? [
    {
      title: CURRENT_CITY,
      subtitle: CURRENT_CITY_SUBTITLE,
      meta: t('request.current'),
      emphasized: true,
    },
  ];

  return (
    <>
      <SheetSearchField
        value={query}
        onChangeText={setQuery}
        placeholder={placeholder}
        autoFocus={autoFocus}
      />

      {!hasQuery && resolvedIdleLocations.length > 0 && (
        <>
          <SectionLabel>{resolvedIdleSectionLabel}</SectionLabel>
          <View>
            {resolvedIdleLocations.map((location) => (
              <LocationRow
                key={location.title}
                title={location.title}
                subtitle={location.subtitle}
                meta={location.meta}
                emphasized={location.emphasized}
                onPress={() => onSelect(location.title)}
              />
            ))}
          </View>
        </>
      )}

      {hasQuery && isLoading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )}

      {hasQuery && !isLoading && results.length === 0 && (
        <View style={styles.emptyRow}>
          <Text style={styles.emptyText}>{t('request.noCitiesFound')}</Text>
        </View>
      )}

      {hasQuery && !isLoading && results.length > 0 && (
        <>
          <SectionLabel>{t('request.resultsSection')}</SectionLabel>
          <View>
            {results.map((city) => (
              <LocationRow
                key={city.id}
                title={city.name}
                subtitle={[city.admin1Name, city.countryCode].filter(Boolean).join(', ')}
                onPress={() => onSelect(city.name)}
              />
            ))}
          </View>
        </>
      )}
    </>
  );
}

export function OriginSheet({ onSelect }: { onSelect: (value: string) => void }): JSX.Element {
  return (
    <CitySearchSheet initialQuery={CURRENT_CITY} placeholder={CURRENT_CITY} onSelect={onSelect} />
  );
}

export function DestinationSheet({ onSelect }: { onSelect: (value: string) => void }): JSX.Element {
  const { t } = useTranslation();

  return (
    <CitySearchSheet
      initialQuery=""
      placeholder={t('home.whereTo')}
      autoFocus
      idleSectionLabel={t('request.recentSection')}
      idleLocations={RECENT_DESTINATIONS.map((destination) => ({
        ...destination,
        meta: t('request.recent'),
      }))}
      onSelect={onSelect}
    />
  );
}

const monthNames = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const monthNameToIndex = monthNames.reduce<Record<string, number>>((months, month, index) => {
  months[month] = index;
  return months;
}, {});

function startOfLocalDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function addDays(value: Date, daysToAdd: number): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate() + daysToAdd);
}

function isSameLocalDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function isBeforeLocalDay(left: Date, right: Date): boolean {
  return startOfLocalDay(left).getTime() < startOfLocalDay(right).getTime();
}

function formatShortDate(value: Date): string {
  return `${value.getDate().toString().padStart(2, '0')}/${(value.getMonth() + 1)
    .toString()
    .padStart(2, '0')}/${value.getFullYear().toString().slice(-2)}`;
}

function formatIsoDate(value: Date): string {
  return `${value.getFullYear()}-${(value.getMonth() + 1).toString().padStart(2, '0')}-${value
    .getDate()
    .toString()
    .padStart(2, '0')}`;
}

function formatLabelDate(
  value: Date,
  today: Date,
  labels: { today: string; tomorrow: string },
  monthLabels: string[],
): string {
  if (isSameLocalDay(value, today)) {
    return labels.today;
  }

  if (isSameLocalDay(value, addDays(today, 1))) {
    return labels.tomorrow;
  }

  return `${value.getDate()} ${monthLabels[value.getMonth()]}`;
}

function getNextSaturday(today: Date): Date {
  const daysUntilSaturday = (6 - today.getDay() + 7) % 7;
  return addDays(today, daysUntilSaturday);
}

function parseCalendarDate(value: string | undefined, today: Date): Date {
  if (!value?.trim() || value.toLowerCase().startsWith('hoy')) {
    return today;
  }

  if (value.toLowerCase().startsWith('mañana')) {
    return addDays(today, 1);
  }

  const shortDateMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);

  if (shortDateMatch) {
    const dayValue = shortDateMatch[1];
    const monthValue = shortDateMatch[2];
    const yearValue = shortDateMatch[3];

    if (!dayValue || !monthValue || !yearValue) {
      return today;
    }

    const year = Number(yearValue.length === 2 ? `20${yearValue}` : yearValue);
    const month = Number(monthValue) - 1;
    const day = Number(dayValue);

    return startOfLocalDay(new Date(year, month, day));
  }

  const isoDateMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (isoDateMatch) {
    const yearValue = isoDateMatch[1];
    const monthValue = isoDateMatch[2];
    const dayValue = isoDateMatch[3];

    if (!yearValue || !monthValue || !dayValue) {
      return today;
    }

    return startOfLocalDay(new Date(Number(yearValue), Number(monthValue) - 1, Number(dayValue)));
  }

  const labelDateMatch = value.toLowerCase().match(/(\d{1,2}) de ([a-záéíóúñ]+)/);

  if (labelDateMatch) {
    const dayValue = labelDateMatch[1];
    const monthValue = labelDateMatch[2];

    if (!dayValue || !monthValue) {
      return today;
    }

    const month = monthNameToIndex[monthValue];

    if (month !== undefined) {
      return startOfLocalDay(new Date(today.getFullYear(), month, Number(dayValue)));
    }
  }

  return today;
}

function createMonthCells(year: number, month: number): Array<Date | null> {
  const firstDay = new Date(year, month, 1);
  const leadingEmptyCells = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = Array.from({ length: leadingEmptyCells }, () => null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

export function CalendarSheet({
  initialDate,
  onApply,
  outputFormat = 'label',
  mode = 'trip',
}: {
  initialDate?: string;
  onApply: (date: string) => void;
  outputFormat?: 'label' | 'short' | 'iso';
  mode?: 'trip' | 'dateOfBirth';
}): JSX.Element {
  const { t, i18n } = useTranslation();
  const { colors, calendarStyles } = useRequestSheetTheme();
  const [today] = useState(() => startOfLocalDay(new Date()));
  const monthLabels = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(getCurrentNumberLocale(), { month: 'long' });
    return Array.from({ length: 12 }, (_, month) => formatter.format(new Date(2026, month, 1)));
  }, [i18n.language]);
  const parsedInitialSelectedDate = parseCalendarDate(initialDate, today);
  const initialSelectedDate =
    mode === 'trip' && isBeforeLocalDay(parsedInitialSelectedDate, today)
      ? today
      : parsedInitialSelectedDate;
  const getQuickPickForDate = (value: Date): 'today' | 'tomorrow' | 'weekend' | null => {
    if (isSameLocalDay(value, today)) {
      return 'today';
    }

    if (isSameLocalDay(value, addDays(today, 1))) {
      return 'tomorrow';
    }

    if (isSameLocalDay(value, getNextSaturday(today))) {
      return 'weekend';
    }

    return null;
  };
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(initialSelectedDate.getFullYear(), initialSelectedDate.getMonth(), 1),
  );
  const [quickPick, setQuickPick] = useState<'today' | 'tomorrow' | 'weekend' | null>(
    getQuickPickForDate(initialSelectedDate),
  );
  const [birthPickerStep, setBirthPickerStep] = useState<'year' | 'month' | 'day'>(
    mode === 'dateOfBirth' ? 'year' : 'day',
  );
  const calendarCells = createMonthCells(visibleMonth.getFullYear(), visibleMonth.getMonth());
  const calendarRows = Array.from({ length: Math.ceil(calendarCells.length / 7) }, (_, index) =>
    calendarCells.slice(index * 7, index * 7 + 7),
  );
  const formatDate = (value: Date): string =>
    outputFormat === 'iso'
      ? formatIsoDate(value)
      : outputFormat === 'short'
        ? formatShortDate(value)
        : formatLabelDate(
            value,
            today,
            { today: t('common.today'), tomorrow: t('common.tomorrow') },
            monthLabels,
          );
  const handleSelectDate = (
    nextDate: Date,
    value: string,
    selectedQuickPick?: 'today' | 'tomorrow' | 'weekend',
  ): void => {
    setSelectedDate(nextDate);
    setVisibleMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
    setQuickPick(selectedQuickPick ?? null);
    onApply(value);
  };
  const handleMonthChange = (offset: number): void => {
    setVisibleMonth((currentMonth) => {
      return new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset, 1);
    });
  };
  const handleSelectBirthYear = (year: number): void => {
    setVisibleMonth((currentMonth) => new Date(year, currentMonth.getMonth(), 1));
    setBirthPickerStep('month');
  };
  const handleSelectBirthMonth = (month: number): void => {
    setVisibleMonth((currentMonth) => new Date(currentMonth.getFullYear(), month, 1));
    setBirthPickerStep('day');
  };
  const tomorrow = addDays(today, 1);
  const weekend = getNextSaturday(today);
  const visibleMonthName = monthLabels[visibleMonth.getMonth()] ?? '';
  const monthTitle = `${visibleMonthName.replace(/^./, (letter) =>
    letter.toUpperCase(),
  )} ${visibleMonth.getFullYear()}`;
  const birthYearOptions = Array.from({ length: 110 }, (_, index) => today.getFullYear() - index);
  const isPreviousMonthDisabled =
    mode === 'trip' &&
    new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1).getTime() <=
      new Date(today.getFullYear(), today.getMonth(), 1).getTime();

  if (mode === 'dateOfBirth' && birthPickerStep === 'year') {
    return (
      <>
        <Text style={calendarStyles.stepDescription}>{t('request.chooseBirthYearFirst')}</Text>
        <ScrollView
          style={calendarStyles.yearList}
          contentContainerStyle={calendarStyles.yearListContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={calendarStyles.yearGrid}>
            {birthYearOptions.map((year) => {
              const selected = year === visibleMonth.getFullYear();

              return (
                <Pressable
                  testID={`calendar-year-${year}`}
                  key={year}
                  accessibilityRole="button"
                  onPress={() => handleSelectBirthYear(year)}
                  style={[
                    calendarStyles.yearCell,
                    selected ? calendarStyles.optionCellSelected : null,
                  ]}
                >
                  <Text
                    style={[
                      calendarStyles.optionCellText,
                      selected ? calendarStyles.optionCellTextSelected : null,
                    ]}
                  >
                    {year}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </>
    );
  }

  if (mode === 'dateOfBirth' && birthPickerStep === 'month') {
    return (
      <>
        <Text style={calendarStyles.stepDescription}>
          {t('request.birthYearSelected', { year: visibleMonth.getFullYear() })}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setBirthPickerStep('year')}
          style={calendarStyles.backStepButton}
        >
          <Icon name="chevronLeft" size={16} color={colors.secondary} strokeWidth={2.5} />
          <Text style={calendarStyles.backStepText}>{t('request.changeYear')}</Text>
        </Pressable>
        <View style={calendarStyles.monthGrid}>
          {monthNames.map((monthName, month) => {
            const selected = month === visibleMonth.getMonth();

            return (
              <Pressable
                testID={`calendar-month-${month + 1}`}
                key={monthName}
                accessibilityRole="button"
                onPress={() => handleSelectBirthMonth(month)}
                style={[
                  calendarStyles.monthCell,
                  selected ? calendarStyles.optionCellSelected : null,
                ]}
              >
                <Text
                  style={[
                    calendarStyles.optionCellText,
                    selected ? calendarStyles.optionCellTextSelected : null,
                  ]}
                >
                  {monthName.replace(/^./, (letter) => letter.toUpperCase())}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </>
    );
  }

  return (
    <>
      {mode === 'trip' ? (
        <View style={calendarStyles.quickRow}>
          <SelectionChip
            selected={quickPick === 'today'}
            onPress={() => handleSelectDate(today, formatDate(today), 'today')}
          >
            {t('common.today')}
          </SelectionChip>
          <SelectionChip
            selected={quickPick === 'tomorrow'}
            onPress={() => handleSelectDate(tomorrow, formatDate(tomorrow), 'tomorrow')}
          >
            {t('common.tomorrow')}
          </SelectionChip>
          <SelectionChip
            selected={quickPick === 'weekend'}
            onPress={() => handleSelectDate(weekend, formatDate(weekend), 'weekend')}
          >
            {t('request.thisWeekend')}
          </SelectionChip>
        </View>
      ) : (
        <View style={calendarStyles.dayStepHeader}>
          <Text style={calendarStyles.stepDescription}>
            {visibleMonth.getFullYear()} ·{' '}
            {visibleMonthName.replace(/^./, (letter) => letter.toUpperCase())}.{' '}
            {t('request.chooseDayNow')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setBirthPickerStep('month')}
            style={calendarStyles.backStepButton}
          >
            <Icon name="chevronLeft" size={16} color={colors.secondary} strokeWidth={2.5} />
            <Text style={calendarStyles.backStepText}>{t('request.changeMonth')}</Text>
          </Pressable>
        </View>
      )}

      <View style={calendarStyles.monthHeader}>
        <Text style={calendarStyles.monthTitle}>{monthTitle}</Text>
        <View style={calendarStyles.monthControls}>
          {mode === 'trip' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isPreviousMonthDisabled }}
              disabled={isPreviousMonthDisabled}
              onPress={() => handleMonthChange(-1)}
              style={[
                calendarStyles.monthArrowButton,
                isPreviousMonthDisabled ? calendarStyles.monthArrowButtonDisabled : null,
              ]}
            >
              <Icon
                name="chevronLeft"
                size={17}
                color={isPreviousMonthDisabled ? colors.tertiary : colors.secondary}
                strokeWidth={2.5}
              />
            </Pressable>
          ) : null}
          {mode === 'trip' ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => handleMonthChange(1)}
              style={calendarStyles.monthArrowButton}
            >
              <Icon name="chevronRight" size={17} color={colors.secondary} strokeWidth={2.5} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={calendarStyles.weekRow}>
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
          <Text key={`${day}-${index}`} style={calendarStyles.weekLabel}>
            {day}
          </Text>
        ))}
      </View>

      <View style={calendarStyles.calendarGrid}>
        {calendarRows.map((row, rowIndex) => (
          <View key={`week-${rowIndex}`} style={calendarStyles.calendarRow}>
            {row.map((dateCell, columnIndex) => {
              const selected = Boolean(dateCell && isSameLocalDay(dateCell, selectedDate));
              const disabled = !dateCell || (mode === 'trip' && isBeforeLocalDay(dateCell, today));

              return (
                <Pressable
                  testID={dateCell ? `calendar-day-${formatIsoDate(dateCell)}` : undefined}
                  key={dateCell ? dateCell.toISOString() : `empty-${rowIndex}-${columnIndex}`}
                  accessibilityState={disabled ? { disabled: true } : undefined}
                  style={[
                    calendarStyles.dayCell,
                    dateCell ? null : calendarStyles.emptyDayCell,
                    disabled && dateCell ? calendarStyles.dayCellDisabled : null,
                    selected ? calendarStyles.dayCellSelected : null,
                  ]}
                  disabled={disabled}
                  onPress={() => {
                    if (!disabled && dateCell) {
                      handleSelectDate(dateCell, formatDate(dateCell));
                    }
                  }}
                >
                  <Text
                    style={[
                      calendarStyles.dayText,
                      dateCell ? null : calendarStyles.emptyDayText,
                      disabled && dateCell ? calendarStyles.dayTextDisabled : null,
                      selected ? calendarStyles.dayTextSelected : null,
                    ]}
                  >
                    {dateCell?.getDate() ?? ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </>
  );
}

function createRequestSheetStyles(colors: DesignTokenSet) {
  return StyleSheet.create({
    loadingRow: {
      paddingVertical: 24,
      alignItems: 'center',
    },
    emptyRow: {
      paddingVertical: 24,
      alignItems: 'center',
    },
    emptyText: {
      color: colors.secondary,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '700',
    },
  });
}

function createCalendarStyles(colors: DesignTokenSet) {
  return StyleSheet.create({
    quickRow: {
      flexDirection: 'row',
      gap: 8,
    },
    stepDescription: {
      color: colors.secondary,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '800',
    },
    dayStepHeader: {
      gap: 8,
    },
    backStepButton: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 2,
    },
    backStepText: {
      color: colors.secondary,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '900',
    },
    yearList: {
      flex: 1,
      minHeight: 0,
    },
    yearListContent: {
      paddingBottom: 20,
    },
    yearGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      paddingBottom: 4,
    },
    yearCell: {
      width: '23%',
      minWidth: 66,
      height: 42,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    monthGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    monthCell: {
      width: '31%',
      minWidth: 92,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    optionCellSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primary,
    },
    optionCellText: {
      color: colors.primary,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '900',
    },
    optionCellTextSelected: {
      color: colors.surface,
    },
    monthHeader: {
      height: 32,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    monthTitle: {
      color: colors.primary,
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
      borderColor: colors.border,
      borderRadius: 10,
      backgroundColor: colors.surface,
    },
    monthArrowButtonDisabled: {
      opacity: 0.45,
    },
    weekRow: {
      flexDirection: 'row',
      gap: 6,
    },
    weekLabel: {
      flex: 1,
      color: colors.secondary,
      textAlign: 'center',
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '900',
    },
    calendarGrid: {
      gap: 8,
    },
    calendarRow: {
      flexDirection: 'row',
      gap: 6,
    },
    dayCell: {
      flex: 1,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    dayCellSelected: {
      backgroundColor: colors.primary,
    },
    dayCellDisabled: {
      backgroundColor: colors.subtle,
      opacity: 0.45,
    },
    emptyDayCell: {
      backgroundColor: 'transparent',
    },
    dayText: {
      color: colors.primary,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '800',
    },
    dayTextSelected: {
      color: colors.surface,
    },
    dayTextDisabled: {
      color: colors.tertiary,
    },
    emptyDayText: {
      color: 'transparent',
    },
    selectedFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
    },
    selectedLabel: {
      color: colors.secondary,
      fontSize: 11,
      lineHeight: 14,
      fontWeight: '900',
    },
    selectedValue: {
      color: colors.primary,
      fontSize: 18,
      lineHeight: 24,
      fontWeight: '900',
    },
  });
}
