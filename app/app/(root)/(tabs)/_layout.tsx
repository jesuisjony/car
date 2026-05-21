import { Tabs } from 'expo-router';
import { useEffect } from 'react';

import { TabBar } from '../../../src/components/TabBar';
import { useAuthSession } from '../../../src/lib/auth';
import { prefetchNearbyRides } from '../../../src/lib/rides';
import { prefetchCurrentUser } from '../../../src/lib/user';

function tabBarButtonTestID(testID: string) {
  return {
    tabBarButtonTestID: testID,
  };
}

export default function TabsLayout(): JSX.Element {
  const { isAuthenticated } = useAuthSession();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    void prefetchCurrentUser();
    void prefetchNearbyRides();
  }, [isAuthenticated]);

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        animation: 'none',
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
