import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Share } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../types';
import { colors, spacing, fonts } from '../theme';
import { marquerLeconFaite } from '../utils/storage';
import {
  LECONS, MENTION_LECONS, prochaineLecon, serieSemaines,
} from '../data/lecons';

type Props = NativeStackScreenProps<RootStackParamList, 'Lecon'>;

const URL_SITE = 'https://kicht-app.anthony-bayard69.workers.dev';

// Une leçon = quelques cartes courtes, une question corrigée tout de suite,
// puis un écran de fin qu'on peut partager. Le rythme de Duolingo, sans vies
// perdues ni punition : une mauvaise réponse montre juste la bonne.

export default function LeconScreen({ route, navigation }: Props) {
  const lecon = LECONS.find((l) => l.id === route.params.leconId) ?? LECONS[0];
  const nbCartes = lecon.cartes.length;
  const total = nbCartes + 1; // cartes + question
  const [etape, setEtape] = useState(0);
  const [choix, setChoix] = useState<number | null>(null);
  const [fin, setFin] = useState<{ serie: number; faites: number; suivante: string | null } | null>(null);

  const terminer = async () => {
    const faites = await marquerLeconFaite(lecon.id);
    const suivante = prochaineLecon(faites);
    setFin({
      serie: serieSemaines(faites),
      faites: LECONS.filter((l) => faites[l.id]).length,
      suivante: suivante?.id ?? null,
    });
  };

  const partager = async () => {
    try {
      await Share.share({
        message: `J'ai compris « ${lecon.titre} » en 2 minutes sur KichtApp. Gratuit, sans compte : ${URL_SITE}`,
      });
    } catch {
      // Partage annulé ou indisponible (certains navigateurs) : rien à faire.
    }
  };

  // ── Écran de fin ──
  if (fin) {
    const suivante = fin.suivante ? LECONS.find((l) => l.id === fin.suivante) : null;
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={[styles.content, styles.finContenu]}>
          <View style={styles.finIcone} aria-hidden>
            <Ionicons name="trophy" size={44} color="#FBBF24" />
          </View>
          <Text style={styles.finTitre} role="heading">Leçon terminée !</Text>
          <Text style={styles.finSous}>{lecon.titre}</Text>
          <View style={styles.finStats}>
            <View style={styles.finStat}>
              <Ionicons name="flame" size={22} color="#FDBA74" aria-hidden />
              <Text style={styles.finStatValeur}>{fin.serie}</Text>
              <Text style={styles.finStatLabel}>semaine{fin.serie > 1 ? 's' : ''} de série</Text>
            </View>
            <View style={styles.finStat}>
              <Ionicons name="school" size={22} color={colors.primaryLight} aria-hidden />
              <Text style={styles.finStatValeur}>{fin.faites}/{LECONS.length}</Text>
              <Text style={styles.finStatLabel}>leçons terminées</Text>
            </View>
          </View>
        </ScrollView>
        <View style={styles.pied}>
          {suivante && (
            <TouchableOpacity
              role="button"
              style={styles.bouton}
              onPress={() => navigation.replace('Lecon', { leconId: suivante.id })}
              activeOpacity={0.85}
            >
              <Text style={styles.boutonTexte}>Leçon suivante : {suivante.titre}</Text>
            </TouchableOpacity>
          )}
          <View style={styles.rangeeSecondaire}>
            <TouchableOpacity role="button" style={styles.boutonSecondaire} onPress={partager}>
              <Ionicons name="share-outline" size={18} color={colors.text} aria-hidden />
              <Text style={styles.boutonSecondaireTexte}>Partager</Text>
            </TouchableOpacity>
            <TouchableOpacity role="button" style={styles.boutonSecondaire} onPress={() => navigation.goBack()}>
              <Ionicons name="map-outline" size={18} color={colors.text} aria-hidden />
              <Text style={styles.boutonSecondaireTexte}>Le parcours</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const estQuestion = etape === nbCartes;
  const carte = lecon.cartes[etape];
  const q = lecon.question;
  const repondu = choix !== null;
  const juste = choix === q.bonne;

  return (
    <View style={styles.container}>
      {/* Progression de la leçon */}
      <View style={styles.haut}>
        <TouchableOpacity
          role="button"
          aria-label="Quitter la leçon"
          onPress={() => navigation.goBack()}
          style={styles.fermer}
        >
          <Ionicons name="close" size={26} color={colors.textSecondary} />
        </TouchableOpacity>
        <View
          style={styles.barre}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={etape + 1}
          aria-label={`Étape ${etape + 1} sur ${total}`}
        >
          <View style={[styles.barreRemplie, { width: `${((etape + (repondu ? 1 : 0)) / total) * 100}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!estQuestion ? (
          <>
            <Text style={styles.surtitre}>{lecon.titre}</Text>
            <Text style={styles.carteTitre} role="heading">{carte.titre}</Text>
            <Text style={styles.carteTexte}>{carte.texte}</Text>
          </>
        ) : (
          <>
            <Text style={styles.surtitre}>À TOI DE JOUER</Text>
            <Text style={styles.carteTitre} role="heading">{q.texte}</Text>
            {q.choix.map((c, i) => {
              const estBonne = i === q.bonne;
              const estChoisie = i === choix;
              return (
                <TouchableOpacity
                  key={c}
                  role="radio"
                  aria-checked={estChoisie}
                  disabled={repondu}
                  onPress={() => setChoix(i)}
                  activeOpacity={0.8}
                  style={[
                    styles.choix,
                    repondu && estBonne && styles.choixBon,
                    repondu && estChoisie && !estBonne && styles.choixFaux,
                  ]}
                >
                  <Text style={styles.choixTexte}>{c}</Text>
                  {repondu && estBonne && <Ionicons name="checkmark-circle" size={22} color={colors.success} />}
                  {repondu && estChoisie && !estBonne && <Ionicons name="close-circle" size={22} color={colors.dangerText} />}
                </TouchableOpacity>
              );
            })}
            {repondu && (
              <View style={[styles.retour, juste ? styles.retourBon : styles.retourFaux]} aria-live="polite">
                <Text style={[styles.retourTitre, { color: juste ? colors.success : colors.dangerText }]}>
                  {juste ? 'Exactement !' : 'Pas tout à fait'}
                </Text>
                <Text style={styles.retourTexte}>{q.explication}</Text>
              </View>
            )}
          </>
        )}
        <Text style={styles.source}>Source : {lecon.source}. {MENTION_LECONS}</Text>
      </ScrollView>

      <View style={styles.pied}>
        <TouchableOpacity
          role="button"
          style={[styles.bouton, estQuestion && !repondu && styles.boutonInactif]}
          disabled={estQuestion && !repondu}
          onPress={() => (estQuestion ? terminer() : setEtape((e) => e + 1))}
          activeOpacity={0.85}
        >
          <Text style={styles.boutonTexte}>
            {estQuestion ? (repondu ? 'Terminer la leçon' : 'Choisis une réponse') : 'Continuer'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40 },

  haut: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.md, paddingTop: spacing.md },
  fermer: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  barre: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.surface, overflow: 'hidden' },
  barreRemplie: { height: '100%', backgroundColor: colors.success, borderRadius: 5 },

  surtitre: { fontSize: 12, fontWeight: '700', color: colors.primaryLight, letterSpacing: 1, marginTop: spacing.md },
  carteTitre: { fontSize: 26, fontFamily: fonts.display, color: colors.text, marginTop: 8, lineHeight: 32, letterSpacing: -0.3 },
  carteTexte: { fontSize: 18, color: colors.text, marginTop: spacing.md, lineHeight: 27 },

  choix: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    backgroundColor: colors.card, borderWidth: 2, borderColor: colors.border, borderRadius: 16,
    paddingHorizontal: spacing.md, paddingVertical: 14, minHeight: 56, marginTop: spacing.sm,
  },
  choixBon: { borderColor: colors.success, backgroundColor: colors.successBg },
  choixFaux: { borderColor: colors.danger, backgroundColor: colors.dangerBg },
  choixTexte: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text, lineHeight: 22 },

  retour: { borderRadius: 16, padding: spacing.md, marginTop: spacing.md },
  retourBon: { backgroundColor: colors.successBg },
  retourFaux: { backgroundColor: colors.dangerBg },
  retourTitre: { fontSize: 17, fontWeight: '800' },
  retourTexte: { fontSize: 15, color: colors.text, marginTop: 4, lineHeight: 21 },

  source: { fontSize: 12, color: colors.textMuted, marginTop: spacing.xl, lineHeight: 17 },

  pied: { padding: spacing.lg, paddingBottom: 32, borderTopWidth: 1, borderTopColor: colors.border, gap: 10 },
  bouton: {
    backgroundColor: colors.primary, borderRadius: 16, minHeight: 56,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md,
  },
  boutonInactif: { backgroundColor: colors.surface },
  boutonTexte: { fontSize: 17, fontWeight: '800', color: colors.white, textAlign: 'center' },
  rangeeSecondaire: { flexDirection: 'row', gap: 10 },
  boutonSecondaire: {
    flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
    minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.borderLight, backgroundColor: colors.card,
  },
  boutonSecondaireTexte: { fontSize: 15, fontWeight: '700', color: colors.text },

  finContenu: { alignItems: 'center', paddingTop: 60 },
  finIcone: {
    width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(251,191,36,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  finTitre: { fontSize: 30, fontFamily: fonts.display, color: colors.text, marginTop: spacing.lg },
  finSous: { fontSize: 16, color: colors.textSecondary, marginTop: 6, textAlign: 'center' },
  finStats: { flexDirection: 'row', gap: 12, marginTop: spacing.xl, alignSelf: 'stretch' },
  finStat: {
    flex: 1, alignItems: 'center', backgroundColor: colors.card, borderRadius: 18,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: 4,
  },
  finStatValeur: { fontSize: 24, fontFamily: fonts.display, color: colors.text },
  finStatLabel: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
});
