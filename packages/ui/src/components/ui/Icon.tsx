import { cssInterop } from 'nativewind';
import { forwardRef } from 'react';
import type { ComponentRef } from 'react';
import type { ColorValue } from 'react-native';
import type { LucideProps, LucideIcon } from 'lucide-react-native';

import { iconRegistry, type IconName } from './icons';

const configuredIcons = new WeakSet<object>();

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
        opacity: true
      }
    }
  });

  configuredIcons.add(icon);
}

type BaseIconProps = Omit<LucideProps, 'color' | 'size' | 'strokeWidth'> & {
  className?: string;
  color?: string | ColorValue;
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
  { className, color, size = 24, strokeWidth = 2, ...restProps },
  ref
) {
  const IconComponent = 'icon' in restProps ? restProps.icon : iconRegistry[restProps.name];

  ensureNativeWindInterop(IconComponent);

  return (
    <IconComponent
      ref={ref}
      className={className}
      color={color}
      size={size}
      strokeWidth={strokeWidth}
      {...restProps}
    />
  );
});
