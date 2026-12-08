import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Animated, Easing, AccessibilityInfo } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ChecklistItem, RootStackParamList, UserProfile } from '../types';
import { getChecklistItems } from '../data/checklistItems';
import { saveChecklist, loadChecklist, loadProfile } from '../utils/storage';
import { MARCHES_ARGENT, AIDE_MARCHE, libelleMarche, montantDemande } from '../data/marches';
import { simulerAides, AideResult } from '../data/aidesData';
import Victoire from '../components/Victoire';
import { vibreLeger, vibreSucces } from '../utils/vibre';
import { programmerSuiviAPL } from '../utils/notifications';
import { colors, fonts, spacing } from '../theme';

/**
 * Escalier « V4.1 » : les marches en grand (elles montent à l'ouverture),
 * la marche du moment mise en avant, puis tout le chemin, dans l'ordre.
 * On peut cocher et décocher n'importe quelle marche.
 */
export default function ChecklistScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [mouvementReduit, setMouvementReduit] = useState(false);
  const [profil, setProfil] = useState<UserProfile | null>(null);
  const [aides, setAides] = useState<AideResult[]>([]);
  const [vientDeCocher, setVientDeCocher] = useState(false);
  const montee = useRef(new Animated.Value(0)).current;

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setMouvementReduit); }, []);

  // Relu à chaque visite : l'accueil coche aussi des marches.
  useFocusEffect(
    useCallback(() => {
      Promise.all([loadChecklist(), loadProfile()]).then(([saved, profile]) => {
        // La liste sauvegardée prime : elle porte la progression de l'utilisateur.
        setItems(saved && saved.length > 0 ? saved : getChecklistItems(profile));
        setProfil(profile);
        setAides(profile ? simulerAides(profile) : []);
        setVientDeCocher(false);
      });
    }, [])
  );

  // Les marches montent une à une à l'ouverture de l'écran.
  useFocusEffect(
    useCallback(() => {
      if (mouvementReduit) { montee.setValue(1); return; }
      montee.setValue(0);
      Animated.timing(montee, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    }, [mouvementReduit, montee])
  );

  const basculer = (id: string) => {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    const coche = !item.checked;
    const maj = items.map((i) => (i.id === id ? { ...i, checked: coche } : i));
    setItems(maj);
    saveChecklist(maj);
    setVientDeCocher(coche);
    if (coche && MARCHES_ARGENT.includes(id)) {
      vibreSucces();
      if (id === 'apl') programmerSuiviAPL().catch(() => {});
    } else {
      vibreLeger();
    }
  };

  const total = items.length;
  const faites = items.filter((i) => i.checked).length;
  const indexProchaine = items.findIndex((i) => !i.checked);
  const prochaine = indexProchaine >= 0 ? items[indexProchaine] : null;
  const rapporte = !!prochaine && MARCHES_ARGENT.includes(prochaine.id);
  const hauteurMax = 120;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* ── Les marches, en grand ── */}
      <View style={styles.tete}>
        <Text style={styles.compte}>
          <Text style={styles.compteFait}>{faites}</Text>
          <Text style={styles.compteTotal}> / {total} marches</Text>
        </Text>
        <Text style={styles.teteSous}>
          {faites === total && total > 0
            ? 'Toutes les marches sont faites.'
            : faites === 0 ? 'Une marche à la fois. On commence en bas.' : 'Continue, tu montes.'}
        </Text>
        <View style={styles.marches} aria-label={`${faites} marches faites sur ${total}`}>
          {items.map((item, i) => {
            const cible = 18 + (hauteurMax - 18) * ((i + 1) / Math.max(total, 1));
            const debut = (i / Math.max(total, 1)) * 0.5;
            const hauteur = montee.interpolate({
              inputRange: [debut, Math.min(debut + 0.5, 1)],
              outputRange: [6, cible],
              extrapolate: 'clamp',
            });
            const fond = item.checked ? '#8B5CF6' : i === indexProchaine ? colors.gold : 'rgba(255,255,255,0.08)';
            return <Animated.View key={item.id} style={[styles.marche, { height: hauteur, backgroundColor: fond }]} />;
          })}
        </View>
      </View>

      {/* ── Tout est fait : la victoire ── */}
      {!prochaine && total > 0 && (
        <View style={styles.ici}>
          <Victoire
            total={total}
            montant={montantDemande(aides, items.filter((i) => i.checked).map((i) => i.id), profil?.claimedAids ?? [])}
            celebrer={vientDeCocher}
            onSuite={() => navigation.navigate('Budget')}
          />
        </View>
      )}

      {/* ── Tu es ici ── */}
      {prochaine && (
        <View style={[styles.ici, rapporte && styles.iciOr]}>
          <Text style={[styles.iciLabel, rapporte && { color: colors.goldText }]}>
            Tu es ici · marche {indexProchaine + 1}
          </Text>
          <Text style={styles.iciTitre}>{libelleMarche(prochaine.label)}</Text>
          {AIDE_MARCHE[prochaine.id] && <Text style={styles.iciAide}>{AIDE_MARCHE[prochaine.id]}</Text>}
          <TouchableOpacity
            role="button"
            style={[styles.bouton, rapporte ? styles.boutonOr : styles.boutonViolet]}
            onPress={() => basculer(prochaine.id)}
            activeOpacity={0.85}
          >
            <Text style={[styles.boutonTexte, rapporte && { color: colors.onGold }]}>
              {rapporte ? "J'ai envoyé ma demande" : "C'est fait"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── Tout le chemin ── */}
      <Text style={styles.titreSection}>Tout le chemin</Text>
      <View>
        {items.map((item, i) => {
          const ici = i === indexProchaine;
          const argent = MARCHES_ARGENT.includes(item.id);
          const dernier = i === items.length - 1;
          return (
            <TouchableOpacity
              key={item.id}
              role="checkbox"
              aria-checked={item.checked}
              aria-label={item.label}
              style={styles.ligne}
              onPress={() => basculer(item.id)}
              activeOpacity={0.7}
            >
              <View style={styles.rail}>
                <View style={[
                  styles.pastille,
                  item.checked && styles.pastilleFaite,
                  ici && styles.pastilleIci,
                ]}>
                  {item.checked
                    ? <Ionicons name="checkmark" size={15} color={colors.white} />
                    : <Text style={[styles.pastilleNum, ici && { color: colors.onGold }]}>{i + 1}</Text>}
                </View>
                {!dernier && <View style={[styles.trait, item.checked && styles.traitFait]} />}
              </View>
              <View style={styles.ligneCorps}>
                <Text style={[styles.ligneTitre, item.checked && styles.ligneTitreFait]}>
                  {libelleMarche(item.label)}
                </Text>
                {argent && !item.checked && (
                  <View style={styles.tagArgent}>
                    <Ionicons name="arrow-down" size={11} color={colors.goldText} />
                    <Text style={styles.tagArgentTexte}>rapporte de l'argent</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity role="button" style={styles.lien} onPress={() => navigation.navigate('Agenda')} activeOpacity={0.8}>
        <Ionicons name="calendar-outline" size={18} color={colors.primaryLight} />
        <Text style={styles.lienTexte}>Mes échéances et dates limites</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: 40 },

  tete: { paddingTop: 6, marginBottom: 18 },
  compte: { marginBottom: 2 },
  compteFait: { fontFamily: fonts.display, fontSize: 52, color: colors.text, letterSpacing: -1.5 },
  compteTotal: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.textSecondary },
  teteSous: { fontSize: 14, color: colors.textSecondary, marginBottom: 18 },
  marches: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 120 },
  marche: { flex: 1, borderRadius: 7 },

  ici: {
    backgroundColor: colors.card, borderRadius: 24, padding: 18,
    borderWidth: 1, borderColor: 'rgba(139,92,246,0.4)',
  },
  iciOr: { borderColor: 'rgba(251,191,36,0.4)' },
  iciLabel: { fontSize: 13, fontWeight: '700', color: colors.primaryLight, marginBottom: 6 },
  iciTitre: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.text, lineHeight: 28 },
  iciAide: { fontSize: 14, color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
  bouton: { marginTop: 16, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  boutonOr: { backgroundColor: colors.gold },
  boutonViolet: { backgroundColor: colors.primary },
  boutonTexte: { color: colors.white, fontWeight: '800', fontSize: 16 },

  titreSection: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.text, marginTop: 28, marginBottom: 14 },

  ligne: { flexDirection: 'row', gap: 12, minHeight: 58 },
  rail: { alignItems: 'center', width: 30 },
  pastille: {
    width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card,
  },
  pastilleFaite: { backgroundColor: '#8B5CF6', borderColor: '#8B5CF6' },
  pastilleIci: { backgroundColor: colors.gold, borderColor: colors.gold },
  pastilleNum: { fontSize: 13, fontWeight: '800', color: colors.textSecondary },
  trait: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 3 },
  traitFait: { backgroundColor: '#8B5CF6' },
  ligneCorps: { flex: 1, paddingTop: 4, paddingBottom: 16 },
  ligneTitre: { fontSize: 15, fontWeight: '600', color: colors.text, lineHeight: 21 },
  ligneTitreFait: { color: colors.textMuted, textDecorationLine: 'line-through' },
  tagArgent: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    backgroundColor: colors.goldBg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, marginTop: 6,
  },
  tagArgentTexte: { fontSize: 11, fontWeight: '700', color: colors.goldText },

  lien: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52,
    paddingHorizontal: spacing.md, borderRadius: 18, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, marginTop: 12,
  },
  lienTexte: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
});
