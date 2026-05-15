import { Pressable, Text, View } from 'react-native';

interface OnboardingHeaderProps {
  stepText?: string;
  onBackPress?: () => void;
}

export function OnboardingHeader({ stepText, onBackPress }: OnboardingHeaderProps): JSX.Element {
  return (
    <View className="flex-row items-center justify-between">
      <Pressable
        onPress={onBackPress}
        className="flex size-10 items-center justify-center rounded-xl border border-gray-300 bg-white"
      >
        <Text
          className="text-[22px] text-primary-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold', lineHeight: 28 }}
        >
          ‹
        </Text>
      </Pressable>
      {stepText ? (
        <Text
          className="text-[13px] font-bold text-warm-600"
          style={{ fontFamily: 'PlusJakartaSans-Bold' }}
        >
          {stepText}
        </Text>
      ) : null}
    </View>
  );
}
