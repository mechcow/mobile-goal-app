import { MaterialIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/Colors';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

export default function TabLayout() {
  // SDK 54 enables edge-to-edge by default, so the tab bar would otherwise
  // render under the Android nav buttons / iOS home indicator. Pad the bar
  // by the bottom safe-area inset to keep tabs tappable on every device.
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: Colors.surfaceContainerLowest,
          borderTopWidth: 0,
          shadowColor: 'rgba(0, 50, 75, 0.06)',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 1,
          shadowRadius: 16,
          elevation: 8,
          height: 64 + insets.bottom,
          paddingBottom: 10 + insets.bottom,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Goals',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <MaterialIcons name={'flag' as MaterialIconName} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <MaterialIcons name={'insights' as MaterialIconName} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="tracking"
        options={{
          title: 'Tracking',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <MaterialIcons name={'bar-chart' as MaterialIconName} size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <MaterialIcons name={'person' as MaterialIconName} size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
