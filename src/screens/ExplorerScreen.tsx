import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, UserProfile, UserProgress } from '../types';
import { loadProfile, loadProgress } from '../utils/storage';
import { colors, radius, spacing } from '../theme';
import Icone from '../components/Icone';
import ListeGroupee, { TitreSection, NomIcone } from '../components/ListeGroupee';

interface Feature {
  key: string;
  icon: NomIcone;
  teinte: string;
  title: string;
  desc: string;
}

const SECTIONS: { title: string; features: Feature[] }[] = [
  {
    title: 'Démarches',
    features: [
      { key: 'Guides',       icon: 'book-outline',          teinte: '#A78BFA', title: 'Fiches pratiques',         desc: 'Guides pas-à-pas pour tes démarches' },
      { key: 'Courriers',    icon: 'mail-outline',          teinte: '#60A5FA', title: 'Modèles de courriers',     desc: 'Prêts à copier, compléter et envoyer' },
      { key: 'Checklist',    icon: 'checkbox-outline',      teinte: '#34D399', title: 'Checklist premier appart', desc: 'Ne rien oublier pour emménager' },
      { key: 'Agenda',       icon: 'calendar-outline',      teinte: '#F472B6', title: 'Mon agenda',               desc: 'Dates limites et paiements à venir' },
      { key: 'MesDocuments', icon: 'folder-open-outline',   teinte: '#FBBF24', title: 'Mes documents clés',       desc: 'N° fiscal, CAF, IBAN… au même endroit' },
    ],
  },
  {
    title: 'Argent',
    features: [
      { key: 'Budget',            icon: 'wallet-outline',      teinte: '#34D399', title: 'Mon mois',              desc: 'Tes dépenses et ton reste à vivre' },
      { key: 'SimulateurEpargne', icon: 'trending-up-outline', teinte: '#2DD4BF', title: 'Simulateur d\'épargne', desc: 'Combien tu auras dans 10 ans ?' },
    ],
  },
  {
    title: 'Apprendre',
    features: [
      { key: 'Apprendre', icon: 'school-outline',      teinte: '#FBBF24', title: 'Les leçons d\'argent',   desc: 'Livret A, LEP, crédit… en 2 minutes' },
      { key: 'Quiz',     icon: 'help-circle-outline', teinte: '#FB923C', title: 'Quiz impôts et aides',  desc: 'Teste tes connaissances' },
      { key: 'Parcours', icon: 'map-outline',         teinte: '#60A5FA', title: 'Parcours thématiques',  desc: 'Un parcours adapté à ta situation' },
      { key: 'Badges',   icon: 'trophy-outline',      teinte: '#FBBF24', title: 'Mes badges',            desc: 'Ta progression et tes récompenses' },
    ],
  },
];

export default function ExplorerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [profile, setProfile]   = useState<UserProfile | null>(null);
  const [progress, setProgress] = useState<UserProgress | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      Promise.all([loadProfile(), loadProgress()]).then(([p, pr]) => {
        setProfile(p);
        setProgress(pr);
      });
    }, [])
  );

  const firstName = profile?.firstName
    ? profile.firstName.charAt(0).toUpperCase() + profile.firstName.slice(1)
    : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Header profil */}
      {profile && (
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{profile.firstName.charAt(0).toUpperCase()}</Text>
            </View>
            <View>
              <Text style={styles.headerName}>{firstName}</Text>
              <Text style={styles.headerSub}>
                {profile.ville ?? ''}
              </Text>
            </View>
          </View>
          {progress && (
            <View style={styles.pointsBadge}>
              <Text style={styles.pointsValue}>{progress.points}</Text>
              <Text style={styles.pointsLabel}>pts</Text>
            </View>
          )}
        </View>
      )}

      {/* Objectif si défini */}
      {profile?.savingsGoal && (
        <TouchableOpacity role="button"
          style={styles.goalCard}
          onPress={() => navigation.navigate('SimulateurEpargne')}
          activeOpacity={0.8}
        >
          <Icone name={profile.savingsGoal.emoji} style={styles.goalEmoji} />
          <View style={{ flex: 1 }}>
            <Text style={styles.goalTitle}>{profile.savingsGoal.label}</Text>
            <Text style={styles.goalSub}>Objectif : {profile.savingsGoal.amount} € — voir la simulation →</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Sections : même liste groupée que l'Accueil */}
      {SECTIONS.map((section) => (
        <View key={section.title}>
          <TitreSection>{section.title}</TitreSection>
          <ListeGroupee
            lignes={section.features.map((f) => ({
              key: f.key,
              icon: f.icon,
              teinte: f.teinte,
              titre: f.title,
              detail: f.desc,
              onPress: () => (f.key === 'Apprendre'
                ? navigation.navigate('Main' as any, { screen: 'Apprendre' } as any)
                : navigation.navigate(f.key as any)),
            }))}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },

  // Header
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 20, fontWeight: 'bold', color: colors.white },
  headerName: { fontSize: 16, fontWeight: '700', color: colors.text },
  headerSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  pointsBadge: { backgroundColor: 'rgba(245,158,11,0.12)', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(245,158,11,0.25)' },
  pointsValue: { fontSize: 16, fontWeight: '700', color: colors.warning },
  pointsLabel: { fontSize: 10, color: colors.warning },

  // Objectif
  goalCard: { backgroundColor: 'rgba(16,185,129,0.08)', borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.lg, borderWidth: 1, borderColor: 'rgba(16,185,129,0.25)' },
  goalEmoji: { fontSize: 28 },
  goalTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  goalSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },

});
