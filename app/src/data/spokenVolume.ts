import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@lingoflow_spoken_volume_v1';
const KEEP_DAYS = 14;

interface DayVolume {
  sentences: number;
  words: number;
}

type VolumeStore = Record<string, DayVolume>;

export interface WeeklySpeakingStats {
  weekSentences: number;
  weekWords: number;
  todaySentences: number;
  activeDaysThisWeek: number;
  dailyDots: boolean[];
}

function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function countSpokenWords(text: string): number {
  const cleaned = (text || '').trim();
  if (!cleaned) return 0;
  const tokens = cleaned.match(/[A-Za-z0-9']+/g);
  return tokens ? tokens.length : cleaned.split(/\s+/).filter(Boolean).length;
}

async function readStore(): Promise<VolumeStore> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as VolumeStore) : {};
  } catch {
    return {};
  }
}

function pruneOldEntries(store: VolumeStore): VolumeStore {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - KEEP_DAYS);
  const cutoffKey = localDateKey(cutoff);
  const next: VolumeStore = {};
  for (const [k, v] of Object.entries(store)) {
    if (k >= cutoffKey && v && typeof v.sentences === 'number') {
      next[k] = {
        sentences: Math.max(0, v.sentences),
        words: Math.max(0, Number(v.words) || 0),
      };
    }
  }
  return next;
}

export async function recordSpokenUtterance(text: string): Promise<void> {
  const clean = (text || '').trim();
  if (!clean) return;
  const words = Math.max(1, countSpokenWords(clean));
  const store = await readStore();
  const todayKey = localDateKey(new Date());
  const prev = store[todayKey] || { sentences: 0, words: 0 };
  store[todayKey] = {
    sentences: prev.sentences + 1,
    words: prev.words + words,
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pruneOldEntries(store)));
}

export async function getWeeklySpeakingStats(): Promise<WeeklySpeakingStats> {
  const store = await readStore();
  const now = new Date();
  const todayKey = localDateKey(now);

  let weekSentences = 0;
  let weekWords = 0;
  let activeDaysThisWeek = 0;
  const dailyDots: boolean[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = localDateKey(d);
    const entry = store[key];
    const s = entry?.sentences || 0;
    const w = entry?.words || 0;
    weekSentences += s;
    weekWords += w;
    const active = s > 0;
    if (active) activeDaysThisWeek += 1;
    dailyDots.push(active);
  }

  return {
    weekSentences,
    weekWords,
    todaySentences: store[todayKey]?.sentences || 0,
    activeDaysThisWeek,
    dailyDots,
  };
}

