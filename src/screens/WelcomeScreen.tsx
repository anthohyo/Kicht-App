import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { colors, radius, spacing, fonts } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const ENTRY_POINTS = [
  {
    icon: 'cash-outline' as const,
    tint: '#34D399',
    title: 'Découvre tes aides',
    desc: 'APL, bourse CROUS, prime d\'activité, Visale… la plupart des jeunes ratent des centaines d\'euros par mois.',
    color: 'rgba(16, 185, 129, 0.10)',
    border: 'rgba(16, 185, 129, 0.25)',
  },
  {
    icon: 'list-outline' as const,
    tint: '#A78BFA',
    title: 'Tes prochaines démarches, dans l\'ordre',
    desc: 'Pas besoin de tout savoir. L\'app te dit juste quoi faire maintenant, étape par étape.',
    color: 'rgba(124, 58, 237, 0.08)',
    border: 'rgba(124, 58, 237, 0.25)',
  },
  {
    icon: 'chatbubbles-outline' as const,
    tint: '#60A5FA',
    title: 'Pose tes questions',
    desc: 'Le Parrain t\'explique les démarches clés : impôts, fiche de paie, premier appart, carte bancaire.',
    color: 'rgba(59, 130, 246, 0.08)',
    border: 'rgba(59, 130, 246, 0.25)',
  },
];

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.logo} aria-hidden>
            <Ionicons name="wallet" size={36} color={colors.white} />
          </View>
          <Text style={styles.appName} maxFontSizeMultiplier={1.4}>KichtApp</Text>
          <Text style={styles.tagline}>
            Tu pars de chez tes parents ?{'\n'}Voilà tout ce que tu dois faire, dans l'ordre.
          </Text>
          <Text style={styles.social}>
            Gratuit · sans compte · sans pub
          </Text>
        </View>

        {/* 3 blocs d'entrée */}
        {ENTRY_POINTS.map((f) => (
          <View
            key={f.title}
            style={styles.featureCard}
          >
            <View style={[styles.featureIcon, { backgroundColor: f.color }]} aria-hidden>
              <Ionicons name={f.icon} size={22} color={f.tint} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.featureTitle}>{f.title}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          </View>
        ))}

        {/* Le chiffre qui justifie l'app.
            Deux versions ont déjà été écartées ici : un témoignage inventé
            (« Inès, 22 ans »), interdit parce que fabriqué, puis le non-recours au
            RSA — exact, mais hors sujet pour le public visé, puisqu'un étudiant de
            18 ans n'y a pas droit avant 25 ans. Le motif du non-recours, lui, vaut
            pour l'APL et les bourses comme pour le reste. */}
        <View style={styles.proofCard}>
          <Text style={styles.proofChiffre}>4 personnes sur 10</Text>
          <Text style={styles.proofText}>
            qui ne demandent pas une aide ne le font pas par fierté ni par flemme :
            elles ignorent simplement qu'elle existe. C'est exactement ce que cette
            app répare — elle te dit ce qui te concerne, toi.
          </Text>
          <Text style={styles.proofAuthor}>
            Source : DREES, baromètre d'opinion 2021 — Études et Résultats n° 1263, avril 2023
          </Text>
        </View>

      </ScrollView>

      {/* CTA fixe en bas */}
      <View style={styles.footer}>
        <TouchableOpacity role="button"
          style={styles.cta}
          onPress={async () => {
            await AsyncStorage.setItem('@kichtapp_welcomed', '1');
            navigation.replace('Onboarding');
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaText}>Voir combien je peux toucher</Text>
        </TouchableOpacity>
        <Text style={styles.ctaHint}>1 minute · 3 étapes · sans inscription</Text>
        {/* Nouveau téléphone : restaurer avant l'onboarding, pas après l'avoir refait. */}
        <TouchableOpacity
          onPress={() => navigation.navigate('Confidentialite')}
          style={styles.restaurerLien}
          role="link"
          aria-label="J'ai déjà une sauvegarde, la restaurer"
        >
          <Text style={styles.restaurerTexte}>J'ai déjà une sauvegarde</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 20 },

  // Hero
  hero: { alignItems: 'center', paddingVertical: spacing.xl },
  logo: {
    width: 72, height: 72, borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
  },
  appName: {
    fontSize: 36,
    fontFamily: fonts.display,
    color: colors.text,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 22,
    fontFamily: fonts.displayBold,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  social: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: spacing.md,
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },

  // Feature cards
  featureCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    backgroundColor: colors.card,
    borderColor: colors.border,
  },
  featureIcon: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
  },
  featureTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 3 },
  featureDesc: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },

  // Social proof
  proofCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  proofChiffre: {
    fontSize: 24,
    fontFamily: fonts.display,
    color: colors.primaryLight,
    lineHeight: 30,
    marginBottom: 4,
  },
  proofText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  proofAuthor: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },

  // Footer CTA
  footer: {
    padding: spacing.lg,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  cta: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 10,
  },
  ctaText: { color: colors.white, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  ctaHint: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  restaurerLien: { alignSelf: 'center', marginTop: 10, paddingVertical: 8, paddingHorizontal: 12 },
  restaurerTexte: { fontSize: 13, color: colors.primaryLight, fontWeight: '600', textDecorationLine: 'underline' },
});
