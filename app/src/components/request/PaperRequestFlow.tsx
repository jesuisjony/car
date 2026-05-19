import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  PrimaryButton,
  Icon,
  type IconName,
  RecentRoutesCard,
  SearchCard,
  SecondaryButton,
  SegmentedControl,
  UpcomingTripCard,
  UserGreeting,
} from '@car/ui';

export const requestColors = {
  app: '#F8F6F0',
  surface: '#FFFFFF',
  muted: '#F1EFE7',
  subtle: '#FAF9F5',
  border: '#E5E3D9',
  disabledBorder: '#D6D2C8',
  primary: '#1C1C1C',
  secondary: '#555555',
  tertiary: '#8A8A8A',
  action: '#111111',
  accent: '#ECF39E',
  accentBorder: '#DDE884',
};

type ScreenProps = PropsWithChildren<{
  scroll?: boolean;
  footer?: ReactNode;
  centered?: boolean;
}>;

export function RequestScreen({
  children,
  scroll = true,
  footer,
  centered,
}: ScreenProps): JSX.Element {
  const insets = useSafeAreaInsets();
  const contentStyle = {
    paddingTop: insets.top + 24,
    paddingBottom: Math.max(insets.bottom, 16) + 24,
    paddingHorizontal: 24,
    gap: 24,
    flexGrow: 1,
  };

  if (!scroll) {
    return (
      <View
        style={[
          styles.screen,
          contentStyle,
          centered ? { alignItems: 'center', justifyContent: 'center' } : null,
        ]}
      >
        {children}
        {footer}
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={contentStyle}>
      {children}
      {footer}
    </ScrollView>
  );
}

type HeaderProps = {
  title?: string;
  centerLabel?: string;
  rightSlot?: ReactNode;
  onBackPress?: () => void;
};

export function RequestHeader({
  title,
  centerLabel,
  rightSlot,
  onBackPress,
}: HeaderProps): JSX.Element {
  return (
    <View style={styles.header}>
      <Pressable onPress={onBackPress} style={styles.backButton} accessibilityRole="button">
        <Icon name="chevronLeft" size={22} color={requestColors.primary} strokeWidth={2.5} />
      </Pressable>
      <Text style={centerLabel ? styles.headerCenterLabel : styles.headerTitle}>
        {centerLabel ?? title}
      </Text>
      <View style={styles.headerRight}>{rightSlot}</View>
    </View>
  );
}

type RequestHomeContentProps = {
  origin: string;
  destination: string;
  dateLabel?: string;
  seatsLabel?: string;
  userName?: string;
  userInitials?: string;
  onOriginPress?: () => void;
  onDestinationPress?: () => void;
  onDatePress?: () => void;
  onSeatsPress?: () => void;
  onSearchPress?: () => void;
};

export function RequestHomeContent({
  origin,
  destination,
  dateLabel = 'Hoy',
  seatsLabel = '1 asiento',
  userName = 'Viajero',
  userInitials = '—',
  onOriginPress,
  onDestinationPress,
  onDatePress,
  onSeatsPress,
  onSearchPress,
}: RequestHomeContentProps): JSX.Element {
  return (
    <View style={styles.homeContent}>
      <UserGreeting initials={userInitials} greeting="Buen día," name={userName} />

      <SegmentedControl
        options={[
          { label: 'Buscar', value: 'request' },
          { label: 'Ofrecer', value: 'offer' },
        ]}
        value="request"
        onChange={() => undefined}
      />

      <SearchCard
        origin={origin}
        destination={destination}
        dateLabel={dateLabel}
        seatsLabel={seatsLabel}
        onOriginPress={onOriginPress}
        onDestinationPress={onDestinationPress}
        onDatePress={onDatePress}
        onSeatsPress={onSeatsPress}
        onSearchPress={onSearchPress}
      />

      <RecentRoutesCard
        routes={[
          {
            id: 'ba-sf',
            from: 'Buenos Aires',
            to: 'Santa Fe',
            subtitle: 'Hoy · 2 opciones cerca',
            price: 'ARS 3.200',
          },
          {
            id: 'rosario-parana',
            from: 'Rosario',
            to: 'Paraná',
            subtitle: 'Ruta frecuente',
            price: 'ARS 2.000',
          },
        ]}
      />

      <UpcomingTripCard
        trips={[
          {
            id: 'demo',
            title: `Viaje a ${destination || 'Destino'}`,
            subtitle: 'Hoy · 18:45',
            detail: `${userName} · ${origin || 'Origen'} → ${destination || 'Destino'}`,
            price: 'ARS 2.500',
            status: 'CONFIRMADO',
            statusVariant: 'success',
          },
        ]}
      />
    </View>
  );
}

type BottomSheetStateProps = PropsWithChildren<{
  origin: string;
  destination: string;
  title: string;
  onClosePress?: () => void;
  onOriginPress?: () => void;
  onDestinationPress?: () => void;
  onDatePress?: () => void;
  onSearchPress?: () => void;
}>;

export function RequestBottomSheetState({
  origin,
  destination,
  title,
  onClosePress,
  onOriginPress,
  onDestinationPress,
  onDatePress,
  onSearchPress,
  children,
}: BottomSheetStateProps): JSX.Element {
  return (
    <View style={styles.overlayScreen}>
      <RequestHomeContent
        origin={origin}
        destination={destination}
        onOriginPress={onOriginPress}
        onDestinationPress={onDestinationPress}
        onDatePress={onDatePress}
        onSearchPress={onSearchPress}
      />
      <View style={styles.scrim} />
      <View style={styles.bottomSheet}>
        <SheetHandle />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Pressable onPress={onClosePress} accessibilityRole="button">
            <Icon name="x" size={20} color={requestColors.secondary} strokeWidth={2.5} />
          </Pressable>
        </View>
        {children}
      </View>
    </View>
  );
}

export function SheetHandle(): JSX.Element {
  return <View style={styles.sheetHandle} />;
}

type LocationRowProps = {
  title: string;
  subtitle: string;
  meta?: string;
  emphasized?: boolean;
  onPress?: () => void;
};

export function LocationRow({
  title,
  subtitle,
  meta,
  emphasized,
  onPress,
}: LocationRowProps): JSX.Element {
  return (
    <Pressable onPress={onPress} style={styles.locationRow}>
      <View>
        <Text style={styles.locationTitle}>{title}</Text>
        <Text style={styles.locationSubtitle}>{subtitle}</Text>
      </View>
      {meta ? (
        <Text style={[styles.locationMeta, emphasized ? styles.locationMetaEmphasized : null]}>
          {meta}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function SectionLabel({ children }: PropsWithChildren): JSX.Element {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
};

export function SheetSearchField({
  value,
  onChangeText,
  placeholder,
}: SearchFieldProps): JSX.Element {
  return (
    <View style={styles.searchField}>
      <Icon name="search" size={18} color={requestColors.secondary} strokeWidth={2.25} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={requestColors.tertiary}
        style={styles.searchInput}
        autoCapitalize="words"
        autoCorrect={false}
      />
    </View>
  );
}

export function KeyboardPlaceholder(): JSX.Element {
  return (
    <View style={styles.keyboardPlaceholder}>
      {[32, 32, 32, 64, 40, 40, 40, 52, 52, 128, 52].map((width, index) => (
        <View key={`${width}-${index}`} style={[styles.keyCap, { width }]} />
      ))}
    </View>
  );
}

type PaymentMethod = {
  id: string;
  title: string;
  subtitle: string;
  iconName: IconName;
};

type PaymentMethodListProps = {
  selectedId: string;
  onSelect: (id: string) => void;
};

export function PaymentMethodList({ selectedId, onSelect }: PaymentMethodListProps): JSX.Element {
  const methods: PaymentMethod[] = [
    {
      id: 'dlocal',
      title: 'Transferencia al conductor',
      subtitle: 'Sin comisión',
      iconName: 'landmark',
    },
    { id: 'cash', title: 'Efectivo al conductor', subtitle: 'Sin comisión', iconName: 'banknote' },
    {
      id: 'card',
      title: 'Tarjeta de crédito o débito',
      subtitle: '12% de comisión por servicio',
      iconName: 'creditCard',
    },
  ];

  return (
    <View style={styles.paymentList}>
      {methods.map((method) => {
        const selected = method.id === selectedId;

        return (
          <Pressable
            key={method.id}
            onPress={() => onSelect(method.id)}
            style={[styles.paymentRow, selected ? styles.paymentRowSelected : null]}
          >
            <View style={styles.paymentIcon}>
              <Icon name={method.iconName} size={20} color={requestColors.primary} />
            </View>
            <View style={styles.paymentTextGroup}>
              <Text style={styles.paymentTitle}>{method.title}</Text>
              <Text style={styles.paymentSubtitle}>{method.subtitle}</Text>
            </View>
            {selected ? (
              <Icon name="circleCheck" size={20} color={requestColors.primary} strokeWidth={2.25} />
            ) : (
              <View style={styles.paymentRadio} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

type TripSummaryCardProps = {
  origin?: string;
  destination?: string;
  date?: string;
  time?: string;
  driverName?: string;
  price?: string;
};

export function TripSummaryCard({
  origin = 'Origen',
  destination = 'Destino',
  date = 'Hoy',
  time = '—',
  driverName = 'Conductor',
  price = '—',
}: TripSummaryCardProps): JSX.Element {
  return (
    <View style={styles.summaryCard}>
      <View>
        <Text style={styles.summaryEyebrow}>VIAJE</Text>
        <Text style={styles.summaryTitle}>
          {origin} → {destination}
        </Text>
        <Text style={styles.summarySubtitle}>
          {date} · {time} · {driverName}
        </Text>
      </View>
      <Text style={styles.summaryPrice}>{price}</Text>
    </View>
  );
}

type InfoRowProps = {
  label: string;
  value: string;
};

export function InfoRow({ label, value }: InfoRowProps): JSX.Element {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

type SelectionChipProps = PropsWithChildren<{
  selected?: boolean;
  onPress?: () => void;
}>;

export function SelectionChip({ selected, onPress, children }: SelectionChipProps): JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.selectionChip, selected ? styles.selectedChip : null]}
    >
      <Text style={[styles.selectionChipText, selected ? styles.selectedChipText : null]}>
        {children}
      </Text>
    </Pressable>
  );
}

export function RequestBottomNav(): JSX.Element {
  const items: Array<{ label: string; iconName: IconName }> = [
    { label: 'Inicio', iconName: 'home' },
    { label: 'Viajes', iconName: 'car' },
    { label: 'Pagos', iconName: 'wallet' },
    { label: 'Perfil', iconName: 'user' },
  ];

  return (
    <View style={styles.bottomNav}>
      {items.map((item, index) => (
        <View key={item.label} style={[styles.navItem, index === 0 ? styles.navItemActive : null]}>
          <Icon
            name={item.iconName}
            size={18}
            color={index === 0 ? requestColors.primary : requestColors.secondary}
            strokeWidth={2.25}
          />
          <Text style={[styles.navLabel, index === 0 ? styles.navLabelActive : null]}>
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: requestColors.app,
  },
  header: {
    height: 44,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 10,
    backgroundColor: requestColors.surface,
  },
  headerTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  headerCenterLabel: {
    flex: 1,
    textAlign: 'center',
    color: requestColors.tertiary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
  },
  headerRight: {
    width: 40,
    alignItems: 'flex-end',
  },
  homeContent: {
    gap: 16,
  },
  overlayScreen: {
    flex: 1,
    backgroundColor: requestColors.app,
    paddingTop: 24,
    paddingHorizontal: 24,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(28, 28, 28, 0.28)',
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '70%',
    gap: 16,
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 24,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    borderColor: requestColors.border,
    backgroundColor: requestColors.surface,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 999,
    backgroundColor: requestColors.primary,
  },
  sheetHeader: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: requestColors.primary,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  locationRow: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: requestColors.border,
  },
  locationTitle: {
    color: requestColors.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  locationSubtitle: {
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  locationMeta: {
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  locationMetaEmphasized: {
    color: requestColors.primary,
  },
  sectionLabel: {
    color: requestColors.secondary,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  searchField: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.subtle,
  },
  searchInput: {
    flex: 1,
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  keyboardPlaceholder: {
    marginTop: 'auto',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
  },
  keyCap: {
    height: 28,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 8,
    backgroundColor: requestColors.muted,
  },
  paymentList: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  paymentRow: {
    minHeight: 73,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 16,
    backgroundColor: requestColors.surface,
  },
  paymentRowSelected: {
    borderColor: requestColors.accent,
    backgroundColor: requestColors.subtle,
  },
  paymentIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 14,
    backgroundColor: requestColors.muted,
  },
  paymentTextGroup: {
    flex: 1,
    gap: 3,
  },
  paymentTitle: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  paymentSubtitle: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
  },
  paymentRadio: {
    width: 18,
    height: 18,
    borderWidth: 2,
    borderColor: requestColors.disabledBorder,
    borderRadius: 999,
    backgroundColor: requestColors.surface,
  },
  summaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  summaryEyebrow: {
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  summaryTitle: {
    marginTop: 4,
    color: requestColors.primary,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
  },
  summarySubtitle: {
    color: requestColors.secondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  summaryPrice: {
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  infoLabel: {
    color: requestColors.secondary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '500',
  },
  infoValue: {
    color: requestColors.primary,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  selectionChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 12,
    backgroundColor: requestColors.subtle,
  },
  selectedChip: {
    borderColor: requestColors.accentBorder,
    backgroundColor: requestColors.accent,
  },
  selectionChipText: {
    color: requestColors.primary,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '900',
  },
  selectedChipText: {
    color: requestColors.primary,
  },
  bottomNav: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginHorizontal: -24,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderTopColor: requestColors.border,
    backgroundColor: requestColors.surface,
  },
  navItem: {
    height: 52,
    minWidth: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  navItemActive: {
    backgroundColor: requestColors.accent,
  },
  navLabel: {
    color: requestColors.secondary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '600',
  },
  navLabelActive: {
    color: requestColors.primary,
    fontWeight: '800',
  },
});

export { PrimaryButton, SecondaryButton };
