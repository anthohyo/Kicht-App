import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AgendaEvent, AgendaCategory } from '../types';
import { STUDENT_DEADLINES, CATEGORY_CONFIG } from '../data/agendaDefaults';
import { EtatRappels, etatRappels, activerRappels, desactiverRappels, resynchroniserRappels } from '../utils/notifications';
import { loadProfile } from '../utils/storage';
import Icone from '../components/Icone';
import { colors, spacing, fonts } from '../theme';
import { Ionicons } from '@expo/vector-icons';
import { Carte, IconeRonde, Bouton, TitreSection } from '../components/ui';

const STORAGE_KEY = '@kichtapp_agenda_events';
const AGENDA_SEEDED_KEY = '@kichtapp_agenda_seeded_v3';

// Dépenses du profil → événements récurrents par défaut
const EXPENSE_SEED_MAP: {
  key: string; label: string; emoji: string; category: AgendaCategory;
  dayOfMonth: number; paymentType: 'prelevement' | 'budget';
}[] = [
  { key: 'loyer',       label: 'Loyer',            emoji: 'home-outline', category: 'loyer',      dayOfMonth: 1,  paymentType: 'prelevement' },
  { key: 'abonnements', label: 'Abonnements',       emoji: 'phone-portrait-outline', category: 'abonnement', dayOfMonth: 5,  paymentType: 'prelevement' },
  { key: 'electricite', label: 'Électricité / gaz', emoji: 'flash-outline', category: 'charges',    dayOfMonth: 10, paymentType: 'prelevement' },
  { key: 'courses',     label: 'Budget courses',    emoji: 'cart-outline', category: 'autre',      dayOfMonth: 1,  paymentType: 'budget'      },
  { key: 'transport',   label: 'Transport',         emoji: 'bus-outline', category: 'charges',    dayOfMonth: 1,  paymentType: 'budget'      },
];

const MONTHS_SHORT = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'aoû', 'sep', 'oct', 'nov', 'déc'];
const MONTHS_LONG = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const EMOJI_OPTIONS = ['pin-outline', 'home-outline', 'flash-outline', 'phone-portrait-outline', 'wallet-outline', 'school-outline'];
const CATEGORY_OPTIONS: AgendaCategory[] = ['loyer', 'charges', 'abonnement', 'revenu', 'autre'];

interface UpcomingItem {
  event: AgendaEvent;
  date: Date;
  daysUntil: number;
}

// Badge par type d'événement
function getEventBadge(event: AgendaEvent): { label: string; textColor: string; bgColor: string; borderColor: string } | null {
  if (event.category === 'deadline') {
    return { label: 'Deadline', textColor: '#a78bfa', bgColor: 'rgba(139, 92, 246, 0.12)', borderColor: 'rgba(139, 92, 246, 0.3)' };
  }
  if (event.isPayment) {
    if (event.paymentType === 'budget') {
      return { label: 'Budget', textColor: '#f59e0b', bgColor: 'rgba(245, 158, 11, 0.12)', borderColor: 'rgba(245, 158, 11, 0.3)' };
    }
    return { label: 'Prélèvement', textColor: '#ef4444', bgColor: 'rgba(239, 68, 68, 0.12)', borderColor: 'rgba(239, 68, 68, 0.25)' };
  }
  return null;
}

// Formate une date en "1er avril", "15 mai", etc.
function formatDateLabel(date: Date): string {
  const day = date.getDate();
  const month = MONTHS_LONG[date.getMonth()];
  return `${day === 1 ? '1er' : day} ${month}`;
}

function getNextOccurrence(dayOfMonth: number): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const candidate = new Date(today.getFullYear(), today.getMonth(), dayOfMonth);
  if (candidate < today) {
    // Move to next month
    candidate.setMonth(candidate.getMonth() + 1);
  }
  return candidate;
}

