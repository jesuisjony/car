import { usePathname, useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import type { PropsWithChildren, ReactNode } from 'react';
import { useEffect, useMemo } from 'react';
import {
  Dimensions,
  Keyboard,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme as useNativeColorScheme,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  PrimaryButton,
  Icon,
  getPressedFeedbackStyle,
  type IconName,
  RecentRoutesCard,
  SearchCard,
  SecondaryButton,
  SegmentedControl,
  UpcomingTripCard,
  UserGreeting,
} from '@car/ui';

import { AppHeader } from '../AppHeader';
import { useAuthSession } from '../../lib/auth';
import { useTranslation } from '../../i18n';
import { triggerNavItemHaptic, useBottomSheetAppearHaptic } from '../../lib/haptics';
import { isStaticDemoMode } from '../../lib/demoMode';
import {
  useDemoAwareAppThemeColors,
  useResolvedAppTheme,
  type DesignTokenSet,
} from '../../lib/themeColors';
import { resolveThemeMode, useThemeStore } from '../../store/theme';
import { webAppContentFrameStyle } from '../layout/WebAppFrame';
import { FloatingGlassBottomSheetBackground } from '../sheets/FloatingGlassBottomSheetBackground';
import {
  floatingBottomSheetGlassMetrics,
  floatingBottomSheetMetrics,
  floatingBottomSheetSurfaceStyle,
  getFloatingBottomSheetBottomGap,
} from '../sheets/floatingBottomSheet';

import { paperRequestColors as requestColors } from '@car/ui';

export { requestColors };

export type RequestThemeColors = Pick<
  DesignTokenSet,
  keyof typeof requestColors | 'accentText' | 'actionText'
>;

export function useRequestThemeColors(): RequestThemeColors {
  return useDemoAwareAppThemeColors();
}

function getFinitePositiveNumber(value: number, fallback: number): number {
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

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
  const colors = useRequestThemeColors();

  if (footer) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.app }]}>
        {scroll ? (
          <ScrollView
            style={{ flex: 1, backgroundColor: colors.app }}
            contentContainerStyle={{
              paddingTop: insets.top + 24,
              paddingHorizontal: 24,
              gap: 24,
              paddingBottom: 24,
            }}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              {
                flex: 1,
                paddingTop: insets.top + 24,
                paddingHorizontal: 24,
                gap: 24,
                paddingBottom: 24,
              },
              centered ? { alignItems: 'center', justifyContent: 'center' } : null,
            ]}
          >
            {children}
          </View>
        )}
        <View style={{ paddingBottom: Math.max(insets.bottom, 16) }}>{footer}</View>
      </View>
    );
  }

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
          { backgroundColor: colors.app },
          contentStyle,
          centered ? { alignItems: 'center', justifyContent: 'center' } : null,
        ]}
      >
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.app }]}
      contentContainerStyle={contentStyle}
    >
      {children}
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
  return <AppHeader title={centerLabel ?? title} rightSlot={rightSlot} onBackPress={onBackPress} />;
}

type RequestHomeContentProps = {
  origin: string;
  destination: string;
  dateLabel?: string;
  seatsLabel?: string;
  userName?: string;
  userInitials?: string;
  searchCornerPillLabel?: string;
  searchCornerPillAccessibilityLabel?: string;
  belowSearchContent?: ReactNode;
  recentRoutes?: Array<{ id: string; from: string; to: string; subtitle: string; price: string }>;
  upcomingTrips?: Array<{
    id: string;
    title: string;
    subtitle: string;
    detail: string;
    price: string;
    status: string;
    statusVariant: 'success' | 'info' | 'warning' | 'default';
  }>;
  onOriginPress?: () => void;
  onDestinationPress?: () => void;
  onDatePress?: () => void;
  onSeatsPress?: () => void;
  onSearchPress?: () => void;
  onSearchCornerPillPress?: () => void;
  onOfferPress?: () => void;
};

