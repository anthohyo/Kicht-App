import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Easing, AccessibilityInfo } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, UserProfile, Transaction, ChecklistItem } from '../types';
import { loadProfile, loadTransactions, loadChecklist, saveChecklist } from '../utils/storage';
import { etatBudget } from '../data/budgetEtat';
import { getChecklistItems } from '../data/checklistItems';
import { colors, fonts, spacing } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import { simulerAides, decomposerTotal, formatEuros } from '../data/aidesData';
import { vibreLeger, vibreSucces } from '../utils/vibre';
import { programmerSuiviAPL } from '../utils/notifications';
import Logo from '../components/Logo';
import { MARCHES_ARGENT, MARCHE_DE_L_AIDE, AIDE_MARCHE, libelleMarche, montantDemande } from '../data/marches';
import Victoire from '../components/Victoire';
import { introFinie, surFinIntro } from '../utils/intro';

/**
 * Accueil « V4.1 » (maquettes de décembre 2026) : trois éléments, beaucoup d'air.
 *   1. Ta tirelire : la somme presque sûre, en grand, avec son statut.
 *   2. Ton départ : les marches, la prochaine démarche et un seul bouton.
 *   3. Une échéance, si elle existe.
 * Le détail (liste des aides, escalier complet) vit dans les onglets.
 */