function getUpcomingEvents(customEvents: AgendaEvent[], extraDeadlines: AgendaEvent[] = []): UpcomingItem[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const limit = new Date(today);
  limit.setDate(today.getDate() + 60);

  const allEvents = [...STUDENT_DEADLINES, ...extraDeadlines, ...customEvents];
  const results: UpcomingItem[] = [];

  for (const event of allEvents) {
    if (event.isoDate && !event.isRecurring) {
      const date = new Date(event.isoDate + 'T00:00:00');
      if (date >= today && date <= limit) {
        const daysUntil = Math.round((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        results.push({ event, date, daysUntil });
      }
    } else if (event.isRecurring && event.dayOfMonth != null) {
      const date = getNextOccurrence(event.dayOfMonth);
      if (date >= today && date <= limit) {
        const daysUntil = Math.round((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        results.push({ event, date, daysUntil });
      }
    }
  }

  results.sort((a, b) => a.daysUntil - b.daysUntil);
  return results;
}

function groupByMonth(events: AgendaEvent[]): Map<number, AgendaEvent[]> {
  const map = new Map<number, AgendaEvent[]>();
  for (const event of events) {
    if (event.isoDate) {
      const month = new Date(event.isoDate + 'T00:00:00').getMonth();
      if (!map.has(month)) map.set(month, []);
      map.get(month)!.push(event);
    }
  }
  return map;
}

export default function AgendaScreen() {
  const [tab, setTab] = useState<'upcoming' | 'annual'>('upcoming');
  const [customEvents, setCustomEvents] = useState<AgendaEvent[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newEmoji, setNewEmoji] = useState('pin-outline');
  const [newCategory, setNewCategory] = useState<AgendaCategory>('autre');
  const [newIsRecurring, setNewIsRecurring] = useState(true);
  const [newDayOfMonth, setNewDayOfMonth] = useState('1');
  const [newIsoDate, setNewIsoDate] = useState('');
  const [newAmount, setNewAmount] = useState('');

  useEffect(() => {
    const init = async () => {
      // 1. Charger les événements custom existants
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      let existing: AgendaEvent[] = [];
      if (raw) {
        try { existing = JSON.parse(raw); } catch { /* ignore */ }
      }

      // 2. Feature 3 — pré-remplir depuis le profil (une seule fois)
      const alreadySeeded = await AsyncStorage.getItem(AGENDA_SEEDED_KEY);
      const profile = await loadProfile();

      if (!alreadySeeded && profile) {
        const seeded: AgendaEvent[] = [];
        for (const map of EXPENSE_SEED_MAP) {
          const amount = (profile.expenses as Record<string, number>)[map.key];
          if (amount && amount > 0) {
            const isBudget = map.paymentType === 'budget';
            seeded.push({
              id: `seed-expense-${map.key}`,
              title: map.label,
              emoji: map.emoji,
              dayOfMonth: map.dayOfMonth,
              amount,
              category: map.category,
              isRecurring: true,
              isCustom: true,
              isPayment: true,
              paymentType: map.paymentType,
              color: isBudget ? 'rgba(245, 158, 11, 0.7)' : 'rgba(239, 68, 68, 0.6)',
            });
          }
        }
        if (seeded.length > 0) {
          const merged = [...seeded, ...existing.filter(e => !e.id.startsWith('seed-expense-'))];
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          await AsyncStorage.setItem(AGENDA_SEEDED_KEY, 'true');
          existing = merged;
        }
      }

      setCustomEvents(existing);
      resynchroniserRappels();
      setRappels(await etatRappels());

    };
    init();
  }, []);

  const [rappels, setRappels] = useState<EtatRappels>('inactifs');
  const basculerRappels = async () => {
    setRappels(rappels === 'actifs' ? await desactiverRappels() : await activerRappels());
  };

  const saveEvents = useCallback(async (events: AgendaEvent[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    resynchroniserRappels(); // un rappel doit suivre l'agenda, pas une version passée de l'agenda
  }, []);

  const handleDelete = useCallback((id: string) => {
    setCustomEvents((prev) => {
      const updated = prev.filter((e) => e.id !== id);
      saveEvents(updated);
      return updated;
    });
  }, [saveEvents]);

  const resetForm = () => {
    setNewTitle('');
    setNewEmoji('pin-outline');
    setNewCategory('autre');
    setNewIsRecurring(true);
    setNewDayOfMonth('1');
    setNewIsoDate('');
    setNewAmount('');
  };

  const handleAdd = () => {
    if (!newTitle.trim()) return;

    let isoDate: string | undefined;
    let dayOfMonth: number | undefined;

    if (newIsRecurring) {
      const day = parseInt(newDayOfMonth, 10);
      dayOfMonth = isNaN(day) ? 1 : Math.max(1, Math.min(31, day));
    } else {
      // Parse "JJ/MM/AAAA"
      const parts = newIsoDate.split('/');
      if (parts.length === 3) {
        const [dd, mm, yyyy] = parts;
        isoDate = `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
      }
    }

    const categoryColor = CATEGORY_CONFIG[newCategory]?.color ?? 'rgba(107, 114, 128, 0.8)';

    const event: AgendaEvent = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      emoji: newEmoji,
      category: newCategory,
      isRecurring: newIsRecurring,
      isCustom: true,
      color: categoryColor,
      ...(dayOfMonth != null ? { dayOfMonth } : {}),
      ...(isoDate ? { isoDate } : {}),
      ...(newAmount.trim() ? { amount: parseFloat(newAmount) } : {}),
    };

    setCustomEvents((prev) => {
      const updated = [...prev, event];
      saveEvents(updated);
      return updated;
    });
    resetForm();
    setShowAddModal(false);
  };

  const upcomingItems = getUpcomingEvents(customEvents);
  // Vue annuelle : uniquement les échéances datées que l'utilisateur a lui-même ajoutées.
  const groupedAnnual = groupByMonth(customEvents.filter((e) => !!e.isoDate && !e.isRecurring));
  const sortedMonths = Array.from(groupedAnnual.keys()).sort((a, b) => a - b);

  // Une seule couleur par nature d'échéance : or = argent qui sort, violet = démarche.
  const tonEvent = (e: AgendaEvent): 'or' | 'violet' | 'gris' =>
    e.category === 'deadline' ? 'violet' : e.isPayment ? (e.paymentType === 'budget' ? 'gris' : 'or') : 'violet';

  const prochain = upcomingItems[0];

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.chapeau}>Ce qui tombe dans les 60 prochains jours : prélèvements, budgets et dates à ne pas rater.</Text>

        {/* Segmenté À venir / Annuel */}
        <View style={styles.segment} role="radiogroup">
          {([['upcoming', 'À venir'], ['annual', 'Dans l\'année']] as const).map(([v, l]) => (
            <TouchableOpacity key={v} role="radio" aria-checked={tab === v}
              style={[styles.segmentBtn, tab === v && styles.segmentBtnActif]}
              onPress={() => setTab(v)} activeOpacity={0.8}>
              <Text style={[styles.segmentTexte, tab === v && styles.segmentTexteActif]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'upcoming' && (
          <>
            {/* La prochaine échéance, en grand */}
            {prochain && (
              <Carte ton={tonEvent(prochain.event) === 'or' ? 'or' : 'violet'} style={{ marginBottom: 6 }}>
                <Text style={styles.prochainLabel}>
                  {prochain.daysUntil === 0 ? "Aujourd'hui" : prochain.daysUntil === 1 ? 'Demain' : `Dans ${prochain.daysUntil} jours`}
                </Text>
                <Text style={styles.prochainTitre}>{prochain.event.title}</Text>
                <Text style={styles.prochainSous}>
                  {formatDateLabel(prochain.date)}{prochain.event.amount != null ? ` · ${prochain.event.amount} €` : ''}
                </Text>
              </Carte>
            )}

            {rappels === 'indisponible' ? (
              <Text style={styles.rappelsInfo}>Les rappels d'échéances fonctionnent dans l'app mobile.</Text>
            ) : rappels === 'refuses' ? (
              <Text style={styles.rappelsInfo}>Notifications refusées : autorise-les dans les réglages du téléphone.</Text>
            ) : (
              <TouchableOpacity
                style={styles.rappels}
                onPress={basculerRappels}
                role="switch"
                aria-checked={rappels === 'actifs'}
                aria-label="Rappels des échéances"
                activeOpacity={0.8}
              >
                <IconeRonde name={rappels === 'actifs' ? 'notifications' : 'notifications-outline'} ton={rappels === 'actifs' ? 'violet' : 'gris'} taille={34} />
                <Text style={styles.rappelsTexte}>{rappels === 'actifs' ? 'Je te préviens la veille' : 'Me prévenir la veille'}</Text>
                <View style={[styles.interrupteur, rappels === 'actifs' && styles.interrupteurActif]}>
                  <View style={[styles.pastilleInter, rappels === 'actifs' && { alignSelf: 'flex-end' }]} />
                </View>
              </TouchableOpacity>
            )}

            {upcomingItems.length === 0 ? (
              <Carte style={{ alignItems: 'center', paddingVertical: 28, marginTop: 10 }}>
                <IconeRonde name="calendar-outline" ton="gris" taille={48} />
                <Text style={styles.videTitre}>Rien de prévu</Text>
                <Text style={styles.videTexte}>Rien à venir dans les 60 prochains jours. Ajoute une date avec le bouton.</Text>
              </Carte>
            ) : (() => {
              const groups = new Map<string, UpcomingItem[]>();
              upcomingItems.forEach((item) => {
                const key = item.date.toDateString();
                if (!groups.has(key)) groups.set(key, []);
                groups.get(key)!.push(item);
              });

              return Array.from(groups.entries()).map(([dateKey, items]) => {
                const firstDate = items[0].date;
                const daysUntil = items[0].daysUntil;
                const totalAmount = items
                  .filter((i) => i.event.isPayment && i.event.amount != null)
                  .reduce((sum, i) => sum + (i.event.amount ?? 0), 0);

                return (
                  <View key={dateKey}>
                    <View style={styles.dateGroupHeader}>
                      <Text style={styles.dateGroupDay}>
                        {daysUntil === 0 ? "Aujourd'hui" : daysUntil === 1 ? 'Demain' : formatDateLabel(firstDate)}
                      </Text>
                      {totalAmount > 0 && <Text style={styles.dateGroupTotal}>{totalAmount} €</Text>}
                    </View>
                    <View style={styles.groupe}>
                      {items.map(({ event, date }, i) => {
                        const isBudgetEnvelope = event.isPayment && event.paymentType === 'budget';
                        const sous = event.category === 'deadline' ? 'Date limite'
                          : event.isPayment ? (isBudgetEnvelope ? 'Budget du mois' : 'Prélèvement')
                          : event.isRecurring ? 'Chaque mois' : 'Une fois';
                        return (
                          <View key={event.id + date.getTime()} style={[styles.eventRow, i > 0 && styles.filet]}>
                            <IconeRonde name={(event.emoji as any) || 'calendar-outline'} ton={tonEvent(event)} taille={36} />
                            <View style={styles.eventInfo}>
                              <Text style={[styles.eventTitle, isBudgetEnvelope && { color: colors.textSecondary }]} numberOfLines={1}>{event.title}</Text>
                              <Text style={styles.eventSous}>{sous}</Text>
                            </View>
                            {event.amount != null && (
                              <Text style={[styles.eventAmount, isBudgetEnvelope && { color: colors.textSecondary }]}>{event.amount} €</Text>
                            )}
                            {event.isCustom && (
                              <TouchableOpacity role="button" aria-label={`Supprimer ${event.title}`} onPress={() => handleDelete(event.id)} hitSlop={10} style={styles.suppr}>
                                <Ionicons name="close" size={16} color={colors.textMuted} />
                              </TouchableOpacity>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              });
            })()}
          </>
        )}

        {tab === 'annual' && (
          <>
            {sortedMonths.length === 0 && (
              <Carte style={{ alignItems: 'center', paddingVertical: 26 }}>
                <IconeRonde name="calendar-number-outline" ton="gris" taille={48} />
                <Text style={styles.videTitre}>Aucune date pour l'instant</Text>
                <Text style={styles.videTexte}>
                  Les dates officielles (bourse, impôts) changent chaque année et sortent quelques semaines avant.
                  On ne les invente pas : ajoute les tiennes, on te les rappellera.
                </Text>
              </Carte>
            )}
            {sortedMonths.map((month) => {
              const monthEvents = groupedAnnual.get(month) ?? [];
              return (
                <View key={month} style={{ marginBottom: 6 }}>
                  <TitreSection>{MONTHS_LONG[month]}</TitreSection>
                  <View style={styles.groupe}>
                    {monthEvents.map((event, i) => {
                      const d = new Date(event.isoDate! + 'T00:00:00');
                      return (
                        <View key={event.id} style={[styles.eventRow, i > 0 && styles.filet]}>
                          <View style={styles.jour}>
                            <Text style={styles.jourNum}>{d.getDate()}</Text>
                            <Text style={styles.jourMois}>{MONTHS_SHORT[d.getMonth()]}</Text>
                          </View>
                          <Text style={[styles.eventTitle, { flex: 1 }]}>{event.title}</Text>
                          <Icone name={event.emoji} style={{ fontSize: 18, color: colors.primaryLight }} />
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      <TouchableOpacity role="button" aria-label="Ajouter une échéance" style={styles.fab} onPress={() => setShowAddModal(true)} activeOpacity={0.85}>
        <Ionicons name="add" size={22} color={colors.white} />
        <Text style={styles.fabText}>Ajouter</Text>
      </TouchableOpacity>

      <Modal visible={showAddModal} transparent animationType="fade" onRequestClose={() => setShowAddModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nouvelle échéance</Text>

            <Text style={styles.fieldLabel}>Icône</Text>
            <View style={styles.emojiRow}>
              {EMOJI_OPTIONS.map((em) => (
                <TouchableOpacity role="radio" aria-checked={newEmoji === em}
                  key={em}
                  style={[styles.emojiOption, newEmoji === em && styles.emojiOptionSelected]}
                  onPress={() => setNewEmoji(em)}
                  aria-label={`Icône ${em}`}
                >
                  <Icone name={em} style={{ fontSize: 18, color: newEmoji === em ? colors.white : colors.textSecondary }} />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Nom</Text>
            <TextInput
              style={styles.input}
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="Netflix, loyer, dossier bourse…"
              placeholderTextColor={colors.textMuted}
              aria-label="Nom de l'échéance"
            />

            <Text style={styles.fieldLabel}>Catégorie</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipsRow}>
                {CATEGORY_OPTIONS.map((cat) => (
                  <TouchableOpacity role="radio" aria-checked={newCategory === cat}
                    key={cat}
                    style={[styles.chip, newCategory === cat && styles.chipActive]}
                    onPress={() => setNewCategory(cat)}
                  >
                    <Text style={[styles.chipText, newCategory === cat && styles.chipTextActive]}>
                      {CATEGORY_CONFIG[cat]?.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={styles.fieldLabel}>Ça revient ?</Text>
            <View style={styles.segment}>
              {([[true, 'Chaque mois'], [false, 'Une seule fois']] as const).map(([v, l]) => (
                <TouchableOpacity key={l} role="radio" aria-checked={newIsRecurring === v}
                  style={[styles.segmentBtn, newIsRecurring === v && styles.segmentBtnActif]}
                  onPress={() => setNewIsRecurring(v)}>
                  <Text style={[styles.segmentTexte, newIsRecurring === v && styles.segmentTexteActif]}>{l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.duo}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>{newIsRecurring ? 'Jour du mois' : 'Date'}</Text>
                {newIsRecurring ? (
                  <TextInput style={styles.input} value={newDayOfMonth} onChangeText={setNewDayOfMonth}
                    keyboardType="numeric" placeholder="1" placeholderTextColor={colors.textMuted} aria-label="Jour du mois, de 1 à 31" />
                ) : (
                  <TextInput style={styles.input} value={newIsoDate} onChangeText={setNewIsoDate}
                    placeholder="JJ/MM/AAAA" placeholderTextColor={colors.textMuted} aria-label="Date au format jour, mois, année" />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Montant <Text style={{ color: colors.textMuted, fontWeight: '500' }}>facultatif</Text></Text>
                <TextInput style={styles.input} value={newAmount} onChangeText={setNewAmount}
                  keyboardType="numeric" placeholder="0 €" placeholderTextColor={colors.textMuted} aria-label="Montant en euros" />
              </View>
            </View>

            <View style={styles.modalButtons}>
              <Bouton titre="Annuler" ton="discret" onPress={() => { resetForm(); setShowAddModal(false); }} style={{ flex: 1 }} />
              <Bouton titre="Ajouter" onPress={handleAdd} disabled={!newTitle.trim()} style={{ flex: 1 }} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scrollView: { flex: 1 },
  scrollContent: { padding: spacing.md, paddingBottom: 110 },
  chapeau: { fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginBottom: 14 },

  segment: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 4, marginBottom: 14 },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentBtnActif: { backgroundColor: colors.primary },
  segmentTexte: { fontSize: 14, fontWeight: '700', color: colors.textSecondary },
  segmentTexteActif: { color: colors.white },

  prochainLabel: { fontSize: 13, fontWeight: '700', color: colors.textSecondary },
  prochainTitre: { fontFamily: fonts.display, fontSize: 28, color: colors.text, marginTop: 4, letterSpacing: -0.5 },
  prochainSous: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },

  rappelsInfo: { fontSize: 13, color: colors.textMuted, marginVertical: 10, lineHeight: 18 },
  rappels: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rappelsTexte: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  interrupteur: { width: 46, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.12)', padding: 3, justifyContent: 'center' },
  interrupteurActif: { backgroundColor: colors.primary },
  pastilleInter: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white },

  dateGroupHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 18, marginBottom: 8, paddingHorizontal: 2 },
  dateGroupDay: { fontFamily: fonts.displayBold, fontSize: 17, color: colors.text },
  dateGroupTotal: { fontSize: 14, fontWeight: '700', color: colors.goldText },

  groupe: { backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  filet: { borderTopWidth: 1, borderTopColor: colors.border },
  eventInfo: { flex: 1 },
  eventTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  eventSous: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  eventAmount: { fontFamily: fonts.displayBold, fontSize: 16, color: colors.text },
  suppr: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)' },

  jour: { width: 40, alignItems: 'center' },
  jourNum: { fontFamily: fonts.display, fontSize: 20, color: colors.text, lineHeight: 22 },
  jourMois: { fontSize: 11, fontWeight: '700', color: colors.primaryLight },

  videTitre: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.text, marginTop: 12 },
  videTexte: { textAlign: 'center', color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 4 },

  fab: {
    position: 'absolute', bottom: 22, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 24,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.45, shadowRadius: 14, elevation: 8, zIndex: 10,
  },
  fabText: { color: colors.white, fontSize: 16, fontWeight: '800' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(5,5,12,0.78)', justifyContent: 'center', alignItems: 'center', padding: spacing.md },
  modalCard: { backgroundColor: colors.card, borderRadius: 28, padding: 22, width: '100%', maxWidth: 420, borderWidth: 1, borderColor: colors.border },
  modalTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.text, marginBottom: 6, letterSpacing: -0.4 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 8, marginTop: 14 },
  emojiRow: { flexDirection: 'row', gap: 8 },
  emojiOption: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  emojiOptionSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  input: { backgroundColor: colors.bg, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, color: colors.text, fontSize: 15, borderWidth: 1, borderColor: colors.border },
  chipsRow: { flexDirection: 'row', gap: 8, paddingBottom: 2 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  duo: { flexDirection: 'row', gap: 10 },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 22 },
});
