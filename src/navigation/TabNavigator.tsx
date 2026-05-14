import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import SearchScreen from '../screens/SearchScreen';
import BacklogScreen from '../screens/BacklogScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors, typography } from '../theme';

const Tab = createBottomTabNavigator();

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<string, { focused: IconName; default: IconName }> = {
  Feed:    { focused: 'game-controller',         default: 'game-controller-outline' },
  Search:  { focused: 'search',                  default: 'search-outline' },
  Backlog: { focused: 'library',                 default: 'library-outline' },
  Profile: { focused: 'person-circle',           default: 'person-circle-outline' },
};

interface Props {
  onShowPaywall: () => void;
}

export default function TabNavigator({ onShowPaywall }: Props) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          return <Ionicons name={focused ? icons.focused : icons.default} size={size} color={color} />;
        },
        tabBarActiveTintColor:   colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor:  colors.tabBarBorder,
          borderTopWidth:  1,
          paddingBottom:   4,
          height:          64,
        },
        tabBarLabelStyle: {
          fontSize:     9,
          fontWeight:   '600',
          marginBottom: 2,
        },
      })}
    >
      <Tab.Screen name="Feed">
        {() => <HomeScreen onShowPaywall={onShowPaywall} />}
      </Tab.Screen>
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Backlog" component={BacklogScreen} />
      <Tab.Screen name="Profile">
        {() => <ProfileScreen onShowPaywall={onShowPaywall} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}
