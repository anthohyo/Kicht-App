import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction, ChecklistItem, UserProfile, ChatMessage, UserProgress } from '../types';

const KEYS = {
  TRANSACTIONS: '@kichtapp_transactions',
  CHECKLIST: '@kichtapp_checklist',
  PROFILE: '@kichtapp_profile',
  CHAT: '@kichtapp_chat',
  PROGRESS: '@kichtapp_progress',
  LECONS: '@kichtapp_lecons',
} as const;

async function save<T>(key: string, data: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

async function load<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : null;
}

// Transactions
export const saveTransactions = (t: Transaction[]) => save(KEYS.TRANSACTIONS, t);
export const loadTransactions = async (): Promise<Transaction[]> =>
  (await load<Transaction[]>(KEYS.TRANSACTIONS)) ?? [];

// Checklist
export const saveChecklist = (items: ChecklistItem[]) => save(KEYS.CHECKLIST, items);
export const loadChecklist = () => load<ChecklistItem[]>(KEYS.CHECKLIST);

// Profil
// Leçons « Apprendre » : id de la leçon → date de fin (ISO).
export const loadLeconsFaites = async (): Promise<Record<string, string>> =>
  (await load<Record<string, string>>(KEYS.LECONS)) ?? {};
export const marquerLeconFaite = async (id: string): Promise<Record<string, string>> => {
  const faites = await loadLeconsFaites();
  if (!faites[id]) faites[id] = new Date().toISOString();
  await save(KEYS.LECONS, faites);
  return faites;
};

export const saveProfile = (p: UserProfile) => save(KEYS.PROFILE, p);
// Le Parrain n'utilise plus d'IA : une ancienne clé API restée sur l'appareil est effacée.
export const loadProfile = async (): Promise<UserProfile | null> => {
  const profil = await load<UserProfile>(KEYS.PROFILE);
  if (profil && profil.claudeApiKey !== undefined) {
    delete profil.claudeApiKey;
    await save(KEYS.PROFILE, profil);
  }
  return profil;
};

// Chat
export const saveChatMessages = (m: ChatMessage[]) => save(KEYS.CHAT, m);
export const loadChatMessages = async (): Promise<ChatMessage[]> =>
  (await load<ChatMessage[]>(KEYS.CHAT)) ?? [];

// Gamification
const DEFAULT_PROGRESS: UserProgress = {
  points: 0,
  earnedBadges: [],
  guidesCompleted: [],
  quizBestScore: 0,
  budgetDaysTracked: 0,
  chatQuestionsAsked: 0,
  courriersUsed: 0,
  streak: 0,
  lastActiveDate: '',
};

export const saveProgress = (p: UserProgress) => save(KEYS.PROGRESS, p);
export const loadProgress = async (): Promise<UserProgress> =>
  (await load<UserProgress>(KEYS.PROGRESS)) ?? { ...DEFAULT_PROGRESS };
