import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { allGuides, GUIDE_CATEGORIES } from '../data/guides';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing, fonts } from '../theme';
import ListeGroupee, { iconeCategorie } from '../components/ListeGroupee';

type CategoryKey = keyof typeof GUIDE_CATEGORIES;
const ALL_CATEGORIES: (CategoryKey | 'all')[] = ['all', 'impots', 'logement', 'budget', 'travail', 'sante', 'admin', 'investissement'];

export default function GuidesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [filter, setFilter] = useState<CategoryKey | 'all'>('all');
  const [search, setSearch] = useState('');

  const filtered = allGuides
    .filter((g) => filter === 'all' || g.category === filter)
    .filter((g) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return g.title.toLowerCase().includes(q) || g.summary.toLowerCase().includes(q);
    });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Fiches pratiques</Text>
      <Text style={styles.subtitle}>
        Des guides pas-à-pas pour tes démarches du quotidien.
      </Text>

      {/* Barre de recherche */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={colors.textMuted} aria-hidden />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher une fiche"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
          aria-label="Rechercher une fiche"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {ALL_CATEGORIES.map((cat) => {
          const isActive = filter === cat;
          const label = cat === 'all' ? 'Tout' : GUIDE_CATEGORIES[cat].label;
          return (
            <TouchableOpacity role="radio" aria-checked={isActive}
              key={cat}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setFilter(cat)}
            >
              <Text style={[styles.filterText, isActive && styles.filterTextActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ListeGroupee
        lignes={filtered.map((guide) => ({
          key: guide.id,
          ...(({ icon, teinte }) => ({ icon, teinte }))(iconeCategorie(guide.category)),
          titre: guide.title,
          detail: guide.summary,
          meta: `${guide.steps.length} étapes`,
          onPress: () => navigation.navigate('GuideDetail', { guideId: guide.id }),
        }))}
      />
      {filtered.length === 0 && (
        <Text style={styles.vide}>Aucune fiche ne correspond. Essaie un autre mot.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingBottom: 40 },
  title: { fontSize: 24, fontFamily: fonts.display, color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.md },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, paddingHorizontal: 14, marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: colors.text },
  vide: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.lg },
  filterRow: { marginBottom: spacing.md },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 8, minHeight: 44, justifyContent: 'center', borderRadius: radius.full,
    backgroundColor: colors.card, marginRight: 8, borderWidth: 1, borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 13, color: colors.textSecondary },
  filterTextActive: { color: colors.white, fontWeight: '600' },
});
