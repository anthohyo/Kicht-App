import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { loadProfile } from '../utils/storage';
import { colors, fonts } from '../theme';

import OnboardingScreen from '../screens/OnboardingScreen';
import WelcomeScreen from '../screens/WelcomeScreen';
import TabNavigator from './TabNavigator';
import ProfileScreen from '../screens/ProfileScreen';
import ConfidentialiteScreen from '../screens/ConfidentialiteScreen';
import MentionsLegalesScreen from '../screens/MentionsLegalesScreen';
import BudgetScreen from '../screens/BudgetScreen';
import ExplorerScreen from '../screens/ExplorerScreen';
import QuizScreen from '../screens/QuizScreen';
import LeconScreen from '../screens/LeconScreen';
import ChecklistScreen from '../screens/ChecklistScreen';
import AidesScreen from '../screens/AidesScreen';
import GuidesScreen from '../screens/GuidesScreen';
import GuideDetailScreen from '../screens/GuideDetailScreen';
import ParcoursScreen from '../screens/ParcoursScreen';
import CourriersScreen from '../screens/CourriersScreen';
import CourrierDetailScreen from '../screens/CourrierDetailScreen';
import BadgesScreen from '../screens/BadgesScreen';
import SimulateurEpargneScreen from '../screens/SimulateurEpargneScreen';
import MesDocumentsScreen from '../screens/MesDocumentsScreen';
import AgendaScreen from '../screens/AgendaScreen';
import BadgeToast from '../components/BadgeToast';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);

  useEffect(() => {
    loadProfile().then(async (profile) => {
      if (profile?.onboardingComplete) {
        setInitialRoute('Main');
      } else {
        // Montrer la landing page uniquement si jamais vue
        const welcomed = await AsyncStorage.getItem('@kichtapp_welcomed');
        setInitialRoute(welcomed ? 'Onboarding' : 'Welcome');
      }
    });
  }, []);

  if (!initialRoute) return null;

  // En-tête unique pour toute l'app : fond de l'écran, pas de filet, titre en
  // Bricolage, retour = chevron dans un rond (comme le bouton profil de l'accueil).
  const screenOptions = ({ navigation }: { navigation: any }) => ({
    headerStyle: { backgroundColor: colors.bg },
    headerShadowVisible: false,
    headerTintColor: colors.text,
    headerTitleAlign: 'center' as const,
    headerTitleStyle: { fontFamily: fonts.displayBold, fontSize: 18 },
    headerBackVisible: false,
    contentStyle: { backgroundColor: colors.bg },
    ...(navigation.canGoBack() ? {
      headerLeft: () => (
        <TouchableOpacity
          role="button"
          aria-label="Retour"
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: Platform.OS === 'web' ? 12 : 0 }}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
      ),
    } : {}),
  });

  return (
    <View style={{ flex: 1 }}>
      <Stack.Navigator initialRouteName={initialRoute} screenOptions={screenOptions}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Lecon" component={LeconScreen} options={{ headerShown: false, title: 'Leçon' }} />
        <Stack.Screen name="Main" component={TabNavigator} options={{ headerShown: false }} />
        <Stack.Screen name="Quiz" component={QuizScreen} options={{ title: 'Quiz' }} />
        <Stack.Screen name="Checklist" component={ChecklistScreen} options={{ title: 'Ton escalier' }} />
        <Stack.Screen name="Aides" component={AidesScreen} options={{ title: 'Tes aides' }} />
        <Stack.Screen name="Guides" component={GuidesScreen} options={{ title: 'Fiches pratiques', headerTitle: '' }} />
        <Stack.Screen name="GuideDetail" component={GuideDetailScreen} options={{ title: 'Guide' }} />
        <Stack.Screen name="Parcours" component={ParcoursScreen} options={{ title: 'Parcours', headerTitle: '' }} />
        <Stack.Screen name="Courriers" component={CourriersScreen} options={{ title: 'Courriers', headerTitle: '' }} />
        <Stack.Screen name="CourrierDetail" component={CourrierDetailScreen} options={{ title: 'Modèle' }} />
        <Stack.Screen name="Badges" component={BadgesScreen} options={{ title: 'Tes badges' }} />
        <Stack.Screen name="SimulateurEpargne" component={SimulateurEpargneScreen} options={{ title: 'Épargne', headerTitle: '' }} />
        <Stack.Screen name="MesDocuments" component={MesDocumentsScreen} options={{ title: 'Tes papiers', headerTitle: '' }} />
        <Stack.Screen name="Budget" component={BudgetScreen} options={{ title: 'Mon mois' }} />
        <Stack.Screen name="Agenda" component={AgendaScreen} options={{ title: 'Échéances' }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
        <Stack.Screen name="Confidentialite" component={ConfidentialiteScreen} options={{ title: 'Confidentialité' }} />
        <Stack.Screen name="MentionsLegales" component={MentionsLegalesScreen} options={{ title: 'Mentions légales' }} />
        <Stack.Screen name="Explorer" component={ExplorerScreen} options={{ title: 'Explorer' }} />
      </Stack.Navigator>
      <BadgeToast />
    </View>
  );
}
