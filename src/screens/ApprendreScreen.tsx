import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types';
import { colors, spacing } from '../theme';
import { loadLeconsFaites, loadProfile, loadTransactions, loadChecklist } from '../utils/storage';
import { etatBudget } from '../data/budgetEtat';
import {
  LECONS, LeconsFaites, MENTION_LECONS, leconDuMoment, serieSemaines,
} from '../data/lecons';

// L'onglet « Apprendre » : la 3e étape du départ, « fais-le grandir ».
// Inspiré de Duolingo (un chemin de leçons courtes, une série) mais sans
// culpabiliser (série par semaine, pas de classement) comme Finch.

export default function ApprendreScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [faites, setFaites] = useState<LeconsFaites>({});
  const [contexte, setContexte] = useState({ budgetDansLeRouge: false, demarchesFaites: [] as string[] });

  useFocusEffect(
    useCallback(() => {
      Promise.all([loadLeconsFaites(), loadProfile(), loadTransactions(), loadChecklist()])
        .then(([lf, p, txs, cl]) => {
          setFaites(lf);
          setContexte({
            budgetDansLeRouge: etatBudget(p, txs).depasse,
            demarchesFaites: (cl ?? []).filter((c) => c.checked).map((c) => c.id),
          });
        });
    }, []),
  );

  const nbFaites = LECONS.filter((l) => faites[l.id]).length;
  const serie = serieSemaines(faites);
  const duMoment = leconDuMoment(faites, contexte);
  const prochaine = duMoment?.lecon ?? null;
  const ouvrir = (id: string) => navigation.navigate('Lecon', { leconId: id });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* En-tête : progression et série */}
      <View style={styles.hero}>
        <Text style={styles.heroSur} role="heading">Ton argent, en 2 minutes</Text>
        <Text style={styles.heroTitre}>Comprendre avant de choisir</Text>
        <View style={styles.statsRangee}>
          <View style={styles.stat}>
            <Ionicons name="flame" size={22} color="#FDBA74" aria-hidden />
            <Text style={styles.statTexte}>
              {serie > 0
                ? `Série : ${serie} semaine${serie > 1 ? 's' : ''}`
                : 'Une leçon cette semaine lance ta série'}
            </Text>
          </View>
        </View>
        <View
          style={styles.barre}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={LECONS.length}
          aria-valuenow={nbFaites}
          aria-label={`${nbFaites} leçons terminées sur ${LECONS.length}`}
        >
          <View style={[styles.barreRemplie, { width: `${(nbFaites / LECONS.length) * 100}%` }]} />
        </View>
        <Text style={styles.heroBas}>{nbFaites} / {LECONS.length} leçons terminées</Text>
      </View>

      {/* La prochaine leçon, en grand : une seule chose à faire */}
      {prochaine ? (
        <View style={styles.prochaine}>
          <Text style={styles.etiquette}>
            {duMoment?.raison ? `${duMoment.raison.toUpperCase()} · ${prochaine.minutes} MIN` : `PROCHAINE LEÇON · ${prochaine.minutes} MIN`}
          </Text>
          <Text style={styles.prochaineTitre}>{prochaine.titre}</Text>
          <Text style={styles.prochaineAccroche}>{prochaine.accroche}</Text>
          <TouchableOpacity
            role="button"
            style={styles.bouton}
            onPress={() => ouvrir(prochaine.id)}
            activeOpacity={0.85}
          >
            <Ionicons name="play" size={18} color={colors.white} aria-hidden />
            <Text style={styles.boutonTexte}>{nbFaites === 0 ? 'Commencer' : 'Continuer'}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.prochaine}>
          <Text style={styles.etiquette}>BRAVO</Text>
          <Text style={styles.prochaineTitre}>Tu as fait toutes les leçons</Text>
          <Text style={styles.prochaineAccroche}>
            De nouvelles leçons arrivent. Tu peux revoir celles que tu veux, quand tu veux.
          </Text>
        </View>
      )}

      {/* Le chemin complet */}
      <Text style={styles.section} role="heading">Le parcours</Text>
      <View>
        {LECONS.map((l, i) => {
          const faite = !!faites[l.id];
          const estProchaine = prochaine?.id === l.id;
          return (
            <TouchableOpacity
              role="button"
              key={l.id}
              style={styles.etape}
              onPress={() => ouvrir(l.id)}
              activeOpacity={0.7}
              aria-label={`Leçon ${i + 1} : ${l.titre}. ${faite ? 'Terminée' : estProchaine ? 'Prochaine leçon' : 'Pas encore faite'}.`}
            >
              <View style={styles.rail}>
                <View
                  style={[
                    styles.noeud,
                    faite && styles.noeudFait,
                    estProchaine && styles.noeudProchain,
                  ]}
                >
                  {faite ? (
                    <Ionicons name="checkmark" size={20} color={colors.white} />
                  ) : (
                    <Ionicons
                      name={l.icone as any}
                      size={18}
                      color={estProchaine ? colors.white : colors.textSecondary}
                    />
                  )}
                </View>
                {i < LECONS.length - 1 && (
                  <View style={[styles.trait, faite && styles.traitFait]} />
                )}
              </View>
              <View style={styles.etapeTextes}>
                <Text style={[styles.etapeTitre, estProchaine && { color: colors.primaryLight }]}>
                  {l.titre}
                </Text>
                <Text style={styles.etapeDetail}>{l.accroche}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.mention}>
        {MENTION_LECONS} KichtApp explique comment fonctionnent les produits ; il ne te dit pas
        quoi choisir. Pour un conseil adapté à ta situation, adresse-toi à un professionnel agréé.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 60 },

  hero: {
    backgroundColor: colors.primary, borderRadius: 24, padding: spacing.lg,
  },
  heroSur: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  heroTitre: { fontSize: 26, fontWeight: '800', color: colors.white, marginTop: 4, letterSpacing: -0.5 },
  statsRangee: { flexDirection: 'row', marginTop: spacing.md },
  stat: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8,
    flexShrink: 1,
  },
  statTexte: { fontSize: 14, fontWeight: '700', color: colors.white, flexShrink: 1 },
  barre: {
    height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: spacing.md, overflow: 'hidden',
  },
  barreRemplie: { height: '100%', backgroundColor: colors.white, borderRadius: 4 },
  heroBas: { fontSize: 13, color: 'rgba(255,255,255,0.9)', marginTop: 8, fontWeight: '600' },

  prochaine: {
    backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.border,
    padding: spacing.lg, marginTop: spacing.md,
  },
  etiquette: { fontSize: 12, fontWeight: '700', color: colors.primaryLight, letterSpacing: 1 },
  prochaineTitre: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 6 },
  prochaineAccroche: { fontSize: 15, color: colors.textSecondary, marginTop: 4, lineHeight: 21 },
  bouton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.primary, borderRadius: 14, minHeight: 52, marginTop: spacing.md,
  },
  boutonTexte: { fontSize: 17, fontWeight: '800', color: colors.white },

  section: {
    fontSize: 13, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase',
    letterSpacing: 1, marginTop: spacing.xl, marginBottom: spacing.md, marginLeft: 4,
  },
  etape: { flexDirection: 'row', gap: 14, minHeight: 72 },
  rail: { alignItems: 'center', width: 44 },
  noeud: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card,
    borderWidth: 2, borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'center',
  },
  noeudFait: { backgroundColor: colors.success, borderColor: colors.success },
  noeudProchain: { backgroundColor: colors.primary, borderColor: colors.primaryLight },
  trait: { width: 3, flex: 1, backgroundColor: colors.border, marginVertical: 2, borderRadius: 2 },
  traitFait: { backgroundColor: colors.success },
  etapeTextes: { flex: 1, paddingTop: 2, paddingBottom: spacing.md },
  etapeTitre: { fontSize: 16, fontWeight: '700', color: colors.text },
  etapeDetail: { fontSize: 13, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },

  mention: {
    fontSize: 12, color: colors.textMuted, lineHeight: 18, marginTop: spacing.lg, textAlign: 'center',
  },
});
