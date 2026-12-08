import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Transaction } from '../types';
import { colors } from '../theme';
import { TitreSection } from './ui';

interface Props {
  transactions: Transaction[];
}

/** Une icône au trait par catégorie (dépenses et revenus). */
export const ICONE_CATEGORIE: Record<string, keyof typeof Ionicons.glyphMap> = {
  Loyer: 'home-outline',
  Courses: 'cart-outline',
  Transport: 'bus-outline',
  Sorties: 'pizza-outline',
  Abonnements: 'phone-portrait-outline',
  'Électricité': 'flash-outline',
  'Santé': 'medkit-outline',
  Salaire: 'cash-outline',
  Autres: 'ellipsis-horizontal',
};

/**
 * « Où part ton argent » : une ligne par catégorie, une barre violette.
 * Plus d'arc-en-ciel : une seule couleur, la longueur suffit à comparer.
 */
export default function CategoryChart({ transactions }: Props) {
  // transactions déjà filtrées par mois par le parent
  const depenses = transactions.filter((t) => t.type === 'Dépense');

  const byCategory: Record<string, number> = {};
  depenses.forEach((t) => {
    byCategory[t.category] = (byCategory[t.category] ?? 0) + t.amount;
  });

  const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  const max = entries[0]?.[1] ?? 0;

  if (entries.length === 0) return null;

  return (
    <View>
      <TitreSection>Où part ton argent</TitreSection>
      <View style={styles.carte}>
        {entries.map(([cat, amount], i) => (
          <View key={cat} style={[styles.ligne, i > 0 && { marginTop: 14 }]}>
            <View style={styles.rond}>
              <Ionicons name={ICONE_CATEGORIE[cat] ?? 'ellipsis-horizontal'} size={16} color={colors.primaryLight} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.haut}>
                <Text style={styles.nom}>{cat}</Text>
                <Text style={styles.montant}>
                  {amount.toFixed(0)} €<Text style={styles.pct}>  {Math.round((amount / total) * 100)} %</Text>
                </Text>
              </View>
              <View style={styles.piste}>
                <View style={[styles.remplissage, { width: `${(amount / max) * 100}%`, opacity: i === 0 ? 1 : 0.55 }]} />
              </View>
            </View>
          </View>
        ))}
        {entries.length === 1 && (
          <Text style={styles.note}>Ajoute tes autres dépenses pour voir où part vraiment ton argent.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: 18 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rond: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(124,58,237,0.14)', alignItems: 'center', justifyContent: 'center' },
  haut: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 },
  nom: { fontSize: 14, fontWeight: '700', color: colors.text },
  montant: { fontSize: 14, fontWeight: '700', color: colors.text },
  pct: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  piste: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  remplissage: { height: '100%', borderRadius: 3, backgroundColor: '#8B5CF6' },
  note: { fontSize: 13, color: colors.textMuted, marginTop: 14, lineHeight: 18 },
});
