import { Text, View } from 'react-native';

export function MapPreview(): JSX.Element {
  return (
    <View className="flex-1 items-center justify-center bg-slate-900">
      <Text className="px-5 text-center text-sm text-white">
        Native map placeholder: wire MapLibre native provider or selected map SDK behind this
        component.
      </Text>
    </View>
  );
}
