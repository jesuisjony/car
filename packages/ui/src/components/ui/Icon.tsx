import { cssInterop, useColorScheme } from 'nativewind';
import { forwardRef } from 'react';
import type { ComponentRef } from 'react';
import type { ColorValue } from 'react-native';
import type { LucideProps, LucideIcon } from 'lucide-react-native';

import { designTokens } from '../../theme/tokens';
import { iconRegistry, type IconName } from './icons';

const configuredIcons = new WeakSet<object>();
const LIGHT_ICON_FALLBACK_CLASS = 'text-gray-700 dark:text-dark-secondary';
const DARK_CLASS_PATTERN = /(?:^|\s)dark:/;

const LIGHT_BRAND_COLORS = new Set(
  [
    designTokens.light.action,
    designTokens.light.primary,
    designTokens.light.secondary,
    '#000000',
    '#000',
    '#0B0B0B',
    '#3A3A3A',
  ].map((value) => value.toUpperCase()),
);

const DARK_CLASS_ICON_COLORS: Record<string, string> = {
  'dark:text-dark-inverse': designTokens.dark.inverse,
  'dark:text-dark-primary': designTokens.dark.primary,
  'dark:text-dark-secondary': designTokens.dark.secondary,
  'dark:text-dark-tertiary': designTokens.dark.tertiary,
  'dark:text-white': designTokens.dark.primary,
  'dark:text-accent-200': designTokens.dark.accent,
};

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

  const token = Object.keys(DARK_CLASS_ICON_COLORS).find((entry) => className.includes(entry));
  return token ? DARK_CLASS_ICON_COLORS[token] : undefined;
}

/**
 * Typed Lucide wrapper with NativeWind support for React Native + React Native Web.
 */
export const Icon = forwardRef<IconRef, IconProps>(function Icon(
  { className, color, preserveColor = false, size = 24, strokeWidth = 2, ...restProps },
  ref,
) {
  void ref;

  const IconComponent = (restProps.icon ??
    iconRegistry[(restProps as IconByNameProps).name]) as LucideIcon;

  ensureNativeWindInterop(IconComponent);
  const { colorScheme } = useColorScheme();
  const shouldUseFallbackClass = color == null;
  const resolvedClassName =
    (className && DARK_CLASS_PATTERN.test(className)) || !shouldUseFallbackClass
      ? className
      : [className, LIGHT_ICON_FALLBACK_CLASS].filter(Boolean).join(' ');
  const darkClassColor = getDarkClassColor(resolvedClassName);
  const resolvedColor =
    colorScheme === 'dark' && !preserveColor
      ? (darkClassColor ??
        (typeof color === 'string' && LIGHT_BRAND_COLORS.has(color.toUpperCase())
          ? designTokens.dark.iconOnDark
          : (color ?? designTokens.dark.iconOnDark)))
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
