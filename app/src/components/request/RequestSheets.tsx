import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@car/ui';

import { useCitySearch } from '../../lib/cities';
import {
  LocationRow,
  PrimaryButton,
  SectionLabel,
  SelectionChip,
  SheetSearchField,
  requestColors,
} from './PaperRequestFlow';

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
  idleSectionLabel = 'UBICACIÓN ACTUAL',
  idleLocations = [
    {
      title: CURRENT_CITY,
      subtitle: CURRENT_CITY_SUBTITLE,
      meta: 'actual',
      emphasized: true,
    },
  ],
  onSelect,
}: {
  initialQuery: string;
  placeholder: string;
  autoFocus?: boolean;
  idleSectionLabel?: string;
  idleLocations?: IdleLocation[];
  onSelect: (value: string) => void;
}): JSX.Element {
  const [query, setQuery] = useState(initialQuery);
  const { data, isLoading } = useCitySearch(query, { limit: 8 });
  const hasQuery = query.trim().length > 0;
  const results = data?.items ?? [];

  return (
    <>
      <SheetSearchField
        value={query}
        onChangeText={setQuery}
        placeholder={placeholder}
        autoFocus={autoFocus}
      />

      {!hasQuery && idleLocations.length > 0 && (
        <>
          <SectionLabel>{idleSectionLabel}</SectionLabel>
          <View>
            {idleLocations.map((location) => (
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
          <ActivityIndicator size="small" color={requestColors.primary} />
        </View>
      )}

      {hasQuery && !isLoading && results.length === 0 && (
        <View style={styles.emptyRow}>
          <Text style={styles.emptyText}>No se encontraron ciudades</Text>
        </View>
      )}

      {hasQuery && !isLoading && results.length > 0 && (
        <>
          <SectionLabel>RESULTADOS</SectionLabel>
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
  return (
    <CitySearchSheet
      initialQuery=""
      placeholder="¿A dónde vas?"
      autoFocus
      idleSectionLabel="RECIENTES"
      idleLocations={RECENT_DESTINATIONS}
      onSelect={onSelect}
    />
  );
}

const days = [
  '',
  '',
  '',
  '1',
  '2',
  '3',
  '4',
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
  '25',
  '26',
  '27',
  '28',
  '29',
  '30',
  '31',
];

export function CalendarSheet({
  initialDate,
  onApply,
}: {
  initialDate?: string;
  onApply: (date: string) => void;
}): JSX.Element {
  const [selectedDate, setSelectedDate] = useState(initialDate || 'Hoy, 5 de mayo');
  const [quickPick, setQuickPick] = useState<'today' | 'tomorrow' | 'weekend'>('today');

  return (
    <>
      <View style={calendarStyles.quickRow}>
        <SelectionChip
          selected={quickPick === 'today'}
          onPress={() => {
            setQuickPick('today');
            setSelectedDate('Hoy, 5 de mayo');
          }}
        >
          Hoy
        </SelectionChip>
        <SelectionChip
          selected={quickPick === 'tomorrow'}
          onPress={() => {
            setQuickPick('tomorrow');
            setSelectedDate('Mañana, 6 de mayo');
          }}
        >
          Mañana
        </SelectionChip>
        <SelectionChip
          selected={quickPick === 'weekend'}
          onPress={() => {
            setQuickPick('weekend');
            setSelectedDate('Sábado, 9 de mayo');
          }}
        >
          Este finde
        </SelectionChip>
      </View>

      <View style={calendarStyles.monthHeader}>
        <Text style={calendarStyles.monthTitle}>Mayo 2026</Text>
        <View style={calendarStyles.monthControls}>
          <View style={calendarStyles.monthArrowButton}>
            <Icon name="chevronLeft" size={17} color={requestColors.secondary} strokeWidth={2.5} />
          </View>
          <View style={calendarStyles.monthArrowButton}>
            <Icon name="chevronRight" size={17} color={requestColors.secondary} strokeWidth={2.5} />
          </View>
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
        {days.map((day, index) => {
          const selected = index === 8;

          return (
            <Pressable
              key={`${day}-${index}`}
              style={[calendarStyles.dayCell, selected ? calendarStyles.dayCellSelected : null]}
              disabled={!day}
              onPress={() => {
                if (day) {
                  setSelectedDate(`${day} de mayo`);
                }
              }}
            >
              <Text
                style={[calendarStyles.dayText, selected ? calendarStyles.dayTextSelected : null]}
              >
                {day}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={calendarStyles.selectedFooter}>
        <View>
          <Text style={calendarStyles.selectedLabel}>SELECCIONADO</Text>
          <Text style={calendarStyles.selectedValue}>{selectedDate}</Text>
        </View>
        <PrimaryButton size="md" onPress={() => onApply(selectedDate)} className="w-32 rounded-xl">
          Aplicar
        </PrimaryButton>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  loadingRow: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyRow: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
});

const calendarStyles = StyleSheet.create({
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
    backgroundColor: requestColors.surface,
  },
  dayCellSelected: {
    backgroundColor: requestColors.primary,
  },
  dayText: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  dayTextSelected: {
    color: requestColors.surface,
  },
  selectedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  selectedLabel: {
    color: requestColors.secondary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
  },
  selectedValue: {
    color: requestColors.primary,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900',
  },
});
