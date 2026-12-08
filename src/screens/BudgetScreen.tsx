import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigation, NavigationProp, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../types';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { Transaction, UserProfile } from '../types';
import { saveTransactions, loadTransactions, loadProfile, saveProfile } from '../utils/storage';
import { trackAction } from '../utils/gamification';
import CategoryChart, { ICONE_CATEGORIE } from '../components/CategoryChart';
import { Carte, TitreSection, IconeRonde } from '../components/ui';
import { Ionicons } from '@expo/vector-icons';
import TransactionForm from '../components/TransactionForm';
import { colors, fonts, spacing } from '../theme';

// ─── Clé mensuelle type "2026-06" ──────────────────────────────────────────
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// ─── Map profil → catégories transactions ──────────────────────────────────
const EXPENSE_MAP: { key: keyof UserProfile['expenses']; label: string; category: Transaction['category'] }[] = [
  { key: 'loyer',        label: 'Loyer',            category: 'Loyer' },
  { key: 'abonnements',  label: 'Abonnements',      category: 'Abonnements' },
  { key: 'electricite',  label: 'Électricité / gaz', category: 'Électricité' },
  { key: 'courses',      label: 'Courses',          category: 'Courses' },
  { key: 'transport',    label: 'Transport',        category: 'Transport' },
  { key: 'sorties',      label: 'Sorties / loisirs', category: 'Sorties' },
];

// ─── Seed initial (premier lancement) ──────────────────────────────────────
function seedTransactions(profile: UserProfile): Transaction[] {
  const today = new Date().toISOString();
  const txs: Transaction[] = [];
  if (profile.monthlySalary > 0) {
    txs.push({ id: 'seed-salaire', amount: profile.monthlySalary, label: 'Salaire / revenus mensuels', type: 'Revenu', category: 'Salaire', date: today });
  }
  EXPENSE_MAP.forEach(({ key, label, category }) => {
    const amount = profile.expenses[key];
    // Emménagement à venir : le loyer saisi est un loyer VISÉ, pas une dépense
    // en cours. L'inscrire au budget ferait apparaître un découvert imaginaire
    // sur un logement que l'utilisateur n'a pas encore.
    if (key === 'loyer' && profile.housingType === 'futur') return;
    if (amount > 0) txs.push({ id: `seed-${key}`, amount, label, type: 'Dépense', category, date: today });
  });
  return txs;
}

// ─── Transactions récurrentes mensuelles ───────────────────────────────────
export function createMonthlyTransactions(profile: UserProfile, date: Date): Transaction[] {
  const mk = monthKey(date);
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
  const txs: Transaction[] = [];
  if (profile.monthlySalary > 0) {
    txs.push({ id: `recurrent-salaire-${mk}`, amount: profile.monthlySalary, label: 'Salaire / revenus mensuels', type: 'Revenu', category: 'Salaire', date: firstDay });
  }
  EXPENSE_MAP.forEach(({ key, label, category }) => {
    const amount = profile.expenses[key];
    if (amount > 0) txs.push({ id: `recurrent-${key}-${mk}`, amount, label, type: 'Dépense', category, date: firstDay });
  });
  return txs;
}

const SEEDED_MONTHS_KEY = '@kichtapp_seeded_months';

// ─── Le haut de l'écran : le reste à vivre, en grand ──────────────────────
function ResteAVivre({ transactions, isCurrentMonth }: { transactions: Transaction[]; isCurrentMonth: boolean }) {
  const income   = transactions.filter((t) => t.type === 'Revenu').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter((t) => t.type === 'Dépense').reduce((s, t) => s + t.amount, 0);
  const reste = income - expenses;

  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const joursRestants = lastDay - now.getDate() + 1;
  const parJour = isCurrentMonth && joursRestants > 0 && income > 0 ? Math.round(reste / joursRestants) : null;

  return (
    <View style={heroStyles.hero}>
      <Text style={heroStyles.label}>{income > 0 ? 'Il te reste' : 'Ce mois-ci'}</Text>
      <Text style={[heroStyles.montant, reste < 0 && { color: colors.dangerText }]} numberOfLines={1} adjustsFontSizeToFit>
        {reste < 0 ? '−' : ''}{Math.abs(reste)}<Text style={heroStyles.euro}> €</Text>
      </Text>
      {parJour !== null && (
        <Text style={heroStyles.sous}>
          ≈ {Math.max(parJour, 0)} € par jour · {joursRestants} {joursRestants > 1 ? 'jours' : 'jour'} avant la fin du mois
        </Text>
      )}
      <View style={heroStyles.duo}>
        <View style={heroStyles.stat}>
          <Ionicons name="arrow-down" size={14} color={colors.success} />
          <Text style={heroStyles.statTexte}>{income} € rentrés</Text>
        </View>
        <View style={heroStyles.stat}>
          <Ionicons name="arrow-up" size={14} color={colors.dangerText} />
          <Text style={heroStyles.statTexte}>{expenses} € sortis</Text>
        </View>
      </View>
    </View>
  );
}

