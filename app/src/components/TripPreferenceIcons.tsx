import type { TripPreferences } from '@car/shared';
import { Icon, type IconName } from '@car/ui';
import { StyleSheet, Text, View } from 'react-native';

import { tDynamic } from '../i18n';

export type TripPreferenceKey = keyof TripPreferences;

export type TripPreferenceMeta = {
  key: TripPreferenceKey;
  iconName: Extract<IconName, 'baby' | 'cigarette' | 'pawPrint'>;
  labelKey: string;
  descriptionKey: string;
  allowedKey: string;
  notAllowedKey: string;
};

export const tripPreferenceItems: TripPreferenceMeta[] = [
  {
    key: 'smoking',
    iconName: 'cigarette',
    labelKey: 'tripPreferences.smoking',
    descriptionKey: 'tripPreferences.smokingDescription',
    allowedKey: 'tripPreferences.smokingAllowed',
    notAllowedKey: 'tripPreferences.smokingNotAllowed',
  },
  {
    key: 'children',
    iconName: 'baby',
    labelKey: 'tripPreferences.children',
    descriptionKey: 'tripPreferences.childrenDescription',
    allowedKey: 'tripPreferences.childrenAllowed',
    notAllowedKey: 'tripPreferences.childrenNotAllowed',
  },
  {
    key: 'pets',
    iconName: 'pawPrint',
    labelKey: 'tripPreferences.pets',
    descriptionKey: 'tripPreferences.petsDescription',
    allowedKey: 'tripPreferences.petsAllowed',
    notAllowedKey: 'tripPreferences.petsNotAllowed',
  },
];

export function TripPreferenceIcon({
  iconName,
  allowed,
  color,
  disabledColor,
  backgroundColor,
  borderColor,
  size = 30,
}: {
  iconName: TripPreferenceMeta['iconName'];
  allowed: boolean;
  color: string;
  disabledColor: string;
  backgroundColor: string;
  borderColor: string;
  size?: number;
}): JSX.Element {
  const resolvedColor = allowed ? color : disabledColor;

  return (
    <View
      style={[
        styles.iconSlot,
        {
          width: size,
          height: size,
          borderRadius: Math.max(10, size / 2.8),
          backgroundColor,
          borderColor,
        },
      ]}
    >
      <Icon
        name={iconName}
        size={Math.round(size * 0.56)}
        color={resolvedColor}
        preserveColor
        strokeWidth={2.3}
      />
      {!allowed ? (
        <View
          pointerEvents="none"
          style={[
            styles.disabledSlash,
            {
              width: size * 0.86,
              backgroundColor: resolvedColor,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

export function TripPreferenceIcons({
  preferences,
  color,
  disabledColor,
  backgroundColor,
  borderColor,
  showLabels = false,
}: {
  preferences: TripPreferences;
  color: string;
  disabledColor: string;
  backgroundColor: string;
  borderColor: string;
  showLabels?: boolean;
}): JSX.Element {
  return (
    <View style={styles.list}>
      {tripPreferenceItems.map((item) => {
        const allowed = preferences[item.key];

        return (
          <View key={item.key} style={styles.item}>
            <TripPreferenceIcon
              iconName={item.iconName}
              allowed={allowed}
              color={color}
              disabledColor={disabledColor}
              backgroundColor={backgroundColor}
              borderColor={borderColor}
            />
            {showLabels ? (
              <Text style={[styles.label, { color: allowed ? color : disabledColor }]}>
                {tDynamic(allowed ? item.allowedKey : item.notAllowedKey)}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  item: {
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconSlot: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  disabledSlash: {
    position: 'absolute',
    height: 2,
    borderRadius: 999,
    transform: [{ rotate: '-42deg' }],
  },
  label: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12,
    lineHeight: 16,
  },
});
