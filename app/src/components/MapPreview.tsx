import { Text, View } from 'react-native';

export function MapPreview(): JSX.Element {
  return (
    <View className="flex-1 items-center justify-center bg-primary-700">
      <Text className="px-5 text-center text-sm text-white">
        Vista previa del mapa disponible cuando el proveedor nativo esté activo.
      </Text>
    </View>
  );
}
