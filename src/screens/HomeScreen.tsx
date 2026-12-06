import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, UserProfile, Transaction, ChecklistItem } from '../types';
import { loadProfile, loadTransactions, loadChecklist, saveChecklist, loadLeconsFaites } from '../utils/storage';
import { etatBudget } from '../data/budgetEtat';
import { leconDuMoment, LeconsFaites } from '../data/lecons';
import { getChecklistItems } from '../data/checklistItems';
import { colors, radius, spacing } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import { simulerAides, totalAnnuelMax, formatEuros, decomposerTotal, SEUIL_APL_PROBABLE, SEUIL_APL_PEU_PROBABLE } from '../data/aidesData';
import { montantPrimeActivite } from '../data/primeActivite';

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [leconsFaites, setLeconsFaites] = useState<LeconsFaites>({});

  useFocusEffect(
    React.useCallback(() => {
      Promise.all([loadProfile(), loadTransactions(), loadChecklist(), loadLeconsFaites()]).then(([p, txs, cl, lf]) => {
        setLeconsFaites(lf);
        setProfile(p);
        setTransactions(txs);
        // Premier lancement : seed selon le moment de vie (emménagement à venir ou déjà installé)
        if (!cl || cl.length === 0) {
          const seed = getChecklistItems(p);
          saveChecklist(seed);
          setChecklist(seed);
        } else {
          setChecklist(cl);
        }
      });
    }, [])
  );

  // ── Calculs ──
  const now = new Date();
  // Même calcul que l'onglet Apprendre (leçon « découvert » si le mois est dans le rouge).
  const budget = etatBudget(profile, transactions);
  const displayIncome = budget.revenus;
  const reste = budget.reste;
  /**
   * Sans aucun revenu saisi, "reste à vivre" n'a pas de sens : un lycéen qui vient
   * d'avoir son bac n'est pas en difficulté financière, il n'a simplement rien rempli.
   * Afficher "-142 € — tu es dans le rouge" dans ce cas est faux et alarmant.
   */
  // Le critère est l'absence de REVENU, pas l'absence de transactions : l'app
  // pré-remplit elle-même des dépenses depuis l'onboarding, et sans revenu en
  // face le « reste à vivre » n'est que l'opposé des dépenses — un faux découvert.
  const budgetNonRenseigne = budget.nonRenseigne;
  const isSerré = budget.serre;
  const isDépassé = budget.depasse;

  // ── Priorité n°1 — une seule action, la plus utile ──
  type Action = { emoji: string; title: string; sub: string; onPress: () => void; defaut?: boolean };

  const getPrioriteAction = (): Action | null => {
    // Budget critique — priorité absolue, toujours en premier
    if ((isSerré || isDépassé) && displayIncome > 0) {
      return {
        emoji: '🚨',
        title: 'On va trouver de l\'air.',
        sub: 'Ton budget est très serré. On regarde ensemble les aides et solutions possibles pour finir le mois.',
        onPress: handleBudgetAlert,
      };
    }

    // Intention "démarches" → Le Parrain en priorité
    if (profile?.primaryGoal === 'admin') {
      return {
        emoji: '💬',
        title: 'Le Parrain est là pour toi',
        sub: 'Impôts, bail, CAF, contrat, fiche de paie… Pose ta question et il t\'explique simplement.',
        onPress: () => navigation.navigate('Main' as any, { screen: 'Chat' } as any),
      };
    }

    // Intention "budget" → pousser vers Mon mois
    if (profile?.primaryGoal === 'budget') {
      return {
        emoji: '💰',
        title: 'Première priorité : vois clair sur ton mois',
        sub: 'Ajoute tes dépenses principales pour connaître ton vrai reste à vivre.',
        onPress: () => navigation.navigate('Budget'),
      };
    }

    // Emménagement à venir — la priorité est Visale, et elle est datée :
    // demandée après les visites, la garantie ne sert plus à rien.
    if (profile?.housingType === 'futur') {
      return {
        emoji: '📦',
        title: 'Commence par ta garantie Visale',
        sub: 'Caution gratuite d\'Action Logement. À obtenir AVANT de visiter — c\'est ce qui fera accepter ton dossier.',
        onPress: () => navigation.navigate('Aides' as any),
      };
    }

    // APL — si logement éligible (et intention "aides" ou par défaut)
    // Au-delà du seuil, l'APL est faible ou nulle : ce n'est plus « la » priorité.
    if (profile?.housingType && ['seul', 'coloc', 'crous'].includes(profile.housingType)
      && profile.monthlySalary < SEUIL_APL_PEU_PROBABLE) {
      return {
        emoji: '🏠',
        title: 'Première priorité : vérifie ton APL',
        sub: profile.monthlySalary < SEUIL_APL_PROBABLE
          ? 'Tu y as probablement droit. 5 min de simulation sur caf.fr pour connaître ton montant.'
          : 'Avec tes revenus, ça dépend : 5 min de simulation sur caf.fr pour savoir.',
        onPress: () => navigation.navigate('Aides' as any),
      };
    }

    // Bourse CROUS si étudiant éligible
    if (profile?.status === 'etudiant' && profile?.schoolType !== 'prive_non_reconnu') {
      return {
        emoji: '🎓',
        title: 'Première priorité : la bourse CROUS',
        sub: 'Si tu ne l\'as pas encore vérifiée, ça peut valoir plusieurs centaines par mois.',
        onPress: () => navigation.navigate('Aides' as any),
      };
    }

    // Prime d'activité pour apprentis : même calcul que la fiche « Mes aides »,
    // plus de montant écrit en dur (il annonçait 150–200 € à 1 800 €/mois de salaire).
    const montantPrime = profile?.status === 'apprenti' && (profile?.monthlySalary ?? 0) > 1144
      ? montantPrimeActivite(profile.monthlySalary)
      : 0;
    if (montantPrime > 0) {
      return {
        emoji: '💶',
        title: 'Vérifie ta prime d\'activité',
        sub: `Environ ${montantPrime} €/mois d'après ton salaire. 2 min de simulation sur caf.fr pour en être sûr.`,
        onPress: () => navigation.navigate('Aides' as any),
      };
    }

    // Déclaration impôts
    const month = now.getMonth() + 1;
    if ([3, 4, 5, 6].includes(month) && (profile?.status === 'salarie' || profile?.status === 'apprenti')) {
      return {
        emoji: '📅',
        title: 'Déclaration d\'impôts — ne stresse pas',
        sub: 'Une fiche pas-à-pas pour tout comprendre en 10 min.',
        onPress: () => navigation.navigate('Guides'),
      };
    }

    // Par défaut : simulateur d'aides
    return {
      emoji: '🎯',
      title: 'Première priorité : découvre l\'argent que tu rates',
      sub: 'APL, bourse, prime d\'activité… 2 min pour tout trouver.',
      onPress: () => navigation.navigate('Aides' as any),
      defaut: true,
    };
  };

  const handleBudgetAlert = async () => {
    const fin = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const joursRestants = fin.getDate() - now.getDate();
    const parJour = joursRestants > 0 ? Math.round(reste / joursRestants) : reste;
    const msg = `Mon budget est vraiment serré ce mois-ci. Il me reste ${reste}€ disponible en tout, soit environ ${parJour}€ par jour sur les ${joursRestants} prochains jours. Qu'est-ce que je peux faire concrètement pour m'en sortir jusqu'à la fin du mois ?`;
    await AsyncStorage.setItem('@kichtapp_pending_chat', msg);
    navigation.navigate('Main' as any, { screen: 'Chat' } as any);
  };

  // Le grand chiffre de l'Accueil : même calcul que l'écran Mes aides.
  const aidesSimulees = profile ? simulerAides(profile) : [];
  const totalAides = profile ? totalAnnuelMax(aidesSimulees, profile.claimedAids ?? []) : 0;
  const detailAides = decomposerTotal(aidesSimulees, profile?.claimedAids ?? []);

  // La leçon à proposer maintenant (budget dans le rouge, démarche cochée…).
  const leconProposee = leconDuMoment(leconsFaites, {
    budgetDansLeRouge: isDépassé,
    demarchesFaites: checklist.filter((c) => c.checked).map((c) => c.id),
  });

  const firstName = profile?.firstName
    ? profile.firstName.charAt(0).toUpperCase() + profile.firstName.slice(1)
    : null;

  const monthName = now.toLocaleDateString('fr-FR', { month: 'long' });
  const resteColor = isDépassé ? colors.danger : isSerré ? colors.warning : colors.success;
  const priorité = getPrioriteAction();

  // Micro-contexte journalier
  const finDeMois = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const joursRestants = finDeMois.getDate() - now.getDate();
  const parJourStr = joursRestants > 0 && reste > 0
    ? (reste / joursRestants).toFixed(2).replace('.', ',') + ' €'
    : null;

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

        {/* ── Salutation ── */}
        <Text style={styles.greeting}>
          {firstName ? `Salut ${firstName} 👋` : 'Salut 👋'}
        </Text>

        {/* ── 1. Le chiffre qui compte (un seul grand nombre, comme les apps de banque) ── */}
        {totalAides > 0 && (
          <TouchableOpacity role="button"
            style={styles.hero}
            onPress={() => navigation.navigate('Main' as any, { screen: 'Aides' } as any)}
            activeOpacity={0.9}
            aria-label={`Jusqu'à ${formatEuros(totalAides)} euros par an d'aides possibles, dont ${formatEuros(detailAides.probable)} euros probables et ${formatEuros(detailAides.aVerifier)} euros à vérifier. Voir mes aides`}
          >
            <Text style={styles.heroLabel}>Aides que tu pourrais toucher</Text>
            <Text style={styles.heroAmount} maxFontSizeMultiplier={1.4} adjustsFontSizeToFit numberOfLines={1}>{formatEuros(totalAides)} €</Text>
            <Text style={styles.heroSub}>par an, au maximum · estimation</Text>
            {/* De quoi est fait ce chiffre : sinon il paraît trop beau pour être vrai. */}
            <View style={styles.heroDetail}>
              {detailAides.probable > 0 && (
                <View style={styles.heroPuce}>
                  <View style={[styles.heroPoint, { backgroundColor: '#6EE7B7' }]} />
                  <Text style={styles.heroPuceTexte}>{formatEuros(detailAides.probable)} € probables</Text>
                </View>
              )}
              {detailAides.aVerifier > 0 && (
                <View style={styles.heroPuce}>
                  <View style={[styles.heroPoint, { backgroundColor: '#FCD34D' }]} />
                  <Text style={styles.heroPuceTexte}>{formatEuros(detailAides.aVerifier)} € à vérifier</Text>
                </View>
              )}
            </View>
            {detailAides.principale && (
              <Text style={styles.heroPrincipale}>
                La plus grosse : {detailAides.principale.nom},{' '}
                {detailAides.principale.min === detailAides.principale.max
                  ? `${detailAides.principale.max} €/mois`
                  : `${detailAides.principale.min} à ${detailAides.principale.max} €/mois`}
              </Text>
            )}
            <View style={styles.heroBtn}>
              <Text style={styles.heroBtnText}>Voir mes aides</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primaryDark} />
            </View>
          </TouchableOpacity>
        )}

        {/* ── 2. Une seule prochaine étape, qu'on peut cocher d'ici ── */}
        {(() => {
          const total = checklist.length;
          const done = checklist.filter((c) => c.checked).length;
          const next = checklist.find((c) => !c.checked);
          if (total === 0) return null;
          const pct = Math.round((done / total) * 100);
          return (
            <View style={styles.stepCard}>
              <View style={styles.stepHeader}>
                <Text style={styles.stepEyebrow}>
                  {profile?.housingType === 'futur' ? 'AVANT D\'EMMÉNAGER' : 'TON DÉPART'} · {done}/{total}
                </Text>
                <TouchableOpacity role="button" onPress={() => navigation.navigate('Main' as any, { screen: 'MonParcours' } as any)} hitSlop={12}>
                  <Text style={styles.stepAll}>Tout voir</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.progressBarTrack}>
                <View style={[styles.progressBarFill, { width: `${pct}%` as any }]} />
              </View>
              {next ? (
                <>
                  <Text style={styles.stepTitle}>{next.label}</Text>
                  <TouchableOpacity role="button"
                    style={styles.stepBtn}
                    onPress={() => {
                      const maj = checklist.map((c) => (c.id === next.id ? { ...c, checked: true } : c));
                      setChecklist(maj);
                      saveChecklist(maj);
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="checkmark" size={18} color={colors.white} />
                    <Text style={styles.stepBtnText}>C'est fait</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <Text style={styles.stepTitle}>Tout est fait. Bravo 🎉</Text>
              )}
            </View>
          );
        })()}

        {/* ── 3. Une alerte seulement si elle est vraiment utile ── */}
        {priorité && !priorité.defaut && (
          <TouchableOpacity role="button"
            style={styles.priorityCard}
            onPress={priorité.onPress}
            activeOpacity={0.85}
          >
            <View style={styles.priorityTop}>
              <Text style={styles.priorityEmoji} aria-hidden>{priorité.emoji}</Text>
              <Text style={styles.priorityLabel}>À FAIRE EN PRIORITÉ</Text>
            </View>
            <Text style={styles.priorityTitle}>{priorité.title}</Text>
            <Text style={styles.prioritySub}>{priorité.sub}</Text>
            <Text style={styles.priorityLien}>Je m'en occupe →</Text>
          </TouchableOpacity>
        )}

        {/* ── 4. Le reste en liste compacte : icône ronde, titre, détail, chevron ── */}
        <View style={styles.liste}>
          {[
            {
              icon: 'wallet-outline' as const,
              teinte: isDépassé ? colors.danger : isSerré ? colors.warning : colors.success,
              titre: 'Mon mois',
              detail: budgetNonRenseigne
                ? 'Pas encore rempli'
                : `Il te reste ${reste} €${isDépassé ? ' · à surveiller' : ''}`,
              onPress: () => navigation.navigate('Budget'),
            },
            {
              icon: 'calendar-outline' as const,
              teinte: colors.primaryLight,
              titre: 'Mes échéances',
              detail: 'Loyer, dossiers, dates limites',
              onPress: () => navigation.navigate('Agenda'),
            },
            {
              icon: 'school-outline' as const,
              teinte: '#FBBF24',
              titre: 'Apprendre l\'argent',
              // La bonne leçon au bon moment : on dit pourquoi celle-là, maintenant.
              detail: leconProposee?.raison
                ? `${leconProposee.raison} : « ${leconProposee.lecon.titre} », 2 min`
                : leconProposee
                  ? `Prochaine leçon : ${leconProposee.lecon.titre}`
                  : 'Toutes les leçons sont faites, bravo',
              onPress: () => (leconProposee?.raison
                ? navigation.navigate('Lecon', { leconId: leconProposee.lecon.id })
                : navigation.navigate('Main' as any, { screen: 'Apprendre' } as any)),
            },
            {
              icon: 'chatbubbles-outline' as const,
              teinte: colors.accent,
              titre: 'Le Parrain',
              detail: 'Une question ? Réponse simple',
              onPress: () => navigation.navigate('Main' as any, { screen: 'Chat' } as any),
            },
            {
              icon: 'grid-outline' as const,
              teinte: colors.textSecondary,
              titre: 'Explorer',
              detail: 'Courriers, guides, quiz, épargne…',
              onPress: () => navigation.navigate('Explorer'),
            },
          ].map((r, i) => (
            <TouchableOpacity role="button"
              key={r.titre}
              style={[styles.ligne, i > 0 && styles.ligneSeparee]}
              onPress={r.onPress}
              activeOpacity={0.7}
            >
              <View style={[styles.ligneIcone, { backgroundColor: r.teinte + '22' }]}>
                <Ionicons name={r.icon} size={20} color={r.teinte} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ligneTitre}>{r.titre}</Text>
                <Text style={[styles.ligneDetail, r.titre === 'Mon mois' && isDépassé && { color: colors.dangerText }]}>{r.detail}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: colors.bg },
  priorityLien: { fontSize: 14, fontWeight: '700', color: colors.primaryLight, marginTop: 10 },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  heroLabel: { fontSize: 14, fontWeight: '600', color: '#EDE4FF' },
  heroAmount: { fontSize: 48, fontWeight: '800', color: colors.white, letterSpacing: -1, marginTop: 4 },
  heroSub: { fontSize: 13, color: '#EDE4FF', marginTop: 2 },
  heroDetail: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 },
  heroPuce: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5,
  },
  heroPoint: { width: 8, height: 8, borderRadius: 4 },
  heroPuceTexte: { fontSize: 13, fontWeight: '700', color: colors.white },
  heroPrincipale: { fontSize: 13, color: '#EDE4FF', marginTop: 8, textAlign: 'center' },
  heroBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.white, borderRadius: 999,
    paddingHorizontal: 20, minHeight: 44, marginTop: spacing.lg,
  },
  heroBtnText: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  stepCard: {
    backgroundColor: colors.card, borderRadius: 20, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md,
  },
  stepHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  stepEyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: colors.primaryLight },
  stepAll: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  stepTitle: { fontSize: 19, fontWeight: '700', color: colors.text, lineHeight: 25, marginTop: 14 },
  stepBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: colors.primary, borderRadius: 14, minHeight: 48, marginTop: spacing.md,
  },
  stepBtnText: { fontSize: 16, fontWeight: '700', color: colors.white },
  liste: {
    backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden', marginTop: spacing.sm,
  },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.md, minHeight: 68 },
  ligneSeparee: { borderTopWidth: 1, borderTopColor: colors.border },
  ligneIcone: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  ligneTitre: { fontSize: 15, fontWeight: '600', color: colors.text },
  ligneDetail: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 60 },

  // Greeting
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },

  // Reste à vivre
  resteCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  resteCardDanger: {
    borderColor: 'rgba(239,68,68,0.4)',
    backgroundColor: 'rgba(239,68,68,0.05)',
  },
  resteCardWarning: {
    borderColor: 'rgba(245,158,11,0.4)',
    backgroundColor: 'rgba(245,158,11,0.05)',
  },
  resteLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
    lineHeight: 24,
  },
  resteLabelAmount: {
    fontWeight: '800',
    fontSize: 17,
  },
  resteSubline: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  addExpenseBtn: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addExpenseBtnText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },

  // Priorité n°1
  priorityCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.primary,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  priorityTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  priorityEmoji: { fontSize: 22 },
  priorityLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryLight,
    letterSpacing: 1.5,
  },
  priorityTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 24,
    marginBottom: 6,
  },
  prioritySub: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  priorityCta: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  priorityCtaText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },

  // Checklist premier mois
  checklistCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  checklistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  checklistTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  checklistProgress: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  progressBarTrack: {
    height: 4,
    backgroundColor: colors.surface,
    borderRadius: 2,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  checklistNext: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginBottom: 6,
  },
  checklistCta: { fontSize: 13, fontWeight: '700', color: colors.primaryLight },

  // Le Parrain
  parrainCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  parrainEmoji: { fontSize: 28 },
  parrainTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 4 },
  parrainSub: { fontSize: 13, color: colors.textMuted, lineHeight: 18, marginBottom: 8 },
  parrainCta: { fontSize: 13, fontWeight: '700', color: colors.primaryLight },
});
