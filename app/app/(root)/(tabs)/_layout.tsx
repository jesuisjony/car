import { Tabs } from 'expo-router';
import { useEffect } from 'react';

import { TabBar } from '../../../src/components/TabBar';
import { tDynamic, useLanguageStore } from '../../../src/i18n';
import { useAuthSession } from '../../../src/lib/auth';
import { prefetchNearbyTrips } from '../../../src/lib/trips';
import { prefetchCurrentUser } from '../../../src/lib/user';

function tabBarButtonTestID(testID: string) {
  return {
    tabBarButtonTestID: testID,
  };
}

export default function TabsLayout(): JSX.Element {
  const { isAuthenticated } = useAuthSession();
  useLanguageStore((s) => s.code);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    void prefetchCurrentUser();
    void prefetchNearbyTrips();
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
        options={{ title: tDynamic('tabs.home'), ...tabBarButtonTestID('tab-home-button') }}
      />
      <Tabs.Screen
        name="explore"
        options={{ title: tDynamic('tabs.explore'), ...tabBarButtonTestID('tab-explore-button') }}
      />
      <Tabs.Screen
        name="trips"
        options={{ title: tDynamic('tabs.trips'), ...tabBarButtonTestID('tab-trips-button') }}
      />
      <Tabs.Screen
        name="messages"
        options={{ title: tDynamic('tabs.messages'), ...tabBarButtonTestID('tab-messages-button') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: tDynamic('tabs.profile'), ...tabBarButtonTestID('tab-profile-button') }}
      />
    </Tabs>
  );
}