export function RequestHomeContent({
  origin,
  destination,
  dateLabel,
  seatsLabel,
  userName,
  userInitials = '—',
  searchCornerPillLabel,
  searchCornerPillAccessibilityLabel,
  belowSearchContent,
  recentRoutes,
  upcomingTrips,
  onOriginPress,
  onDestinationPress,
  onDatePress,
  onSeatsPress,
  onSearchPress,
  onSearchCornerPillPress,
  onOfferPress,
}: RequestHomeContentProps): JSX.Element {
  const { t } = useTranslation();
  const resolvedDateLabel = dateLabel ?? t('common.today');
  const resolvedSeatsLabel = seatsLabel ?? t('request.seatsLabelShort', { count: 1 });
  const resolvedUserName = userName ?? t('common.traveler');
  const isDemoMode = isStaticDemoMode();
  const colors = useRequestThemeColors();
  const demoRequestIconColor = isDemoMode ? colors.primary : undefined;

  return (
    <View style={styles.homeContent}>
      <UserGreeting
        initials={userInitials}
        greeting={t('request.goodDay')}
        name={resolvedUserName}
      />

      <SegmentedControl
        options={[
          { label: t('request.searchMode'), value: 'request' },
          { label: t('request.offerMode'), value: 'offer' },
        ]}
        value="request"
        onChange={(value) => {
          if (value === 'offer') {
            onOfferPress?.();
          }
        }}
      />

      <SearchCard
        testIDPrefix="request-search"
        origin={origin}
        destination={destination}
        originLabel={t('request.originCityLabel')}
        destinationLabel={t('request.destinationCityLabel')}
        dateLabel={resolvedDateLabel}
        seatsLabel={resolvedSeatsLabel}
        actionLabel={t('request.searchTrips')}
        cornerPillLabel={searchCornerPillLabel}
        cornerPillAccessibilityLabel={searchCornerPillAccessibilityLabel}
        cornerPillIconColor={demoRequestIconColor}
        dateIconColor={demoRequestIconColor}
        onOriginPress={onOriginPress}
        onDestinationPress={onDestinationPress}
        onDatePress={onDatePress}
        onSeatsPress={onSeatsPress}
        onSearchPress={onSearchPress}
        onCornerPillPress={onSearchCornerPillPress}
      />

      {belowSearchContent}

      {recentRoutes && recentRoutes.length > 0 ? <RecentRoutesCard routes={recentRoutes} /> : null}

      {upcomingTrips && upcomingTrips.length > 0 ? (
        <UpcomingTripCard trips={upcomingTrips} />
      ) : null}
    </View>
  );
}

type VerificationPromptBannerProps = {
  title: string;
  description: string;
  onPress?: () => void;
  disabled?: boolean;
  iconName?: IconName;
  testID?: string;
};

export function VerificationPromptBanner({
  title,
  description,
  onPress,
  disabled = false,
  iconName = 'chevronRight',
  testID = 'verification-prompt-banner',
}: VerificationPromptBannerProps): JSX.Element {
  const isInteractive = Boolean(onPress) && !disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !isInteractive }}
      disabled={!isInteractive}
      testID={testID}
      onPressIn={() => {
        if (isInteractive) {
          triggerNavItemHaptic();
        }
      }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.verificationBannerPressable,
        getPressedFeedbackStyle(pressed, !isInteractive),
        disabled ? styles.verificationBannerDisabled : null,
        Platform.OS === 'web' && isInteractive ? styles.verificationBannerWeb : null,
      ]}
    >
      <View pointerEvents="none" style={styles.verificationBanner}>
        <View style={styles.verificationBannerCopy}>
          <Text style={styles.verificationBannerTitle}>{title}</Text>
          <Text style={styles.verificationBannerDescription}>{description}</Text>
        </View>

        <View style={styles.verificationBannerButton}>
          <Icon name={iconName} size={24} color={requestColors.surface} strokeWidth={2.7} />
        </View>
      </View>
    </Pressable>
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
  useBottomSheetAppearHaptic();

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
      <AnimatedScrim />
      <AnimatedBottomSheet onClosePress={onClosePress}>
        <SheetHandle />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Pressable onPress={onClosePress} accessibilityRole="button">
            <Icon name="x" size={20} color={requestColors.secondary} strokeWidth={2.5} />
          </Pressable>
        </View>
        {children}
      </AnimatedBottomSheet>
    </View>
  );
}

