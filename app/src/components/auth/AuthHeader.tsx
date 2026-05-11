import { Pressable, Text, View } from 'react-native';

interface AuthHeaderProps {
  stepText?: string;
  onBackPress?: () => void;
}

export function AuthHeader({ stepText, onBackPress }: AuthHeaderProps): JSX.Element {
  return (
    <View className="flex-row items-center justify-between">
      <Pressable
        onPress={onBackPress}
        className="flex size-10 items-center justify-center rounded-lg border border-warm-200 bg-white"
      >
        <Text
          className="text-[28px] font-bold text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 34 }}
        >
          ‹
        </Text>
      </Pressable>
      {stepText ? (
        <Text
          className="text-[13px] font-extrabold text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-ExtraBold' }}
        >
          {stepText}
        </Text>
      ) : null}
    </View>
  );
}
