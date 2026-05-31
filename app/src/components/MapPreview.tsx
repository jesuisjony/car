import { Text, View } from 'react-native';

import { tDynamic } from '../i18n';

export function MapPreview(): JSX.Element {
  return (
    <View className="flex-1 items-center justify-center bg-primary-700">
      <Text className="px-5 text-center text-sm text-white">
        {tDynamic('map.previewNativeProvider')}
      </Text>
    </View>
  );
}