export function RequestBottomSheet({
  title,
  onClosePress,
  children,
}: PropsWithChildren<{
  title: string;
  onClosePress?: () => void;
}>): JSX.Element {
  useBottomSheetAppearHaptic();

  return (
    <>
      <AnimatedScrim onPress={onClosePress} />
      <AnimatedBottomSheet onClosePress={onClosePress}>
        <SheetHandle />
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Pressable onPress={onClosePress} accessibilityRole="button">
            <Icon name="x" size={20} color={requestColors.secondary} strokeWidth={2.5} />
          </Pressable>
        </View>
        {children}
      </AnimatedBottomSheet>
    </>
  );
}

function AnimatedScrim({ onPress }: { onPress?: () => void }): JSX.Element {
  const opacity = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 180 });
  }, [opacity]);

  return (
    <Animated.View style={[styles.scrim, animatedStyle]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onPress} />
    </Animated.View>
  );
}

function AnimatedBottomSheet({
  children,
  onClosePress,
}: PropsWithChildren<{ onClosePress?: () => void }>): JSX.Element {
  const insets = useSafeAreaInsets();
  const isDemoMode = isStaticDemoMode();
  const isDark = useResolvedAppTheme() === 'dark';
  const screenHeight = getFinitePositiveNumber(Dimensions.get('window').height, 800);
  const bottomInset = getFinitePositiveNumber(insets.bottom, 0);
  const bottomGap = getFloatingBottomSheetBottomGap(bottomInset);
  const progress = useSharedValue(0);
  const keyboardOffset = useSharedValue(0);
  const sheetMaxHeight = useSharedValue((screenHeight - bottomGap * 2) * 0.9);
  const dragY = useSharedValue(0);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderMove: (_, gesture) => {
          dragY.value = Math.max(0, gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 84 || gesture.vy > 0.85) {
            dragY.value = withTiming(36, { duration: 130 });
            progress.value = withTiming(0, { duration: 130 });
            setTimeout(() => onClosePress?.(), 130);
            return;
          }

          dragY.value = withTiming(0, { duration: 160 });
        },
        onPanResponderTerminate: () => {
          dragY.value = withTiming(0, { duration: 160 });
        },
      }),
    [dragY, onClosePress, progress],
  );

  useEffect(() => {
    sheetMaxHeight.value = (screenHeight - bottomGap * 2) * 0.9;
    progress.value = withTiming(1, { duration: 240 });

    const showKeyboard = (event: {
      duration?: number;
      endCoordinates: { height: number };
    }): void => {
      const duration = getFinitePositiveNumber(event.duration ?? 220, 220);
      const keyboardHeight = getFinitePositiveNumber(event.endCoordinates.height, 0);
      const offset = Math.max(0, keyboardHeight - bottomInset);
      sheetMaxHeight.value = withTiming((screenHeight - offset - bottomGap * 2) * 0.9, {
        duration,
      });
      keyboardOffset.value = withTiming(offset, { duration });
    };
    const hideKeyboard = (event?: { duration?: number }): void => {
      const duration = getFinitePositiveNumber(event?.duration ?? 200, 200);
      sheetMaxHeight.value = withTiming((screenHeight - bottomGap * 2) * 0.9, { duration });
      keyboardOffset.value = withTiming(0, { duration });
    };

    const showSubscription = Keyboard.addListener('keyboardWillShow', showKeyboard);
    const didShowSubscription = Keyboard.addListener('keyboardDidShow', showKeyboard);
    const hideSubscription = Keyboard.addListener('keyboardWillHide', hideKeyboard);
    const didHideSubscription = Keyboard.addListener('keyboardDidHide', hideKeyboard);

    return () => {
      showSubscription.remove();
      didShowSubscription.remove();
      hideSubscription.remove();
      didHideSubscription.remove();
    };
  }, [bottomGap, bottomInset, keyboardOffset, progress, screenHeight, sheetMaxHeight]);

  const animatedStyle = useAnimatedStyle(() => {
    const rawBottom = keyboardOffset.value + bottomGap;
    const rawMaxHeight = sheetMaxHeight.value;
    const rawOpacity = progress.value;
    const rawTranslateY = (1 - progress.value) * 28 + dragY.value;

    const bottom = Number.isFinite(rawBottom) && rawBottom >= 0 ? rawBottom : 0;
    const height =
      Number.isFinite(rawMaxHeight) && rawMaxHeight >= 0
        ? rawMaxHeight
        : (screenHeight - bottomGap * 2) * 0.9;
    const opacity = Number.isFinite(rawOpacity) ? rawOpacity : 1;
    const translateY = Number.isFinite(rawTranslateY) ? rawTranslateY : 0;

    return {
      bottom,
      height,
      opacity,
      transform: [{ translateY }],
    };
  });

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.bottomSheet,
        isDark ? styles.bottomSheetDark : null,
        isDemoMode ? styles.bottomSheetDemo : null,
        isDemoMode && isDark ? styles.bottomSheetDemoDark : null,
        animatedStyle,
      ]}
    >
      <FloatingGlassBottomSheetBackground />
      <View style={styles.bottomSheetContent}>{children}</View>
    </Animated.View>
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
  const colors = useRequestThemeColors();

  return <Text style={[styles.sectionLabel, { color: colors.tertiary }]}>{children}</Text>;
}

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  autoFocus?: boolean;
};

