import { Tabs } from 'expo-router';

import { TabBar } from '../../../src/components/TabBar';

function tabBarButtonTestID(testID: string) {
  return {
    tabBarButtonTestID: testID,
  };
}

export default function TabsLayout(): JSX.Element {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Inicio', ...tabBarButtonTestID('tab-home-button') }}
      />
      <Tabs.Screen
        name="rides"
        options={{ title: 'Explorar', ...tabBarButtonTestID('tab-rides-button') }}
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
