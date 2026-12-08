/**
 * Les briques de la DA KichtApp (voir docs/design.md).
 * Tout écran se monte avec elles : même rayon, même typo, même rythme.
 * Rien de décoratif : un gros titre, des cartes sobres, un seul bouton fort.
 */
import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, TextInputProps,
  ViewStyle, StyleProp, TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '../theme';

type IconName = keyof typeof Ionicons.glyphMap;

/** Gros titre d'écran (Bricolage) + chapeau facultatif. */
export function GrosTitre({ children, chapeau, style }: { children: React.ReactNode; chapeau?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginBottom: 20 }, style]}>
      <Text style={ui.grosTitre} role="heading">{children}</Text>
      {chapeau ? <Text style={ui.chapeau}>{chapeau}</Text> : null}
    </View>
  );
}

/** Titre de section : Bricolage 19, jamais en majuscules. */
export function TitreSection({ children, action, onAction, style }: { children: React.ReactNode; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[ui.titreSectionLigne, style]}>
      <Text style={ui.titreSection} role="heading">{children}</Text>
      {action && onAction ? (
        <TouchableOpacity onPress={onAction} role="button" hitSlop={10}>
          <Text style={ui.titreSectionAction}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

/** Carte : fond card, bordure fine, rayon 24. `ton` teinte la bordure. */
export function Carte({ children, style, ton, onPress, label }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; ton?: 'or' | 'violet' | 'rouge'; onPress?: () => void; label?: string;
}) {
  const bord = ton === 'or' ? 'rgba(251,191,36,0.38)' : ton === 'violet' ? 'rgba(139,92,246,0.42)' : ton === 'rouge' ? 'rgba(239,68,68,0.38)' : colors.border;
  const s = [ui.carte, { borderColor: bord }, style];
  if (onPress) return <TouchableOpacity style={s} onPress={onPress} activeOpacity={0.85} role="button" aria-label={label}>{children}</TouchableOpacity>;
  return <View style={s}>{children}</View>;
}

/** Icône au trait dans un rond teinté. */
export function IconeRonde({ name, ton = 'violet', taille = 40 }: { name: IconName; ton?: 'violet' | 'or' | 'vert' | 'rouge' | 'gris'; taille?: number }) {
  const t = {
    violet: ['rgba(124,58,237,0.16)', colors.primaryLight],
    or: [colors.goldBg, colors.goldText],
    vert: [colors.successBg, colors.success],
    rouge: [colors.dangerBg, colors.dangerText],
    gris: ['rgba(255,255,255,0.06)', colors.textSecondary],
  }[ton];
  return (
    <View style={{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: t[0], alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={Math.round(taille * 0.48)} color={t[1]} />
    </View>
  );
}

/** Ligne de liste : icône ronde, titre, sous-titre, chevron (ou élément à droite). */
export function Ligne({ icone, ton, titre, sous, droite, onPress, style, label }: {
  icone?: IconName; ton?: 'violet' | 'or' | 'vert' | 'rouge' | 'gris'; titre: string; sous?: string;
  droite?: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string;
}) {
  const contenu = (
    <>
      {icone ? <IconeRonde name={icone} ton={ton} taille={38} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={ui.ligneTitre}>{titre}</Text>
        {sous ? <Text style={ui.ligneSous}>{sous}</Text> : null}
      </View>
      {droite ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textMuted} /> : null)}
    </>
  );
  if (onPress) return <TouchableOpacity style={[ui.ligne, style]} onPress={onPress} activeOpacity={0.8} role="button" aria-label={label ?? titre}>{contenu}</TouchableOpacity>;
  return <View style={[ui.ligne, style]}>{contenu}</View>;
}

/** Groupe de lignes dans une seule carte, séparées par un filet. */
export function Groupe({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[ui.groupe, style]}>
      {items.map((c, i) => (
        <View key={i} style={i > 0 ? ui.groupeFilet : undefined}>{c}</View>
      ))}
    </View>
  );
}

/** Bouton : `or` = de l'argent en jeu, `violet` = action principale, `discret` = secondaire. */
export function Bouton({ titre, onPress, ton = 'violet', icone, disabled, style, label }: {
  titre: string; onPress: () => void; ton?: 'violet' | 'or' | 'discret' | 'danger'; icone?: IconName;
  disabled?: boolean; style?: StyleProp<ViewStyle>; label?: string;
}) {
  const fond = ton === 'or' ? colors.gold : ton === 'violet' ? colors.primary : ton === 'danger' ? colors.dangerBg : colors.cardLight;
  const texte = ton === 'or' ? colors.onGold : ton === 'danger' ? colors.dangerText : colors.white;
  return (
    <TouchableOpacity
      style={[ui.bouton, { backgroundColor: fond, opacity: disabled ? 0.45 : 1 }, ton === 'discret' && ui.boutonDiscret, style]}
      onPress={onPress} disabled={disabled} activeOpacity={0.85} role="button" aria-label={label ?? titre} aria-disabled={disabled}
    >
      {icone ? <Ionicons name={icone} size={18} color={texte} /> : null}
      <Text style={[ui.boutonTexte, { color: texte }]}>{titre}</Text>
    </TouchableOpacity>
  );
}

/** Pastille d'état. */
export function Pastille({ texte, ton = 'gris', icone }: { texte: string; ton?: 'or' | 'violet' | 'vert' | 'rouge' | 'gris'; icone?: IconName }) {
  const t = {
    or: [colors.goldBg, colors.goldText],
    violet: ['rgba(124,58,237,0.22)', '#C4B5FD'],
    vert: [colors.successBg, colors.success],
    rouge: [colors.dangerBg, colors.dangerText],
    gris: ['rgba(255,255,255,0.07)', colors.textSecondary],
  }[ton];
  return (
    <View style={[ui.pastille, { backgroundColor: t[0] }]}>
      {icone ? <Ionicons name={icone} size={12} color={t[1]} /> : null}
      <Text style={[ui.pastilleTexte, { color: t[1] }]}>{texte}</Text>
    </View>
  );
}

/** Choix sélectionnable (pastille large) : remplace les listes de boutons gris. */
export function Choix({ titre, sous, icone, actif, onPress, style }: {
  titre: string; sous?: string; icone?: IconName; actif: boolean; onPress: () => void; style?: StyleProp<ViewStyle>;
}) {
  return (
    <TouchableOpacity
      style={[ui.choix, actif && ui.choixActif, style]}
      onPress={onPress} activeOpacity={0.8} role="radio" aria-checked={actif} aria-label={titre}
    >
      {icone ? <Ionicons name={icone} size={20} color={actif ? colors.white : colors.primaryLight} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[ui.choixTitre, actif && { color: colors.white }]}>{titre}</Text>
        {sous ? <Text style={[ui.choixSous, actif && { color: '#E9DDFF' }]}>{sous}</Text> : null}
      </View>
      <View style={[ui.radio, actif && ui.radioActif]}>
        {actif ? <Ionicons name="checkmark" size={13} color={colors.primary} /> : null}
      </View>
    </TouchableOpacity>
  );
}

/** Champ de saisie : grand, arrondi, étiquette au-dessus. */
export function Champ({ etiquette, style, ...props }: TextInputProps & { etiquette?: string; style?: StyleProp<TextStyle> }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {etiquette ? <Text style={ui.etiquette}>{etiquette}</Text> : null}
      <TextInput placeholderTextColor={colors.textMuted} style={[ui.champ, style]} {...props} />
    </View>
  );
}

/** Gros chiffre (Bricolage), avec unité plus petite en violet. */
export function GrosChiffre({ valeur, unite = '€', couleur = colors.text, taille = 44 }: { valeur: string; unite?: string; couleur?: string; taille?: number }) {
  return (
    <Text style={{ fontFamily: fonts.display, fontSize: taille, color: couleur, letterSpacing: -1 }} numberOfLines={1} adjustsFontSizeToFit>
      {valeur}
      {unite ? <Text style={{ fontFamily: fonts.display, fontSize: Math.round(taille * 0.62), color: colors.primaryLight }}> {unite}</Text> : null}
    </Text>
  );
}

export const ui = StyleSheet.create({
  grosTitre: { fontFamily: fonts.display, fontSize: 30, lineHeight: 35, color: colors.text, letterSpacing: -0.5 },
  chapeau: { fontSize: 15, color: colors.textSecondary, lineHeight: 22, marginTop: 6 },
  titreSectionLigne: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
  titreSection: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.text },
  titreSectionAction: { fontSize: 14, fontWeight: '600', color: colors.primaryLight },
  carte: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, padding: 18 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, minHeight: 60 },
  ligneTitre: { fontSize: 15, fontWeight: '700', color: colors.text },
  ligneSous: { fontSize: 13, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
  groupe: { backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  groupeFilet: { borderTopWidth: 1, borderTopColor: colors.border, marginLeft: 66 },
  bouton: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 16, paddingVertical: 15, paddingHorizontal: 18 },
  boutonDiscret: { borderWidth: 1, borderColor: colors.border },
  boutonTexte: { fontWeight: '800', fontSize: 16 },
  pastille: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, alignSelf: 'flex-start' },
  pastilleTexte: { fontSize: 12, fontWeight: '700' },
  choix: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card,
    borderRadius: 18, borderWidth: 1, borderColor: colors.border, paddingVertical: 14, paddingHorizontal: 16, marginBottom: 8,
  },
  choixActif: { backgroundColor: colors.primary, borderColor: colors.primary },
  choixTitre: { fontSize: 15, fontWeight: '700', color: colors.text },
  choixSous: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  radioActif: { backgroundColor: colors.white, borderColor: colors.white },
  etiquette: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 8 },
  champ: {
    backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 16, paddingVertical: 15, fontSize: 16, color: colors.text,
  },
});
