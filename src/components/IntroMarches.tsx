import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

/**
 * L'intro au lancement (1,6 s) : les trois marches du logo montent, la pièce
 * tombe sur la plus haute, puis le mot « kichtapp » apparaît.
 * Un toucher n'importe où la passe. Si le téléphone demande de réduire les
 * animations, elle ne se joue pas du tout.
 */
export default function IntroMarches({ onFin }: { onFin: () => void }) {
  const marches = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const piece = useRef(new Animated.Value(0)).current;
  const mot = useRef(new Animated.Value(0)).current;
  const voile = useRef(new Animated.Value(1)).current;
  const fini = useRef(false);

  const terminer = () => {
    if (fini.current) return;
    fini.current = true;
    Animated.timing(voile, { toValue: 0, duration: 260, useNativeDriver: true }).start(() => onFin());
  };

  useEffect(() => {
    let annule = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduit) => {
      if (annule) return;
      if (reduit) { fini.current = true; onFin(); return; }
      Animated.sequence([
        Animated.stagger(110, marches.map((m) =>
          Animated.timing(m, { toValue: 1, duration: 380, easing: Easing.out(Easing.back(1.6)), useNativeDriver: false }))),
        Animated.timing(piece, { toValue: 1, duration: 650, easing: Easing.bounce, useNativeDriver: true }),
        Animated.timing(mot, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.delay(250),
      ]).start(() => { if (!annule) terminer(); });
    });
    return () => { annule = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hauteurs = [30, 54, 80];
  const couleurs = ['#7C3AED', '#8B5CF6', '#A78BFA'];

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.fond, { opacity: voile }]}>
      <Pressable style={styles.zone} onPress={terminer} aria-label="Passer l'intro" role="button">
        <View style={styles.dessin}>
          <Animated.View style={[styles.piece, {
            opacity: piece.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 1, 1] }),
            transform: [{ translateY: piece.interpolate({ inputRange: [0, 1], outputRange: [-120, 0] }) }],
          }]} />
          <View style={styles.marches}>
            {marches.map((m, i) => (
              <Animated.View key={i} style={[styles.marche, {
                backgroundColor: couleurs[i],
                height: m.interpolate({ inputRange: [0, 1], outputRange: [0, hauteurs[i]] }),
              }]} />
            ))}
          </View>
        </View>
        <Animated.Text style={[styles.mot, {
          opacity: mot,
          transform: [{ translateY: mot.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        }]}>
          kicht<Text style={{ color: colors.primaryLight }}>app</Text>
        </Animated.Text>
        <Text style={styles.passer}>Touche pour passer</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fond: { backgroundColor: colors.bg, zIndex: 50 },
  zone: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dessin: { width: 132, height: 112, justifyContent: 'flex-end' },
  marches: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  marche: { width: 40, borderRadius: 7 },
  piece: { position: 'absolute', right: 8, top: 8, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.gold },
  mot: { marginTop: 22, fontFamily: fonts.display, fontSize: 30, color: colors.text },
  passer: { position: 'absolute', bottom: 48, fontSize: 13, color: colors.textMuted },
});
