import { cssInterop, useColorScheme } from 'nativewind';
import { forwardRef } from 'react';
import type { ComponentRef } from 'react';
import type { ColorValue } from 'react-native';
import type { LucideProps, LucideIcon } from 'lucide-react-native';

import { iconRegistry, type IconName } from './icons';

const configuredIcons = new WeakSet<object>();
const DARK_ICON_COLOR = '#D6D2C8';
const LIGHT_ICON_FALLBACK_CLASS = 'text-gray-700 dark:text-dark-secondary';
const DARK_CLASS_PATTERN = /(?:^|\s)dark:/;
const LIGHT_BRAND_COLORS = new Set([
  '#000000',
  '#000',
  '#0B0B0B',
  '#111111',
  '#1C1C1C',
  '#3A3A3A',
  '#555555',
]);
const DARK_CLASS_COLOR_MAP: Array<[string, string]> = [
  ['dark:text-dark-inverse', '#111111'],
  ['dark:text-dark-primary', '#F8F6F0'],
  ['dark:text-dark-secondary', '#D6D2C8'],
  ['dark:text-dark-tertiary', '#A9A59A'],
  ['dark:text-white', '#F8F6F0'],
  ['dark:text-accent-200', '#ECF39E'],
];

function ensureNativeWindInterop(icon: LucideIcon): void {
  if (configuredIcons.has(icon)) {
    return;
  }

  cssInterop(icon, {
    className: {
      target: 'style',
      nativeStyleToProp: {
        color: true,
        height: 'size',
        width: 'size',
        opacity: true,
      },
    },
  });

  configuredIcons.add(icon);
}

type BaseIconProps = Omit<LucideProps, 'color' | 'size' | 'strokeWidth'> & {
  className?: string;
  color?: string | ColorValue;
  preserveColor?: boolean;
  size?: number;
  strokeWidth?: number;
};

type IconByNameProps = BaseIconProps & {
  name: IconName;
  icon?: never;
};

type IconByComponentProps = BaseIconProps & {
  icon: LucideIcon;
  name?: never;
};

export type IconProps = IconByNameProps | IconByComponentProps;
type IconRef = ComponentRef<LucideIcon>;

function getDarkClassColor(className: string | undefined): string | undefined {
  if (!className) {
    return undefined;
  }

  return DARK_CLASS_COLOR_MAP.find(([token]) => className.includes(token))?.[1];
}

/**
 * Typed Lucide wrapper with NativeWind support for React Native + React Native Web.
 *
 * Usage with string names:
 * <Icon name="car" className="text-primary-700" />
 *
 * Usage with direct icon imports:
 * <Icon icon={Car} className="text-gray-700" size={20} strokeWidth={1.75} />
 */
export const Icon = forwardRef<IconRef, IconProps>(function Icon(
  { className, color, preserveColor = false, size = 24, strokeWidth = 2, ...restProps },
  ref,
) {
  // Lucide icons do not expose a stable native element ref across platforms.
  void ref;

  const IconComponent = (restProps.icon ??
    iconRegistry[(restProps as IconByNameProps).name]) as LucideIcon;

  ensureNativeWindInterop(IconComponent);
  const { colorScheme } = useColorScheme();
  const resolvedClassName =
    className && DARK_CLASS_PATTERN.test(className)
      ? className
      : [className, LIGHT_ICON_FALLBACK_CLASS].filter(Boolean).join(' ');
  const darkClassColor = getDarkClassColor(resolvedClassName);
  const resolvedColor =
    colorScheme === 'dark' && !preserveColor
      ? (darkClassColor ??
        (typeof color === 'string' && LIGHT_BRAND_COLORS.has(color.toUpperCase())
          ? DARK_ICON_COLOR
          : (color ?? DARK_ICON_COLOR)))
      : color;

  return (
    <IconComponent
      className={resolvedClassName}
      color={resolvedColor}
      size={size}
      strokeWidth={strokeWidth}
      {...restProps}
    />
  );
});