export function SheetSearchField({
  value,
  onChangeText,
  placeholder,
  autoFocus,
}: SearchFieldProps): JSX.Element {
  return (
    <View style={styles.searchField}>
      <Icon name="search" size={18} color={requestColors.secondary} strokeWidth={2.25} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        selectTextOnFocus
        placeholder={placeholder}
        placeholderTextColor={requestColors.tertiary}
        style={styles.searchInput}
        autoFocus={autoFocus}
        autoCapitalize="words"
        autoCorrect={false}
      />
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
  const { t } = useTranslation();
  const methods: PaymentMethod[] = [
    {
      id: 'dlocal',
      title: t('request.transferToDriver'),
      subtitle: t('request.noFee'),
      iconName: 'landmark',
    },
    {
      id: 'cash',
      title: t('request.cashToDriver'),
      subtitle: t('request.noFee'),
      iconName: 'banknote',
    },
    {
      id: 'card',
      title: t('request.cardPayment'),
      subtitle: t('request.serviceFeePercent', { percent: 12 }),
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
            style={({ pressed }) => [
              styles.paymentRow,
              selected ? styles.paymentRowSelected : null,
              getPressedFeedbackStyle(pressed),
            ]}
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
  origin,
  destination,
  date,
  time = '—',
  driverName,
  price = '—',
}: TripSummaryCardProps): JSX.Element {
  const { t } = useTranslation();
  const resolvedOrigin = origin ?? t('request.originFallback');
  const resolvedDestination = destination ?? t('request.destinationFallback');
  const resolvedDate = date ?? t('common.today');
  const resolvedDriverName = driverName ?? t('request.driver');

  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryTextGroup}>
        <Text style={styles.summaryEyebrow}>{t('request.tripDetails')}</Text>
        <Text style={styles.summaryTitle}>
          {resolvedOrigin} → {resolvedDestination}
        </Text>
        <Text style={styles.summarySubtitle}>
          {resolvedDate} · {time} · {resolvedDriverName}
        </Text>
      </View>
      <Text
        style={styles.summaryPrice}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.82}
      >
        {price}
      </Text>
    </View>
  );
}

type InfoRowProps = {
  label: string;
  value: string;
};

export function InfoRow({ label, value }: InfoRowProps): JSX.Element {
  const colors = useRequestThemeColors();

  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: colors.secondary }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: colors.primary }]}>{value}</Text>
    </View>
  );
}

type SelectionChipProps = PropsWithChildren<{
  iconName?: IconName;
  selected?: boolean;
  onPress?: () => void;
  testID?: string;
}>;

export function SelectionChip({
  iconName,
  selected,
  onPress,
  testID,
  children,
}: SelectionChipProps): JSX.Element {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.selectionChip,
        selected ? styles.selectedChip : null,
        getPressedFeedbackStyle(pressed),
      ]}
    >
      {iconName ? (
        <Icon name={iconName} size={15} color={requestColors.primary} strokeWidth={2.5} />
      ) : null}
      <Text
        style={[styles.selectionChipText, selected ? styles.selectedChipText : null]}
        numberOfLines={1}
      >
        {children}
      </Text>
    </Pressable>
  );
}

