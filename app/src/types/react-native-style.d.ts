import 'react-native';

declare module 'react-native' {
  interface ViewProps {
    className?: string;
    cssInterop?: boolean;
  }

  interface TextProps {
    className?: string;
    cssInterop?: boolean;
  }

  interface TextInputProps {
    className?: string;
    cssInterop?: boolean;
    placeholderClassName?: string;
  }

  interface PressableProps {
    className?: string;
    cssInterop?: boolean;
  }

  interface ScrollViewProps {
    className?: string;
    contentContainerClassName?: string;
    cssInterop?: boolean;
  }

  interface TextStyle {
    fontVariationSettings?: string;
  }
}
