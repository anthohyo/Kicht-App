import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChecklistItem, RootStackParamList } from '../types';
import { getChecklistItems } from '../data/checklistItems';
import { saveChecklist, loadChecklist, loadProfile } from '../utils/storage';
import ChecklistItemRow from '../components/ChecklistItemRow';
import { colors, radius, spacing } from '../theme';

export default function ChecklistScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [items, setItems] = useState<ChecklistItem[]>([]);

  useEffect(() => {
    Promise.all([loadChecklist(), loadProfile()]).then(([saved, profile]) => {
      // La liste sauvegardée prime — elle porte la progression de l'utilisateur.
      setItems(saved && saved.length > 0 ? saved : getChecklistItems(profile));
    });
  }, []);

  useEffect(() => {
    // Ne jamais écraser la liste sauvegardée par le tableau vide du premier rendu.
    if (items.length > 0) saveChecklist(items);
  }, [items]);

  const handleToggle = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const doneCount = items.filter((i) => i.checked).length;

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ChecklistItemRow item={item} onToggle={handleToggle} />
        )}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Mon départ, étape par étape</Text>
            <Text style={styles.headerSub}>Tout ce que tu dois faire, dans l'ordre. Coche au fur et à mesure.</Text>
            <Text style={styles.headerSub}>
              {doneCount} / {items.length} étapes complétées
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${items.length > 0 ? (doneCount / items.length) * 100 : 0}%` },
                ]}
              />
            </View>
            <TouchableOpacity role="button" style={styles.lien} onPress={() => navigation.navigate('Agenda')} activeOpacity={0.8}>
              <Text style={styles.lienText}>📅 Mes échéances et dates limites →</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  list: {
    padding: spacing.md,
    paddingBottom: 32,
  },
  header: {
    marginBottom: spacing.md,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  headerSub: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 10,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    marginBottom: spacing.sm,
  },
  lien: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.sm,
  },
  lienText: { fontSize: 15, fontWeight: '600', color: colors.primaryLight },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 3,
  },
});