export function RequestBottomNav(): JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation();
  const { isAuthenticated } = useAuthSession();
  const insets = useSafeAreaInsets();
  const themeMode = useThemeStore((state) => state.mode);
  const systemScheme = useNativeColorScheme();
  const isDark = resolveThemeMode(themeMode, systemScheme) === 'dark';
  const isDemoMode = isStaticDemoMode();
  const navContentColor = isDemoMode && isDark ? '#F8F6F0' : undefined;
  const items: Array<{
    labelKey: 'tabs.home' | 'tabs.explore' | 'tabs.trips' | 'tabs.messages' | 'tabs.profile';
    iconName: IconName;
    href: string;
    activePrefixes: string[];
    requiresAuth?: boolean;
  }> = [
    {
      labelKey: 'tabs.home',
      iconName: 'home',
      href: '/request',
      activePrefixes: ['/request', '/offer'],
    },
    {
      labelKey: 'tabs.explore',
      iconName: 'map',
      href: '/request/results',
      activePrefixes: ['/request/results', '/request/trips'],
    },
    {
      labelKey: 'tabs.trips',
      iconName: 'car',
      href: '/(root)/(tabs)/trips',
      activePrefixes: ['/trips'],
      requiresAuth: true,
    },
    {
      labelKey: 'tabs.messages',
      iconName: 'messageCircle',
      href: '/(root)/(tabs)/messages',
      activePrefixes: ['/messages'],
      requiresAuth: true,
    },
    {
      labelKey: 'tabs.profile',
      iconName: 'user',
      href: '/(root)/(tabs)/profile',
      activePrefixes: ['/profile'],
      requiresAuth: true,
    },
  ];

  return (
    <View
      pointerEvents="box-none"
      style={[styles.bottomNavShell, { paddingBottom: Math.max(insets.bottom, 14) }]}
    >
      <View
        style={[
          styles.bottomNav,
          webAppContentFrameStyle,
          isDark ? styles.bottomNavDark : null,
          isDemoMode && isDark ? styles.bottomNavDemo : null,
        ]}
      >
        {Platform.OS === 'android' ? (
          <View
            pointerEvents="none"
            style={
              isDemoMode && isDark
                ? styles.androidBottomNavFillDemo
                : isDark
                  ? styles.androidBottomNavFillDark
                  : styles.androidBottomNavFill
            }
          />
        ) : (
          <BlurView
            intensity={isDemoMode && isDark ? 58 : 24}
            tint={isDemoMode && isDark ? 'dark' : isDark ? 'dark' : 'default'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View
          pointerEvents="none"
          style={
            Platform.OS === 'android'
              ? isDark
                ? styles.androidBottomNavSheenDark
                : styles.androidBottomNavSheen
              : isDemoMode && isDark
                ? styles.bottomNavSheenDemo
                : isDark
                  ? styles.bottomNavSheenDark
                  : styles.bottomNavSheen
          }
        />
        {items.map((item) => {
          const label = t(item.labelKey);
          const active =
            item.href === '/request'
              ? pathname === '/' ||
                (pathname.startsWith('/request') &&
                  !pathname.startsWith('/request/results') &&
                  !pathname.startsWith('/request/trips')) ||
                pathname.startsWith('/offer')
              : item.activePrefixes.some((prefix) => pathname.startsWith(prefix));

          return (
            <Pressable
              key={item.href}
              accessibilityRole="button"
              accessibilityState={active ? { selected: true } : undefined}
              onPressIn={triggerNavItemHaptic}
              onPress={() => {
                if (item.requiresAuth && !isAuthenticated) {
                  router.push({
                    pathname: '/(auth)/sign-up',
                    params: { next: item.href },
                  });
                  return;
                }

                router.push(item.href);
              }}
              style={({ pressed }) => [styles.navItem, getPressedFeedbackStyle(pressed)]}
            >
              <View style={styles.navItemContent}>
                <View style={styles.navIconSlot}>
                  <Icon
                    name={item.iconName}
                    size={18}
                    color={
                      navContentColor ??
                      (active
                        ? isDark
                          ? '#F8F6F0'
                          : requestColors.primary
                        : isDark
                          ? '#A9A59A'
                          : requestColors.primary)
                    }
                    strokeWidth={2.25}
                  />
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    isDemoMode && isDark
                      ? styles.navLabelDemo
                      : isDark
                        ? styles.navLabelDark
                        : null,
                    active ? (isDark ? styles.navLabelActiveDark : styles.navLabelActive) : null,
                    isDemoMode && isDark ? styles.navLabelActiveDark : null,
                  ]}
                >
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: requestColors.app,
  },
  verificationBannerPressable: {
    alignSelf: 'stretch',
  },
  verificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: requestColors.accentBorder,
    borderRadius: 22,
    backgroundColor: requestColors.accent,
  },
  verificationBannerPressed: {
    opacity: 0.92,
  },
  verificationBannerDisabled: {
    opacity: 0.6,
  },
  verificationBannerWeb: {
    cursor: 'pointer',
  },
  verificationBannerCopy: {
    flex: 1,
    gap: 6,
  },
  verificationBannerTitle: {
    color: requestColors.primary,
    fontFamily: 'PlusJakartaSans-Black',
    fontSize: 21,
    lineHeight: 26,
  },
  verificationBannerDescription: {
    color: requestColors.secondary,
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14,
    lineHeight: 20,
  },
  verificationBannerButton: {
    width: 46,
    height: 46,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: requestColors.action,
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
    left: floatingBottomSheetMetrics.horizontalInset,
    right: floatingBottomSheetMetrics.horizontalInset,
    bottom: 0,
    paddingTop: floatingBottomSheetMetrics.paddingTop,
    paddingHorizontal: floatingBottomSheetMetrics.paddingHorizontal,
    paddingBottom: floatingBottomSheetMetrics.paddingBottom,
    ...floatingBottomSheetSurfaceStyle,
  },
  bottomSheetDemo: {
    borderColor: 'rgba(255, 255, 255, 0.62)',
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.18,
    shadowRadius: 34,
  },
  bottomSheetDark: {
    borderColor: floatingBottomSheetGlassMetrics.darkBorderColor,
  },
  bottomSheetDemoDark: {
    borderColor: floatingBottomSheetGlassMetrics.darkBorderColor,
  },
  bottomSheetContent: {
    flex: 1,
    gap: 16,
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
    borderBottomColor: 'rgba(28, 28, 28, 0.16)',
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
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: requestColors.border,
    borderRadius: 18,
    backgroundColor: requestColors.surface,
  },
  summaryTextGroup: {
    flex: 1,
    minWidth: 0,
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
    flexShrink: 1,
    maxWidth: '100%',
    color: requestColors.primary,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '900',
    textAlign: 'right',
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
    minWidth: 94,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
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
    lineHeight: 18,
    fontWeight: '900',
  },
  selectedChipText: {
    color: requestColors.primary,
  },
  bottomNavShell: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -14,
    zIndex: 30,
    paddingHorizontal: 14,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  bottomNav: {
    height: 72,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.01)',
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
    elevation: 8,
  },
  bottomNavDark: {
    borderColor: 'rgba(58, 56, 48, 0.9)',
    backgroundColor: 'rgba(32, 32, 28, 0.88)',
  },
  bottomNavDemo: {
    borderColor: 'rgba(248, 246, 240, 0.22)',
    backgroundColor: 'rgba(21, 21, 18, 0.42)',
    shadowOpacity: 0.16,
  },
  bottomNavSheen: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  bottomNavSheenDark: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 246, 240, 0.04)',
  },
  bottomNavSheenDemo: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 246, 240, 0.1)',
  },
  androidBottomNavFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(244, 241, 234, 0.94)',
  },
  androidBottomNavFillDark: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(32, 32, 28, 0.94)',
  },
  androidBottomNavFillDemo: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(21, 21, 18, 0.72)',
  },
  androidBottomNavSheen: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  androidBottomNavSheenDark: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 246, 240, 0.06)',
  },
  navItem: {
    height: 52,
    minWidth: 0,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  navItemContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIconSlot: {
    width: 24,
    height: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    color: requestColors.primary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  navLabelDark: {
    color: '#A9A59A',
  },
  navLabelDemo: {
    color: '#F8F6F0',
  },
  navLabelActive: {
    color: requestColors.primary,
    fontWeight: '800',
  },
  navLabelActiveDark: {
    color: '#F8F6F0',
    fontWeight: '800',
  },
});

export { PrimaryButton, SecondaryButton };
