import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PrimaryButton } from './PrimaryButton';
import { RouteIndicator } from './RouteIndicator';
import { Icon } from './ui/Icon';

const CORNER_PILL_COLLAPSED_WIDTH = 42;
const CORNER_PILL_MEASURE_FALLBACK_WIDTH = 190;

type SearchCardProps = {
  origin: string;
  destination: string;
  originLabel?: string;
  destinationLabel?: string;
  dateLabel?: string;
  seatsLabel?: string;
  actionLabel?: string;
  actionDisabled?: boolean;
  cornerPillLabel?: string;
  cornerPillAccessibilityLabel?: string;
  cornerPillIconColor?: string;
  dateIconColor?: string;
  statusLabel?: string;
  onSearchPress?: () => void;
  onCornerPillPress?: () => void;
  onDatePress?: () => void;
  onSeatsPress?: () => void;
  onOriginPress?: () => void;
  onDestinationPress?: () => void;
  testIDPrefix?: string;
};

export function SearchCard({
  origin,
  destination,
  originLabel = 'CIUDAD DE ORIGEN',
  destinationLabel = 'CIUDAD DE DESTINO',
  dateLabel = 'Hoy',
  seatsLabel = '1 asiento',
  actionLabel = 'Buscar viajes',
  actionDisabled = false,
  cornerPillLabel,
  cornerPillAccessibilityLabel,
  cornerPillIconColor,
  dateIconColor,
  onSearchPress,
  onCornerPillPress,
  onDatePress,
  onSeatsPress,
  onOriginPress,
  onDestinationPress,
  testIDPrefix,
}: SearchCardProps): JSX.Element {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [cornerPillExpandedWidth, setCornerPillExpandedWidth] = useState(
    CORNER_PILL_MEASURE_FALLBACK_WIDTH,
  );
  const pillReveal = useRef(new Animated.Value(0)).current;
  const busShake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    let activeAnimation: Animated.CompositeAnimation | null = null;

    const runPillReveal = (motionDisabled: boolean) => {
      activeAnimation?.stop();

      setReduceMotion(motionDisabled);
      pillReveal.setValue(motionDisabled || !cornerPillLabel ? 1 : 0);
      busShake.setValue(0);

      if (motionDisabled || !cornerPillLabel) {
        return;
      }

      activeAnimation = Animated.sequence([
        Animated.delay(1200),
        Animated.sequence([
          Animated.timing(busShake, {
            toValue: 1,
            duration: 80,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(busShake, {
            toValue: -1,
            duration: 100,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(busShake, {
            toValue: 0.45,
            duration: 90,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.spring(busShake, {
            toValue: 0,
            friction: 6,
            tension: 80,
            useNativeDriver: false,
          }),
        ]),
        Animated.delay(500),
        Animated.parallel([
          Animated.timing(pillReveal, {
            toValue: 1,
            duration: 420,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
          }),
        ]),
      ]);

      activeAnimation.start();
    };

    const replayPillReveal = () => {
      AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
        if (!mounted) {
          return;
        }

        runPillReveal(enabled);
      });
    };

    replayPillReveal();

    const appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState !== 'active') {
        return;
      }

      replayPillReveal();
    });

    return () => {
      mounted = false;
      activeAnimation?.stop();
      appStateSubscription.remove();
    };
  }, [busShake, cornerPillLabel, pillReveal]);

  const cornerPillAnimatedStyle = reduceMotion
    ? undefined
    : {
        width: pillReveal.interpolate({
          inputRange: [0, 1],
          outputRange: [CORNER_PILL_COLLAPSED_WIDTH, cornerPillExpandedWidth],
        }),
      };
  const cornerPillLabelAnimatedStyle = reduceMotion
    ? undefined
    : {
        opacity: pillReveal.interpolate({
          inputRange: [0.35, 1],
          outputRange: [0, 1],
          extrapolate: 'clamp' as const,
        }),
        transform: [
          {
            translateX: pillReveal.interpolate({
              inputRange: [0, 1],
              outputRange: [-8, 0],
            }),
          },
        ],
      };
  const busIconAnimatedStyle = reduceMotion
    ? undefined
    : {
        transform: [
          {
            translateX: busShake.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: [-1.5, 0, 1.5],
            }),
          },
          {
            rotate: busShake.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: ['-3deg', '0deg', '3deg'],
            }),
          },
        ],
      };
  const renderCornerPillContent = () => (
    <>
      <Animated.View style={busIconAnimatedStyle}>
        <Icon
          name="bus"
          size={14}
          color={cornerPillIconColor}
          className="text-gray-800 dark:text-dark-primary"
          preserveColor={Boolean(cornerPillIconColor)}
          strokeWidth={2.5}
        />
      </Animated.View>
      <Animated.View style={cornerPillLabelAnimatedStyle}>
        <Text className="text-[12px] font-extrabold text-gray-800 dark:text-dark-primary">
          {cornerPillLabel}
        </Text>
      </Animated.View>
    </>
  );

  return (
    <View
      testID={testIDPrefix ? `${testIDPrefix}-card` : undefined}
      className="gap-stack-sm rounded-[20px] border border-gray-200 bg-surface p-card shadow-card dark:border-dark-border dark:bg-dark-surface"
    >
      {cornerPillLabel ? (
        <View className="flex-row justify-end">
          <View
            pointerEvents="none"
            style={styles.cornerPillMeasure}
            onLayout={(event) => {
              const measuredWidth = Math.ceil(event.nativeEvent.layout.width);

              if (
                measuredWidth > CORNER_PILL_COLLAPSED_WIDTH &&
                measuredWidth !== cornerPillExpandedWidth
              ) {
                setCornerPillExpandedWidth(measuredWidth);
              }
            }}
          >
            <View className="h-8 flex-row items-center gap-1.5 rounded-full border border-gray-200 bg-accent-50 px-3 dark:border-dark-border dark:bg-dark-muted">
              {renderCornerPillContent()}
            </View>
          </View>
          <Animated.View style={[styles.cornerPillClip, cornerPillAnimatedStyle]}>
            {onCornerPillPress ? (
              <Pressable
                testID={testIDPrefix ? `${testIDPrefix}-corner-pill` : undefined}
                accessibilityRole="button"
                accessibilityLabel={cornerPillAccessibilityLabel ?? cornerPillLabel}
                onPress={onCornerPillPress}
                className="h-8 flex-row items-center gap-1.5 rounded-full border border-gray-200 bg-accent-50 px-3 dark:border-dark-border dark:bg-dark-muted"
              >
                {renderCornerPillContent()}
              </Pressable>
            ) : (
              <View
                accessibilityLabel={cornerPillAccessibilityLabel ?? cornerPillLabel}
                className="h-8 flex-row items-center gap-1.5 rounded-full border border-gray-200 bg-accent-50 px-3 dark:border-dark-border dark:bg-dark-muted"
              >
                {renderCornerPillContent()}
              </View>
            )}
          </Animated.View>
        </View>
      ) : null}

      {/* Route */}
      <View className="flex-row gap-3">
        <RouteIndicator />
        <View className="flex-1 gap-4">
          <Pressable
            testID={testIDPrefix ? `${testIDPrefix}-origin` : undefined}
            onPress={onOriginPress}
          >
            <View className="gap-0.5">
              <Text className="text-[11px] font-bold uppercase text-gray-500 dark:text-dark-tertiary">
                {originLabel}
              </Text>
              <Text className="text-[19px] font-bold text-gray-800 dark:text-dark-primary">
                {origin}
              </Text>
            </View>
          </Pressable>

          <View className="h-px bg-gray-200 dark:bg-dark-border" />

          <Pressable
            testID={testIDPrefix ? `${testIDPrefix}-destination` : undefined}
            onPress={onDestinationPress}
          >
            <View className="gap-0.5 pt-1.5">
              <Text className="text-[11px] font-bold uppercase text-gray-500 dark:text-dark-tertiary">
                {destinationLabel}
              </Text>
              <Text
                className={`text-[19px] font-bold ${
                  destination
                    ? 'text-gray-800 dark:text-dark-primary'
                    : 'text-gray-400 dark:text-dark-tertiary'
                }`}
              >
                {destination || '¿A dónde vas?'}
              </Text>
            </View>
          </Pressable>
        </View>
      </View>

      {/* Chips */}
      <View className="flex-row gap-2.5">
        <Pressable
          testID={testIDPrefix ? `${testIDPrefix}-date` : undefined}
          onPress={onDatePress}
          className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-accent-50 dark:border-dark-border dark:bg-dark-muted"
        >
          <Icon
            name="calendar"
            size={16}
            color={dateIconColor}
            className="text-gray-800 dark:text-dark-primary"
            preserveColor={Boolean(dateIconColor)}
            strokeWidth={2.5}
          />
          <Text className="text-[13px] font-bold text-gray-800 dark:text-dark-primary">
            {dateLabel}
          </Text>
        </Pressable>
        <Pressable
          testID={testIDPrefix ? `${testIDPrefix}-seats` : undefined}
          onPress={onSeatsPress}
          className="h-10 flex-1 flex-row items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-dark-border dark:bg-dark-muted"
        >
          <Text className="text-[13px] font-bold text-gray-800 dark:text-dark-primary">
            {seatsLabel}
          </Text>
        </Pressable>
      </View>

      {/* CTA */}
      <View className="mt-2">
        <PrimaryButton
          testID={testIDPrefix ? `${testIDPrefix}-submit` : undefined}
          size="lg"
          onPress={onSearchPress}
          disabled={actionDisabled}
        >
          {actionLabel}
        </PrimaryButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cornerPillClip: {
    overflow: 'hidden',
    borderRadius: 999,
  },
  cornerPillMeasure: {
    opacity: 0,
    position: 'absolute',
  },
});
