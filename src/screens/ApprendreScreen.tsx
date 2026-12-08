import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types';
import { colors, fonts, spacing } from '../theme';
import { Bouton } from '../components/ui';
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
        <Text style={styles.heroTitre}>
          {nbFaites}<Text style={styles.heroSur2}> / {LECONS.length} leçons</Text>
        </Text>
        <View
          style={styles.barre}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={LECONS.length}
          aria-valuenow={nbFaites}
          aria-label={`${nbFaites} leçons terminées sur ${LECONS.length}`}
        >
          {LECONS.map((l) => (
            <View key={l.id} style={[styles.cran, faites[l.id] && styles.cranFait]} />
          ))}
        </View>
        <View style={styles.stat}>
          <Ionicons name="flame" size={16} color={serie > 0 ? '#FDBA74' : colors.textMuted} aria-hidden />
          <Text style={styles.statTexte}>
            {serie > 0
              ? `Série : ${serie} semaine${serie > 1 ? 's' : ''}`
              : 'Une leçon cette semaine lance ta série'}
          </Text>
        </View>
      </View>

      {/* La prochaine leçon, en grand : une seule chose à faire */}
      {prochaine ? (
        <View style={styles.prochaine}>
          <Text style={styles.etiquette}>
            {duMoment?.raison ? `${duMoment.raison} · ${prochaine.minutes} min` : `Prochaine leçon · ${prochaine.minutes} min`}
          </Text>
          <Text style={styles.prochaineTitre}>{prochaine.titre}</Text>
          <Text style={styles.prochaineAccroche}>{prochaine.accroche}</Text>
          <Bouton titre={nbFaites === 0 ? 'Commencer' : 'Continuer'} icone="play" onPress={() => ouvrir(prochaine.id)} style={{ marginTop: 16 }} />
        </View>
      ) : (
        <View style={styles.prochaine}>
          <Text style={styles.etiquette}>Bravo</Text>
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

  hero: { alignItems: 'center', paddingTop: 4, paddingBottom: 8 },
  heroSur: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  heroTitre: { fontFamily: fonts.display, fontSize: 64, color: colors.text, letterSpacing: -2, marginTop: 2 },
  heroSur2: { fontFamily: fonts.display, fontSize: 26, color: colors.primaryLight, letterSpacing: -0.5 },
  barre: { flexDirection: 'row', gap: 4, alignSelf: 'stretch', marginTop: 10 },
  cran: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.08)' },
  cranFait: { backgroundColor: '#8B5CF6' },
  stat: {
    flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 14,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8,
  },
  statTexte: { fontSize: 13, fontWeight: '700', color: colors.text, flexShrink: 1 },

  prochaine: {
    backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(139,92,246,0.42)',
    padding: 20, marginTop: spacing.md,
  },
  etiquette: { fontSize: 13, fontWeight: '700', color: colors.primaryLight },
  prochaineTitre: { fontFamily: fonts.display, fontSize: 26, color: colors.text, marginTop: 6, letterSpacing: -0.4, lineHeight: 30 },
  prochaineAccroche: { fontSize: 15, color: colors.textSecondary, marginTop: 6, lineHeight: 21 },

  section: {
    fontFamily: fonts.displayBold, fontSize: 19, color: colors.text,
    marginTop: spacing.xl, marginBottom: spacing.md, marginLeft: 2,
  },
  etape: { flexDirection: 'row', gap: 14, minHeight: 72 },
  rail: { alignItems: 'center', width: 44 },
  noeud: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card,
    borderWidth: 2, borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'center',
  },
  noeudFait: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  noeudProchain: { backgroundColor: colors.primary, borderColor: colors.white },
  trait: { width: 3, flex: 1, backgroundColor: colors.border, marginVertical: 2, borderRadius: 2 },
  traitFait: { backgroundColor: '#8B5CF6' },
  etapeTextes: { flex: 1, paddingTop: 2, paddingBottom: spacing.md },
  etapeTitre: { fontFamily: fonts.displayBold, fontSize: 17, color: colors.text },
  etapeDetail: { fontSize: 13, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },

  mention: {
    fontSize: 12, color: colors.textMuted, lineHeight: 18, marginTop: spacing.lg, textAlign: 'center',
  },
});