function prochainQuinzeMai(maintenant: Date): Date {
  const cette = new Date(maintenant.getFullYear(), 4, 15);
  return maintenant <= cette ? cette : new Date(maintenant.getFullYear() + 1, 4, 15);
}

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [intro, setIntro] = useState(!introFinie());
  const [mouvementReduit, setMouvementReduit] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      Promise.all([loadProfile(), loadTransactions(), loadChecklist()]).then(([p, txs, cl]) => {
        setProfile(p);
        setTransactions(txs);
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

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setMouvementReduit); }, []);
  useEffect(() => surFinIntro(() => setIntro(false)), []);

  // ── Calculs ──
  const maintenant = new Date();
  const budget = etatBudget(profile, transactions);
  const aides = profile ? simulerAides(profile) : [];
  const detail = decomposerTotal(aides, profile?.claimedAids ?? []);
  // Le chiffre en grand : seulement ce qui est presque sûr. Le « à vérifier »
  // n'est pas compté (retour des tests : un gros total fait croire qu'on l'a déjà).
  const sur = detail.probable > 0;
  // Rien de probable → pas de chiffre en grand du tout (retour ChatGPT + Gemini,
  // déc. 2026) : le « à vérifier » passe en lien discret, jamais en héros.
  const montant = detail.probable;
  const mensuel = Math.round(montant / 12 / 10) * 10;
  const probables = aides.filter((a) => a.eligible === 'oui' && !(profile?.claimedAids ?? []).includes(a.id) && (a.montantMensuelMax ?? 0) > 0);
  // « APL (Aide au logement) » → « APL » : la ligne doit tenir sous le chiffre.
  const nomCourt = (nom: string) => nom.replace(/\s*\(.*?\)/g, '');
  const sousTitre = sur && probables.length === 1
    ? `${nomCourt(probables[0].name)} · ≈ ${formatEuros(mensuel)} €/mois`
    : `${sur ? `${probables.length} aides` : 'À vérifier'} · ≈ ${formatEuros(mensuel)} €/mois`;

  const moisSerre = (budget.serre || budget.depasse) && budget.revenus > 0;
  const total = checklist.length;
  const faites = checklist.filter((c) => c.checked).length;
  const prochaine = checklist.find((c) => !c.checked) ?? null;
  const rapporte = !!prochaine && MARCHES_ARGENT.includes(prochaine.id);
  const victoire = total > 0 && !prochaine;
  // Demande faite pour toutes les aides probables → la pastille passe à « demande envoyée ».
  const envoyee = sur && probables.length > 0 && probables.every((a) =>
    checklist.some((c) => c.id === MARCHE_DE_L_AIDE[a.id] && c.checked));
  const pastille = envoyee
    ? { texte: 'demande envoyée', icone: 'arrow-forward' as const, fond: 'rgba(124,58,237,0.22)', couleur: '#C4B5FD' }
    : sur
      ? { texte: 'à demander', icone: 'arrow-down' as const, fond: colors.goldBg, couleur: colors.goldText }
      : { texte: 'à vérifier', icone: 'help' as const, fond: 'rgba(255,255,255,0.07)', couleur: colors.textSecondary };

  const etudiant = profile?.status === 'etudiant' && profile?.schoolType !== 'prive_non_reconnu';
  const bourseFaite = checklist.some((c) => c.id === 'crous' && c.checked) || (profile?.claimedAids ?? []).includes('bourse');
  const quinzeMai = prochainQuinzeMai(maintenant);
  const joursBourse = Math.ceil((quinzeMai.getTime() - maintenant.getTime()) / 86400000);

  const prenom = profile?.firstName
    ? profile.firstName.charAt(0).toUpperCase() + profile.firstName.slice(1)
    : null;

  // ── Le chiffre qui défile ──
  const [affiche, setAffiche] = useState(0);
  const compteur = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (intro || montant <= 0) return;
    if (mouvementReduit) { setAffiche(montant); return; }
    const id = compteur.addListener(({ value }) => setAffiche(value));
    compteur.setValue(0);
    Animated.timing(compteur, { toValue: montant, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => compteur.removeListener(id);
  }, [intro, montant, mouvementReduit, compteur]);

  // ── La pièce qui tombe dans la tirelire, et la marche qui se remplit ──
  const piece = useRef(new Animated.Value(0)).current;
  const [pieceVisible, setPieceVisible] = useState(false);
  const rebond = useRef(new Animated.Value(1)).current;
  const [derniereCochee, setDerniereCochee] = useState<number | null>(null);
  const pop = useRef(new Animated.Value(1)).current;

  const faireTomberLaPiece = () => {
    if (mouvementReduit) return;
    setPieceVisible(true);
    piece.setValue(0);
    Animated.sequence([
      Animated.timing(piece, { toValue: 1, duration: 700, easing: Easing.bounce, useNativeDriver: true }),
      Animated.timing(rebond, { toValue: 1.06, duration: 140, useNativeDriver: true }),
      Animated.timing(rebond, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start(() => setPieceVisible(false));
  };

  const cocher = () => {
    if (!prochaine) return;
    const index = checklist.findIndex((c) => c.id === prochaine.id);
    const maj = checklist.map((c) => (c.id === prochaine.id ? { ...c, checked: true } : c));
    setChecklist(maj);
    saveChecklist(maj);
    setDerniereCochee(index);
    if (!mouvementReduit) {
      pop.setValue(0.6);
      Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }).start();
    }
    if (rapporte) {
      vibreSucces();
      faireTomberLaPiece();
      if (prochaine.id === 'apl') programmerSuiviAPL().catch(() => {});
    } else {
      vibreLeger();
    }
  };

  const allerA = (ecran: string) => navigation.navigate('Main' as any, { screen: ecran } as any);
  const hauteurMax = 46;

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]}>

        {/* ── En-tête : logo, prénom, profil ── */}
        <View style={styles.entete}>
          <View style={styles.salut}>
            <Logo size={34} />
            <Text style={styles.salutTexte}>{prenom ? `Salut ${prenom}` : 'Salut'}</Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile' as any)}
            style={styles.profil}
            activeOpacity={0.7}
            role="button"
            aria-label="Mon profil"
          >
            <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* ── 1. Ta tirelire ── */}
        {montant > 0 ? (
          <View style={styles.tirelire}>
            <Text style={styles.tirelireLabel}>Ta tirelire, sur un an</Text>
            <Animated.Text
              style={[styles.tirelireMontant, { transform: [{ scale: rebond }] }]}
              maxFontSizeMultiplier={1.3}
              adjustsFontSizeToFit
              numberOfLines={1}
              aria-label={`${formatEuros(montant)} euros par an, ${pastille.texte}`}
            >
              {formatEuros(affiche)}<Text style={styles.tirelireEuro}> €</Text>
            </Animated.Text>
            <Text style={styles.tirelireSous}>{sousTitre}</Text>
            <View style={styles.tirelireLigne}>
              <View style={[styles.pastille, { backgroundColor: pastille.fond }]}>
                <Ionicons name={pastille.icone} size={13} color={pastille.couleur} />
                <Text style={[styles.pastilleTexte, { color: pastille.couleur }]}>{pastille.texte}</Text>
              </View>
              <TouchableOpacity onPress={() => allerA('Aides')} role="button" hitSlop={10}>
                <Text style={styles.lienDetail}>voir le détail</Text>
              </TouchableOpacity>
            </View>
            {pieceVisible && (
              <Animated.View
                pointerEvents="none"
                style={[styles.piece, {
                  opacity: piece.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                  transform: [{ translateY: piece.interpolate({ inputRange: [0, 1], outputRange: [-90, 40] }) }],
                }]}
              />
            )}
          </View>
        ) : (
          <TouchableOpacity style={styles.decouvrir} onPress={() => allerA('Aides')} role="button" activeOpacity={0.85}>
            {detail.aVerifier > 0 ? (
              <>
                <Text style={styles.decouvrirTitre}>Des aides à vérifier</Text>
                <Text style={styles.decouvrirSous}>Rien de sûr pour l'instant, mais des pistes. On les regarde une par une ?</Text>
                <Text style={styles.decouvrirLien}>Jusqu'à {formatEuros(detail.aVerifier)} € par an à vérifier ›</Text>
              </>
            ) : (
              <>
                <Text style={styles.decouvrirTitre}>Découvre l'argent auquel tu as droit</Text>
                <Text style={styles.decouvrirSous}>APL, bourse, prime d'activité : 2 minutes.</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* ── 2. Ton départ (ou la victoire, une fois tout fait) ── */}
        {total > 0 && !prochaine ? (
          <View style={styles.depart}>
            <Victoire
              total={total}
              montant={montantDemande(aides, checklist.filter((c) => c.checked).map((c) => c.id), profile?.claimedAids ?? [])}
              celebrer={derniereCochee !== null}
              serre={moisSerre}
              onSuite={() => navigation.navigate('Budget')}
            />
          </View>
        ) : total > 0 && (
          <View style={styles.depart}>
            <TouchableOpacity onPress={() => allerA('MonParcours')} role="button" aria-label={`Ton départ, ${faites} marches sur ${total}. Voir tout l'escalier`} activeOpacity={0.8}>
              <View style={styles.departEntete}>
                <Text style={styles.departTitre}>
                  {profile?.housingType === 'futur' ? 'Avant d\'emménager' : 'Ton départ'}
                </Text>
                <Text style={styles.departCompte}>{faites} / {total} marches ›</Text>
              </View>
              <View style={styles.barres}>
                {checklist.map((c, i) => {
                  const h = 12 + Math.round((i / Math.max(1, total - 1)) * (hauteurMax - 12));
                  const fond = c.checked ? '#8B5CF6' : c.id === prochaine?.id ? 'rgba(251,191,36,0.6)' : 'rgba(255,255,255,0.08)';
                  return (
                    <Animated.View
                      key={c.id}
                      style={[styles.barre, { height: h, backgroundColor: fond }, i === derniereCochee && { transform: [{ scale: pop }] }]}
                    />
                  );
                })}
              </View>
            </TouchableOpacity>
            {prochaine ? (
              <>
                <Text style={styles.prochaineLabel}>Ta prochaine marche</Text>
                <Text style={styles.prochaineTitre}>{libelleMarche(prochaine.label)}</Text>
                {AIDE_MARCHE[prochaine.id] && <Text style={styles.prochaineAide}>{AIDE_MARCHE[prochaine.id]}</Text>}
                <TouchableOpacity
                  role="button"
                  style={[styles.bouton, rapporte ? styles.boutonOr : styles.boutonViolet]}
                  onPress={cocher}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.boutonTexte, { color: rapporte ? colors.onGold : colors.white }]}>
                    {rapporte ? 'J\'ai envoyé ma demande' : 'C\'est fait'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        )}

        {/* ── 3. Une échéance, ou une alerte si le mois est dans le rouge ── */}
        {/* Victoire + mois serré : la carte de victoire porte déjà le message. */}
        {moisSerre && victoire ? null : moisSerre ? (
          <TouchableOpacity style={[styles.ligneEcheance, { borderColor: 'rgba(239,68,68,0.35)' }]} onPress={() => navigation.navigate('Budget')} role="button" activeOpacity={0.8}>
            <View style={[styles.iconeEcheance, { backgroundColor: colors.dangerBg }]}>
              <Ionicons name="wallet-outline" size={20} color={colors.dangerText} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.echeanceTitre}>Ton mois est serré</Text>
              <Text style={styles.echeanceSous}>Il te reste {budget.reste} €. On regarde ensemble ?</Text>
            </View>
          </TouchableOpacity>
        ) : etudiant && !bourseFaite ? (
          <TouchableOpacity style={styles.ligneEcheance} onPress={() => allerA('Aides')} role="button" activeOpacity={0.8}>
            <View style={styles.iconeEcheance}>
              <Ionicons name="calendar-outline" size={20} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.echeanceTitre}>Bourse CROUS</Text>
              <Text style={styles.echeanceSous}>Dossier avant le 15 mai</Text>
            </View>
            <Text style={styles.echeanceJours}>J-{joursBourse}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.ligneEcheance} onPress={() => navigation.navigate('Agenda')} role="button" activeOpacity={0.8}>
            <View style={styles.iconeEcheance}>
              <Ionicons name="calendar-outline" size={20} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.echeanceTitre}>Mes échéances</Text>
              <Text style={styles.echeanceSous}>Loyer, dossiers, dates limites</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}

        {/* ── Le reste, discret, sous la ligne de flottaison ── */}
        <View style={styles.raccourcis}>
          {[
            { titre: 'Mon mois', icone: 'wallet-outline' as const, onPress: () => navigation.navigate('Budget') },
            { titre: 'Échéances', icone: 'calendar-outline' as const, onPress: () => navigation.navigate('Agenda') },
            { titre: 'Explorer', icone: 'grid-outline' as const, onPress: () => navigation.navigate('Explorer') },
          ].map((r) => (
            <TouchableOpacity key={r.titre} style={styles.raccourci} onPress={r.onPress} role="button" activeOpacity={0.7}>
              <Ionicons name={r.icone} size={18} color={colors.primaryLight} />
              <Text style={styles.raccourciTexte}>{r.titre}</Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 48 },

  entete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  salut: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  salutTexte: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text },
  profil: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center' },

  tirelire: { alignItems: 'center', marginTop: 40 },
  tirelireLabel: { fontSize: 14, color: colors.textSecondary },
  tirelireMontant: { fontFamily: fonts.display, fontSize: 64, color: colors.text, letterSpacing: -2, marginTop: 4, fontVariant: ['tabular-nums'] },
  tirelireEuro: { fontSize: 34, color: colors.primaryLight },
  tirelireSous: { fontSize: 14, color: '#C9C3DB', marginTop: 6 },
  tirelireLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  pastille: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  pastilleTexte: { fontSize: 13, fontWeight: '700' },
  lienDetail: { fontSize: 13, color: colors.textSecondary, textDecorationLine: 'underline' },
  piece: { position: 'absolute', top: 40, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gold, borderWidth: 3, borderColor: colors.goldDark },

  decouvrir: { marginTop: 32, padding: spacing.lg, borderRadius: 26, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  decouvrirTitre: { fontFamily: fonts.displayBold, fontSize: 21, color: colors.text },
  decouvrirSous: { fontSize: 14, color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
  decouvrirLien: { fontSize: 14, color: colors.primaryLight, fontWeight: '700', marginTop: 12 },

  depart: { marginTop: 36, padding: 20, borderRadius: 26, backgroundColor: '#17162A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  departEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  departTitre: { fontSize: 13, fontWeight: '700', color: colors.primaryLight },
  departCompte: { fontSize: 13, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  barres: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 46, marginTop: 14 },
  barre: { flex: 1, borderRadius: 5 },
  prochaineLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 18 },
  prochaineTitre: { fontFamily: fonts.displayBold, fontSize: 21, lineHeight: 26, color: colors.text, marginTop: 4 },
  prochaineAide: { fontSize: 13, color: colors.textSecondary, marginTop: 6, lineHeight: 18 },
  bouton: { marginTop: 16, minHeight: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  boutonOr: { backgroundColor: colors.gold },
  boutonViolet: { backgroundColor: colors.primary },
  boutonTexte: { fontSize: 16, fontWeight: '700' },

  ligneEcheance: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  iconeEcheance: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.goldBg, alignItems: 'center', justifyContent: 'center' },
  echeanceTitre: { fontSize: 15, fontWeight: '600', color: colors.text },
  echeanceSous: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  echeanceJours: { fontFamily: fonts.displayBold, fontSize: 15, color: colors.goldText },

  raccourcis: { flexDirection: 'row', gap: 8, marginTop: 28 },
  raccourci: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.border },
  raccourciTexte: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
});
