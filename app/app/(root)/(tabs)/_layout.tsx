import { Tabs } from 'expo-router';
import { Pressable } from 'react-native';

function tabBarButtonTestID(testID: string) {
  return {
    tabBarButton: (props: React.ComponentProps<typeof Pressable>) => (
      <Pressable {...props} testID={testID} />
    ),
  };
}

export default function TabsLayout(): JSX.Element {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#14213D',
        tabBarInactiveTintColor: '#847D6E',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Inicio', ...tabBarButtonTestID('tab-home-button') }}
      />
      <Tabs.Screen
        name="trips"
        options={{ title: 'Viajes', ...tabBarButtonTestID('tab-trips-button') }}
      />
      <Tabs.Screen
        name="messages"
        options={{ title: 'Mensajes', ...tabBarButtonTestID('tab-messages-button') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Perfil', ...tabBarButtonTestID('tab-profile-button') }}
      />
    </Tabs>
  );
}
