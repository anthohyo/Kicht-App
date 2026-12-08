import React, { useState } from 'react';
import { View, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabParamList } from '../types';
import { colors, fonts } from '../theme';
import BadgeToast from '../components/BadgeToast';
import IntroMarches from '../components/IntroMarches';
import { introFinie, terminerIntro } from '../utils/intro';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import AidesScreen from '../screens/AidesScreen';
import ChecklistScreen from '../screens/ChecklistScreen';
import ChatScreen from '../screens/ChatScreen';
import ApprendreScreen from '../screens/ApprendreScreen';

const Tab = createBottomTabNavigator<TabParamList>();

const TABS = [
  // Icônes pleines quand l'onglet est actif, au trait sinon (comme iOS).
  { name: 'Home' as const,        label: 'Accueil',      icon: 'home' },
  { name: 'Aides' as const,       label: 'Aides',        icon: 'cash' },
  { name: 'MonParcours' as const, label: 'Escalier',     icon: 'stats-chart' },
  { name: 'Apprendre' as const,   label: 'Apprendre',    icon: 'school' },
  { name: 'Chat' as const,        label: 'Parrain',      icon: 'chatbubbles' },
];

export default function TabNavigator() {
  const insets = useSafeAreaInsets();
  const [intro, setIntro] = useState(!introFinie());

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
            headerTitleStyle: { fontFamily: fonts.displayBold, fontSize: 19 },
            // Barre d'onglets façon maquette V4.1 : sombre, l'onglet actif
            // posé sur une pastille violette.
            tabBarStyle: {
              backgroundColor: '#12111C',
              borderTopColor: 'rgba(255,255,255,0.06)',
              borderTopWidth: 1,
              height: 66 + (Platform.OS !== 'web' ? insets.bottom : 10),
              paddingTop: 8,
              paddingHorizontal: 8,
              paddingBottom: Platform.OS !== 'web' ? insets.bottom : 10,
            },
            tabBarItemStyle: { borderRadius: 20, marginHorizontal: 2, overflow: 'hidden' },
            tabBarActiveBackgroundColor: 'rgba(124,58,237,0.24)',
            // Libellé court sous l'icône (5 onglets : les titres longs étaient coupés).
            tabBarLabel: tab?.label,
            tabBarActiveTintColor: colors.text,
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
          // L'Accueil dessine son propre en-tête (logo, prénom, profil).
          options={{ title: 'Accueil', headerShown: false }}
        />
        <Tab.Screen
          name="Aides"
          component={AidesScreen}
          options={{ title: 'Mes aides' }}
        />
        <Tab.Screen
          name="MonParcours"
          component={ChecklistScreen}
          options={{ title: 'Ton escalier' }}
        />
        <Tab.Screen
          name="Apprendre"
          component={ApprendreScreen}
          options={{ title: 'Apprendre' }}
        />
        <Tab.Screen
          name="Chat"
          component={ChatScreen}
          options={{ title: 'Le Parrain' }}
        />
      </Tab.Navigator>

      {/* Badge achievement toast — flotte au-dessus des onglets */}
      <BadgeToast />

      {/* L'intro des marches, une fois par lancement, par-dessus les onglets */}
      {intro && <IntroMarches onFin={() => { terminerIntro(); setIntro(false); }} />}
    </View>
  );
}
