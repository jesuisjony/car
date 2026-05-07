import { Tabs } from 'expo-router';

export default function TabsLayout(): JSX.Element {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1d4ed8',
        tabBarInactiveTintColor: '#64748b'
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarButtonTestID: 'tab-home-button' }} />
      <Tabs.Screen name="rides" options={{ title: 'Rides', tabBarButtonTestID: 'tab-rides-button' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarButtonTestID: 'tab-profile-button' }} />
    </Tabs>
  );
}
