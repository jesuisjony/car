import type { BusTripDetail } from '@car/shared';
import type { DesignTokenSet } from '@car/ui';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppThemeColors } from '../../lib/themeColors';

type BusSeat = BusTripDetail['seats'][number];

type BusSeatMapProps = {
  trip: BusTripDetail;
  selectedSeatTypeId: string | null;
  selectedSeatNumbers: string[];
  maxSelectable?: number;
  onToggleSeatNumber: (seatNumber: string) => void;
};

function getSeatSortValue(seat: BusSeat): number {
  const numericSeat = Number(seat.number);

  return Number.isFinite(numericSeat) ? numericSeat : Number.MAX_SAFE_INTEGER;
}

function getSeatRows(seats: BusSeat[]): BusSeat[][] {
  const sortedSeats = [...seats].sort(
    (left, right) => getSeatSortValue(left) - getSeatSortValue(right),
  );
  const rows: BusSeat[][] = [];

  for (let index = 0; index < sortedSeats.length; index += 4) {
    rows.push(sortedSeats.slice(index, index + 4));
  }

  return rows;
}

function getDeckLabel(deck: number): string {
  return deck === 1 ? 'Planta baja' : 'Planta alta';
}

export function BusSeatMap({
  trip,
  selectedSeatTypeId,
  selectedSeatNumbers,
  maxSelectable = 5,
  onToggleSeatNumber,
}: BusSeatMapProps): JSX.Element {
  const colors = useAppThemeColors();
  const styles = useMemo(() => createBusSeatMapStyles(colors), [colors]);
  const decks = useMemo(() => {
    const seatDecks = new Set(trip.seats.map((seat) => seat.deck));
    return Array.from({ length: trip.deckCount }, (_, index) => index + 1)
      .filter((deck) => deck <= 2)
      .concat([...seatDecks].filter((deck) => deck > trip.deckCount && deck <= 2))
      .filter((deck, index, allDecks) => allDecks.indexOf(deck) === index)
      .sort((left, right) => left - right);
  }, [trip.deckCount, trip.seats]);
  const selectedSeat = trip.seats.find((seat) => seat.number === selectedSeatNumbers[0]);
  const initialDeck = selectedSeat?.deck ?? decks[0] ?? 1;
  const [activeDeck, setActiveDeck] = useState(initialDeck);
  const visibleSeats = trip.seats.filter((seat) => seat.deck === activeDeck);
  const seatRows = getSeatRows(visibleSeats);

  useEffect(() => {
    if (selectedSeat?.deck && selectedSeat.deck !== activeDeck) {
      setActiveDeck(selectedSeat.deck);
    }
  }, [activeDeck, selectedSeat?.deck]);

  return (
    <View style={styles.shell}>
      <View style={styles.legendRow}>
        <LegendItem styles={styles} color={colors.surface} label="Disponible" />
        <LegendItem styles={styles} color={colors.action} label="Seleccionados" />
        <LegendItem styles={styles} color={colors.muted} label="No disponible" />
      </View>

      {decks.length > 1 ? (
        <View style={styles.deckTabs}>
          {decks.map((deck) => (
            <Pressable
              key={deck}
              accessibilityRole="button"
              onPress={() => setActiveDeck(deck)}
              style={[styles.deckTab, activeDeck === deck ? styles.deckTabActive : null]}
            >
              <Text
                style={[styles.deckTabText, activeDeck === deck ? styles.deckTabTextActive : null]}
              >
                {getDeckLabel(deck)}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.busShell}>
        <View style={styles.driverCabin}>
          <Text style={styles.driverCabinText}>
            {activeDeck === 1 ? 'Frente / conductor' : 'Frente del piso superior'}
          </Text>
        </View>

        <View style={styles.seatRows}>
          {seatRows.map((row, rowIndex) => (
            <View key={`${activeDeck}-${rowIndex}`} style={styles.seatRow}>
              {row.map((seat, seatIndex) => {
                const selected = selectedSeatNumbers.includes(seat.number);
                const blockedByType = Boolean(
                  selectedSeatTypeId && seat.seatTypeId !== selectedSeatTypeId,
                );
                const disabled =
                  !seat.available ||
                  blockedByType ||
                  (!selected && selectedSeatNumbers.length >= maxSelectable);
                const aisleAfter = seatIndex === 1;

                return (
                  <Pressable
                    testID={`bus-seat-${seat.number}`}
                    key={seat.number}
                    accessibilityRole="button"
                    accessibilityState={{ disabled, selected }}
                    disabled={disabled}
                    onPress={() => onToggleSeatNumber(seat.number)}
                    style={[
                      styles.seat,
                      aisleAfter ? styles.seatAisleGap : null,
                      disabled ? styles.seatUnavailable : null,
                      selected ? styles.seatSelected : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.seatText,
                        disabled ? styles.seatTextUnavailable : null,
                        selected ? styles.seatTextSelected : null,
                      ]}
                    >
                      {seat.number}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function LegendItem({
  styles,
  color,
  label,
}: {
  styles: ReturnType<typeof createBusSeatMapStyles>;
  color: string;
  label: string;
}): JSX.Element {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendSwatch, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

function createBusSeatMapStyles(colors: DesignTokenSet) {
  return StyleSheet.create({
    shell: {
      gap: 12,
    },
    legendRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    legendSwatch: {
      width: 16,
      height: 16,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 5,
    },
    legendLabel: {
      color: colors.secondary,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '800',
    },
    deckTabs: {
      flexDirection: 'row',
      gap: 8,
      padding: 4,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      backgroundColor: colors.muted,
    },
    deckTab: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 42,
      borderRadius: 14,
    },
    deckTabActive: {
      backgroundColor: colors.surface,
    },
    deckTabText: {
      color: colors.secondary,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '900',
    },
    deckTabTextActive: {
      color: colors.primary,
    },
    busShell: {
      gap: 18,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 28,
      backgroundColor: colors.surface,
    },
    driverCabin: {
      alignSelf: 'center',
      paddingHorizontal: 18,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: colors.muted,
    },
    driverCabinText: {
      color: colors.secondary,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: '900',
    },
    seatRows: {
      alignItems: 'center',
      gap: 10,
    },
    seatRow: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
    },
    seat: {
      width: 48,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 14,
      backgroundColor: colors.surface,
    },
    seatAisleGap: {
      marginRight: 18,
    },
    seatUnavailable: {
      borderColor: colors.disabledBorder,
      backgroundColor: colors.muted,
    },
    seatSelected: {
      borderColor: colors.action,
      backgroundColor: colors.action,
    },
    seatText: {
      color: colors.primary,
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '900',
    },
    seatTextUnavailable: {
      color: colors.tertiary,
    },
    seatTextSelected: {
      color: colors.surface,
    },
  });
}
