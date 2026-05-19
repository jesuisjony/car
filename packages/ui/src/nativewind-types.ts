import 'nativewind/types';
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
}

declare module 'lucide-react-native' {
  interface LucideProps {
    className?: string;
  }
}

export {};
