import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabParamList } from '../types';
import { colors } from '../theme';
import BadgeToast from '../components/BadgeToast';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import AidesScreen from '../screens/AidesScreen';
import ChecklistScreen from '../screens/ChecklistScreen';
import ChatScreen from '../screens/ChatScreen';

const Tab = createBottomTabNavigator<TabParamList>();

const TABS = [
  // Icônes pleines quand l'onglet est actif, au trait sinon (comme iOS).
  { name: 'Home' as const,        label: 'Accueil',      icon: 'home' },
  { name: 'Aides' as const,       label: 'Mes aides',    icon: 'cash' },
  { name: 'MonParcours' as const, label: 'Mon parcours', icon: 'compass' },
  { name: 'Chat' as const,        label: 'Le Parrain',   icon: 'chatbubbles' },
];

export default function TabNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        screenOptions={({ route }) => {
          const tab = TABS.find((t) => t.name === route.name);
          return {
            headerStyle: {
              backgroundColor: colors.card,
              borderBottomColor: colors.border,
              borderBottomWidth: 1,
              elevation: 0,
              shadowOpacity: 0,
            },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: 'bold' },
            tabBarStyle: {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              height: 60 + (Platform.OS !== 'web' ? insets.bottom : 10),
              paddingTop: 6,
              paddingBottom: Platform.OS !== 'web' ? insets.bottom : 10,
            },
            tabBarActiveTintColor: colors.primaryLight,
            tabBarInactiveTintColor: colors.textMuted,
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '600',
              marginTop: 2,
            },
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={(focused ? tab?.icon : `${tab?.icon}-outline`) as any}
                size={23}
                color={color}
              />
            ),
          };
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={({ navigation }) => ({
            title: 'Accueil',
            // Accès au profil depuis le header
            headerRight: () => (
              <TouchableOpacity
                onPress={() => (navigation as any).navigate('Profile')}
                // Zone tactile portée à 44pt : en dessous, la cible est trop
                // petite pour être atteinte de façon fiable au pouce.
                style={{ marginRight: 12, padding: 12 }}
                activeOpacity={0.7}
                role="button"
                aria-label="Mon profil"
              >
                <Ionicons name="person-circle-outline" size={26} color={colors.textSecondary} />
              </TouchableOpacity>
            ),
          })}
        />
        <Tab.Screen
          name="Aides"
          component={AidesScreen}
          options={{ title: 'Mes aides' }}
        />
        <Tab.Screen
          name="MonParcours"
          component={ChecklistScreen}
          options={{ title: 'Mon parcours' }}
        />
        <Tab.Screen
          name="Chat"
          component={ChatScreen}
          options={{ title: 'Le Parrain' }}
        />
      </Tab.Navigator>

      {/* Badge achievement toast — flotte au-dessus des onglets */}
      <BadgeToast />
    </View>
  );
}