const heroStyles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: 6, paddingBottom: 20 },
  label: { fontSize: 14, color: colors.textSecondary },
  montant: { fontFamily: fonts.display, fontSize: 64, color: colors.text, letterSpacing: -2 },
  euro: { fontFamily: fonts.display, fontSize: 40, color: colors.primaryLight },
  sous: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  duo: { flexDirection: 'row', gap: 8, marginTop: 14 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  statTexte: { fontSize: 13, fontWeight: '700', color: colors.text },
});

// ─── Un seul conseil, selon la part des revenus déjà dépensée ─────────────
function BudgetAlert({ transactions, isCurrentMonth }: { transactions: Transaction[]; isCurrentMonth: boolean }) {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const income   = transactions.filter((t) => t.type === 'Revenu').reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter((t) => t.type === 'Dépense').reduce((s, t) => s + t.amount, 0);
  if (!isCurrentMonth || income === 0 || expenses === 0) return null;

  const ratio = expenses / income;
  const pct = Math.round(ratio * 100);

  const askParrain = async (question: string) => {
    await AsyncStorage.setItem('@kichtapp_pending_chat', question);
    (navigation as any).navigate('Main', { screen: 'Chat' });
  };

  if (ratio < 0.7) {
    return (
      <Carte style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconeRonde name="leaf-outline" ton="vert" taille={38} />
        <Text style={alertStyles.texte}>Tu dépenses {pct} % de tes revenus. Tu as de la marge : pense à en mettre de côté.</Text>
      </Carte>
    );
  }
  const rouge = ratio >= 0.9;
  return (
    <Carte ton={rouge ? 'rouge' : 'or'} onPress={() => askParrain(rouge
      ? `Je dépense ${pct}% de mes revenus ce mois-ci, c'est trop. Qu'est-ce que je peux réduire en priorité pour retrouver de la marge ?`
      : `Je dépense ${pct}% de mes revenus ce mois-ci. Comment je peux réduire mes sorties et mes abonnements concrètement ?`)}
      label="Demander conseil au Parrain"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconeRonde name={rouge ? 'alert-circle-outline' : 'trending-up-outline'} ton={rouge ? 'rouge' : 'or'} taille={38} />
      <View style={{ flex: 1 }}>
        <Text style={alertStyles.titre}>{rouge ? 'Ton mois est serré' : 'Ça commence à serrer'}</Text>
        <Text style={alertStyles.texte}>{pct} % de tes revenus sont déjà partis. On regarde ce qu'on peut couper ?</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Carte>
  );
}

const alertStyles = StyleSheet.create({
  titre: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 2 },
  texte: { flex: 1, fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
});

// ─── Navigation de mois ────────────────────────────────────────────────────
function MonthNav({ selectedDate, onChange }: { selectedDate: Date; onChange: (dir: -1 | 1) => void }) {
  const now = new Date();
  const isCurrentMonth = selectedDate.getMonth() === now.getMonth() && selectedDate.getFullYear() === now.getFullYear();
  const label = selectedDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <View style={navStyles.row}>
      <TouchableOpacity role="button" aria-label="Mois précédent" onPress={() => onChange(-1)} style={navStyles.btn} activeOpacity={0.7}>
        <Ionicons name="chevron-back" size={16} color={colors.text} />
      </TouchableOpacity>
      <Text style={navStyles.label}>{label.charAt(0).toUpperCase() + label.slice(1)}</Text>
      <TouchableOpacity role="button" aria-label="Mois suivant" aria-disabled={isCurrentMonth} onPress={() => onChange(1)} style={[navStyles.btn, isCurrentMonth && navStyles.btnDisabled]} disabled={isCurrentMonth} activeOpacity={0.7}>
        <Ionicons name="chevron-forward" size={16} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}

const navStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 6 },
  btn: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.3 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, minWidth: 130, textAlign: 'center' },
});

// ─── Écran principal ───────────────────────────────────────────────────────
export default function BudgetScreen() {
  const navigation = useNavigation<any>();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showForm, setShowForm]         = useState(false);
  const [seeded, setSeeded]             = useState(false);
  const [initialized, setInitialized]   = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  // ── Export CSV — logique dans une ref pour éviter les closures figées ──
  const exportCSV = useCallback(() => {
    const header = 'Date,Label,Catégorie,Type,Montant\n';
    const rows = transactions
      .map((t) => `${new Date(t.date).toLocaleDateString('fr-FR')},${t.label},${t.category},${t.type},${t.type === 'Dépense' ? '-' : '+'}${t.amount}`)
      .join('\n');
    const csv = header + rows;
    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `budget-kichtapp-${monthKey(new Date())}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      Alert.alert('Export', 'Fonctionnalité disponible sur web pour le moment.');
    }
  }, [transactions]);

  const exportCSVRef = useRef(exportCSV);
  useEffect(() => { exportCSVRef.current = exportCSV; }, [exportCSV]);

  // Met à jour le header right quand le nombre de transactions change
  useEffect(() => {
    navigation.setOptions({
      headerRight: transactions.length > 0
        ? () => (
            <TouchableOpacity role="button" aria-label="Exporter en CSV"
              onPress={() => exportCSVRef.current()}
              hitSlop={10}
              style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="download-outline" size={18} color={colors.text} />
            </TouchableOpacity>
          )
        : undefined,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions.length]);

  // Auto-ouvre le formulaire si déclenché depuis le FAB de l'Accueil
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem('@kichtapp_open_budget_form').then((val) => {
        if (val) {
          AsyncStorage.removeItem('@kichtapp_open_budget_form');
          setShowForm(true);
        }
      });
    }, [])
  );

  useEffect(() => {
    const init = async () => {
      const [existing, profile] = await Promise.all([loadTransactions(), loadProfile()]);

      // Premier lancement : seed depuis le profil
      if (existing.length === 0 && profile && !profile.budgetSeeded) {
        const seededTxs = seedTransactions(profile);
        if (seededTxs.length > 0) {
          await saveTransactions(seededTxs);
          await saveProfile({ ...profile, budgetSeeded: true });
          // Marquer le mois courant comme seedé
          const mk = monthKey(new Date());
          await AsyncStorage.setItem(SEEDED_MONTHS_KEY, JSON.stringify([mk]));
          setTransactions(seededTxs);
          setSeeded(true);
          setInitialized(true);
          return;
        }
      }

      // Reset mensuel : créer les transactions récurrentes si nouveau mois
      if (profile?.budgetSeeded) {
        const mk = monthKey(new Date());
        const raw = await AsyncStorage.getItem(SEEDED_MONTHS_KEY);
        const seededMonths: string[] = raw ? JSON.parse(raw) : [];

        if (!seededMonths.includes(mk)) {
          const newRecurrents = createMonthlyTransactions(profile, new Date());
          const updatedTxs = [...existing, ...newRecurrents];
          await saveTransactions(updatedTxs);
          await AsyncStorage.setItem(SEEDED_MONTHS_KEY, JSON.stringify([...seededMonths, mk]));
          setTransactions(updatedTxs);
          setInitialized(true);
          return;
        }
      }

      setTransactions(existing);
      setInitialized(true);
    };
    init();
  }, []);

  // Persiste après chaque changement
  useEffect(() => {
    if (initialized && !seeded) saveTransactions(transactions);
  }, [transactions, seeded, initialized]);

  // ── Navigation mois ──
  const handleMonthChange = useCallback((dir: -1 | 1) => {
    setSelectedDate((prev) => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() + dir);
      return d;
    });
  }, []);

  // ── Transactions filtrées pour le mois sélectionné ──
  const filteredTransactions = transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getMonth() === selectedDate.getMonth() && d.getFullYear() === selectedDate.getFullYear();
  });

  const now = new Date();
  const isCurrentMonth = selectedDate.getMonth() === now.getMonth() && selectedDate.getFullYear() === now.getFullYear();

  const handleAdd = useCallback((t: Transaction) => {
    setTransactions((prev) => [t, ...prev]);
    trackAction('transaction');
  }, []);

  const handleDelete = useCallback((id: string) => {
    const doDelete = () => setTransactions((prev) => prev.filter((t) => t.id !== id));
    if (Platform.OS === 'web') {
      if (window.confirm('Supprimer cette transaction ?')) doDelete();
    } else {
      Alert.alert('Supprimer', 'Supprimer cette transaction ?', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: doDelete },
      ]);
    }
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.list}>

        <MonthNav selectedDate={selectedDate} onChange={handleMonthChange} />
        <ResteAVivre transactions={filteredTransactions} isCurrentMonth={isCurrentMonth} />
        <BudgetAlert transactions={filteredTransactions} isCurrentMonth={isCurrentMonth} />
        <CategoryChart transactions={filteredTransactions} />

        <TitreSection>Tes mouvements</TitreSection>

        {seeded && isCurrentMonth && (
          <Text style={styles.seededText}>
            On a repris ce que tu as dit à l'inscription. Appui long sur une ligne pour la supprimer.
          </Text>
        )}

        {filteredTransactions.length === 0 ? (
          <Carte style={{ alignItems: 'center', paddingVertical: 28 }}>
            <IconeRonde name="receipt-outline" ton="gris" taille={48} />
            <Text style={styles.emptyTitre}>Rien ce mois-ci</Text>
            <Text style={styles.emptyText}>Ajoute une dépense ou un revenu avec le bouton +.</Text>
          </Carte>
        ) : (
          <View style={styles.groupe}>
            {filteredTransactions.map((item, i) => {
              const isExpense  = item.type === 'Dépense';
              const isRecurring = item.id.startsWith('seed-') || item.id.startsWith('recurrent-');
              return (
                <TouchableOpacity role="button"
                  key={item.id}
                  style={[styles.transactionRow, i > 0 && styles.filet]}
                  onLongPress={() => handleDelete(item.id)}
                  activeOpacity={0.7}
                  aria-label={`${item.label || item.category}, ${isExpense ? 'moins' : 'plus'} ${item.amount.toFixed(0)} euros`}
                >
                  <IconeRonde name={ICONE_CATEGORIE[item.category] ?? (isExpense ? 'ellipsis-horizontal' : 'cash-outline')} ton={isExpense ? 'violet' : 'vert'} taille={36} />
                  <View style={styles.transactionLeft}>
                    <Text style={styles.transactionLabel}>{item.label || item.category}</Text>
                    <Text style={styles.transactionDate}>
                      {new Date(item.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                      {isRecurring ? ' · chaque mois' : ''}
                    </Text>
                  </View>
                  <Text style={[styles.transactionAmount, { color: isExpense ? colors.text : colors.success }]}>
                    {isExpense ? '−' : '+'}{item.amount.toFixed(0)} €
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity role="button" aria-label="Ajouter une dépense ou un revenu" style={styles.fab} onPress={() => setShowForm(true)} activeOpacity={0.85}>
        <Ionicons name="add" size={22} color={colors.white} />
        <Text style={styles.fabText}>Ajouter</Text>
      </TouchableOpacity>

      <TransactionForm visible={showForm} onClose={() => setShowForm(false)} onAdd={handleAdd} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.md, paddingBottom: 110 },
  seededText: { fontSize: 13, color: colors.textMuted, lineHeight: 19, marginTop: -4, marginBottom: 12 },
  groupe: { backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  transactionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  filet: { borderTopWidth: 1, borderTopColor: colors.border },
  transactionLeft: { flex: 1 },
  transactionLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  transactionDate: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  transactionAmount: { fontFamily: fonts.displayBold, fontSize: 16 },
  emptyTitre: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text, marginTop: 12 },
  emptyText: { textAlign: 'center', color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 4 },
  fab: {
    position: 'absolute', bottom: 22, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 24,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.45, shadowRadius: 14, elevation: 8, zIndex: 10,
  },
  fabText: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
