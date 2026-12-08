import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../theme';

// Liste « à la iOS » : une carte arrondie, des lignes séparées par un trait fin,
// chaque ligne = icône dans un rond teinté, titre, détail, chevron.
// C'est le même dessin que la liste de l'Accueil : un seul style pour toute l'app.

export type NomIcone = React.ComponentProps<typeof Ionicons>['name'];

export interface LigneListe {
  key: string;
  icon: NomIcone;
  teinte: string;
  titre: string;
  detail?: string;
  meta?: string;
  onPress: () => void;
}

export default function ListeGroupee({ lignes }: { lignes: LigneListe[] }) {
  if (lignes.length === 0) return null;
  return (
    <View style={styles.liste}>
      {lignes.map((l, i) => (
        <TouchableOpacity
          role="button"
          key={l.key}
          style={[styles.ligne, i > 0 && styles.ligneSeparee]}
          onPress={l.onPress}
          activeOpacity={0.7}
          aria-label={[l.titre, l.detail, l.meta].filter(Boolean).join('. ')}
        >
          {/* DA V4.1 : plus d'arc-en-ciel. Toutes les icônes en violet, l'or est réservé à l'argent. */}
          <View style={styles.icone} aria-hidden>
            <Ionicons name={l.icon} size={20} color={colors.primaryLight} />
          </View>
          <View style={styles.textes}>
            <Text style={styles.titre}>{l.titre}</Text>
            {!!l.detail && <Text style={styles.detail}>{l.detail}</Text>}
            {!!l.meta && <Text style={styles.meta}>{l.meta}</Text>}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} aria-hidden />
        </TouchableOpacity>
      ))}
    </View>
  );
}

// En-tête de section discret, au-dessus d'une ListeGroupee.
export function TitreSection({ children }: { children: string }) {
  return <Text style={styles.section} role="heading">{children}</Text>;
}

// Icônes et teintes par catégorie, partagées par les guides et les courriers.
export const ICONES_CATEGORIES: Record<string, { icon: NomIcone; teinte: string }> = {
  impots:         { icon: 'business-outline',      teinte: '#60A5FA' },
  logement:       { icon: 'home-outline',          teinte: '#34D399' },
  budget:         { icon: 'wallet-outline',        teinte: '#FBBF24' },
  travail:        { icon: 'briefcase-outline',     teinte: '#F472B6' },
  emploi:         { icon: 'briefcase-outline',     teinte: '#F472B6' },
  sante:          { icon: 'medkit-outline',        teinte: '#F87171' },
  admin:          { icon: 'document-text-outline', teinte: '#A78BFA' },
  investissement: { icon: 'trending-up-outline',   teinte: '#2DD4BF' },
  resiliation:    { icon: 'cut-outline',           teinte: '#FB923C' },
  banque:         { icon: 'card-outline',          teinte: '#60A5FA' },
};

export const iconeCategorie = (cat: string) =>
  ICONES_CATEGORIES[cat] ?? { icon: 'ellipse-outline' as NomIcone, teinte: colors.primaryLight };

const styles = StyleSheet.create({
  liste: {
    backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden',
  },
  ligne: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: spacing.md, paddingVertical: 12, minHeight: 68,
  },
  ligneSeparee: { borderTopWidth: 1, borderTopColor: colors.border },
  icone: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(124,58,237,0.14)' },
  textes: { flex: 1 },
  titre: { fontSize: 15, fontWeight: '600', color: colors.text },
  detail: { fontSize: 13, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
  meta: { fontSize: 12, color: colors.primaryLight, marginTop: 4, fontWeight: '600' },
  section: {
    fontFamily: fonts.displayBold, fontSize: 19, color: colors.text,
    marginTop: spacing.lg, marginBottom: 10, marginLeft: 2,
  },
});
