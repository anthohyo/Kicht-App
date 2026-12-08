import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, AccessibilityInfo } from 'react-native';
import { colors, fonts } from '../theme';
import { formatEuros } from '../data/aidesData';
import { vibreSucces } from '../utils/vibre';

type Props = {
  total: number;
  /** Somme par an des aides demandées ou reçues (0 = on n'en parle pas). */
  montant?: number;
  /** Vient de cocher la dernière marche : on fête (vibration en plus). */
  celebrer?: boolean;
  /** Le mois est serré : on ne dit pas « le plus dur est derrière toi ». */
  serre?: boolean;
  onSuite?: () => void;
  libelleSuite?: string;
};

/**
 * L'état « 10 / 10 » : le moment le plus fort de l'app, pas une ligne de texte.
 * Les trois marches se remplissent, la pièce tombe en haut et rebondit,
 * puis le titre arrive. Sans animation si le téléphone les réduit.
 */
export default function Victoire({ total, montant = 0, celebrer = false, serre = false, onSuite, libelleSuite }: Props) {
  const [reduit, setReduit] = useState<boolean | null>(null);
  const marches = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  const piece = useRef(new Animated.Value(0)).current;
  const texte = useRef(new Animated.Value(0)).current;

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduit); }, []);

  useEffect(() => {
    if (reduit === null) return;
    if (reduit) {
      [...marches, piece, texte].forEach((v) => v.setValue(1));
      if (celebrer) vibreSucces();
      return;
    }
    Animated.sequence([
      Animated.stagger(110, marches.map((v) =>
        Animated.timing(v, { toValue: 1, duration: 320, easing: Easing.out(Easing.back(1.6)), useNativeDriver: false }))),
      Animated.timing(piece, { toValue: 1, duration: 700, easing: Easing.bounce, useNativeDriver: true }),
    ]).start(() => { if (celebrer) vibreSucces(); });
    Animated.timing(texte, { toValue: 1, duration: 420, delay: 900, useNativeDriver: true }).start();
  }, [reduit]);

  const hauteurs = [26, 46, 68];
  const yPiece = piece.interpolate({ inputRange: [0, 1], outputRange: [-90, 0] });

  return (
    <View style={styles.carte} accessible aria-label={`Bravo, les ${total} marches sont faites. Tu es installé·e.`}>
      <View style={styles.scene}>
        <View style={styles.marches}>
          {hauteurs.map((h, i) => (
            <Animated.View
              key={i}
              style={[styles.marche, {
                height: marches[i].interpolate({ inputRange: [0, 1], outputRange: [4, h] }),
                backgroundColor: ['#7C3AED', '#8B5CF6', '#A78BFA'][i],
              }]}
            />
          ))}
        </View>
        <Animated.View style={[styles.piece, { opacity: piece.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: yPiece }] }]}>
          <View style={styles.pieceCoeur} />
        </Animated.View>
      </View>

      <Animated.View style={{ opacity: texte, transform: [{ translateY: texte.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>
        <Text style={styles.surTitre}>{total} / {total} marches</Text>
        <Text style={styles.titre}>Tu es installé·e.</Text>
        <Text style={styles.sous}>
          {montant > 0 ? `${formatEuros(montant)} € d'aides demandées par an. ` : ''}
          {serre
            ? 'Tes papiers sont en ordre. Prochain défi : ton mois.'
            : 'Tes papiers sont en ordre. Le plus dur est derrière toi.'}
        </Text>
        {onSuite && (
          <TouchableOpacity role="button" style={styles.bouton} onPress={onSuite} activeOpacity={0.85}>
            <Text style={styles.boutonTexte}>{libelleSuite ?? (serre ? 'Regarder mon mois' : 'Passer à mon mois')}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { alignItems: 'center', paddingTop: 8 },
  scene: { width: 120, height: 104, justifyContent: 'flex-end', marginBottom: 14 },
  marches: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 68 },
  marche: { flex: 1, borderRadius: 8 },
  // La pièce se pose sur la plus haute marche (à droite).
  piece: {
    position: 'absolute', right: 6, bottom: 72, width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.gold, shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 0 },
  },
  pieceCoeur: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: 'rgba(26,18,6,0.35)' },
  surTitre: { fontSize: 13, fontWeight: '700', color: colors.goldText, textAlign: 'center' },
  titre: { fontFamily: fonts.display, fontSize: 30, color: colors.text, textAlign: 'center', marginTop: 4, letterSpacing: -0.5 },
  sous: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginTop: 6, paddingHorizontal: 8 },
  bouton: { marginTop: 18, backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 22, alignSelf: 'stretch', alignItems: 'center' },
  boutonTexte: { color: colors.white, fontWeight: '800', fontSize: 16 },
});
