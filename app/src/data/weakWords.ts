import AsyncStorage from '@react-native-async-storage/async-storage';
import type { EvaluationResult } from '../api/shadowing';

const STORAGE_KEY = '@lingoflow_weak_words_v1';
const MAX_WORDS = 40;

export interface WeakWordEntry {
  word: string;
  missCount: number;
  lastScore: number;
  status: 'weak' | 'missing';
  contextSentence?: string;
  updatedAt: number;
}

const normalizeKey = (raw: string): string =>
  (raw || '').toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '');

const cleanDisplayWord = (raw: string): string =>
  (raw || '').trim().replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, '');

async function readStore(): Promise<Record<string, WeakWordEntry>> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, WeakWordEntry>) : {};
  } catch {
    return {};
  }
}

async function writeStore(map: Record<string, WeakWordEntry>): Promise<void> {
  const pruned = Object.entries(map)
    .sort(([, a], [, b]) => b.missCount - a.missCount || b.updatedAt - a.updatedAt)
    .slice(0, MAX_WORDS);
  const next: Record<string, WeakWordEntry> = {};
  for (const [k, v] of pruned) next[k] = v;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
}

export async function recordWeakWordsFromEvaluation(
  res: EvaluationResult,
  contextSentence?: string
): Promise<void> {
  if (res.is_estimated || !Array.isArray(res.words) || res.words.length === 0) return;

  const store = await readStore();
  const now = Date.now();
  let changed = false;

  for (const w of res.words) {
    const key = normalizeKey(w.word);
    const display = cleanDisplayWord(w.word);
    if (key.length < 2 || !display) continue;

    if (w.status === 'weak' || w.status === 'missing') {
      const prev = store[key];
      store[key] = {
        word: prev?.word || display,
        missCount: (prev?.missCount ?? 0) + 1,
        lastScore: Math.round(w.score ?? 0),
        status: w.status,
        contextSentence: (contextSentence || '').trim() || prev?.contextSentence,
        updatedAt: now,
      };
      changed = true;
    } else if (w.status === 'ok' && store[key]) {
      const nextMiss = store[key].missCount - 1;
      if (nextMiss <= 0) delete store[key];
      else store[key] = { ...store[key], missCount: nextMiss, lastScore: Math.round(w.score ?? 100), updatedAt: now };
      changed = true;
    }
  }

  if (changed) await writeStore(store);
}

export async function getTopWeakWords(limit = 5): Promise<WeakWordEntry[]> {
  const store = await readStore();
  return Object.values(store)
    .filter((w) => w.missCount > 0)
    .sort((a, b) => b.missCount - a.missCount || a.lastScore - b.lastScore || b.updatedAt - a.updatedAt)
    .slice(0, limit);
}

export async function getWeakWordCount(): Promise<number> {
  const store = await readStore();
  return Object.values(store).filter((w) => w.missCount > 0).length;
}

export async function recordWeakWordDrillResult(
  word: string,
  passed: boolean,
  score?: number
): Promise<void> {
  const key = normalizeKey(word);
  if (!key) return;
  const store = await readStore();
  const prev = store[key];
  if (!prev) return;

  const now = Date.now();
  const rounded = typeof score === 'number' ? Math.round(score) : prev.lastScore;
  if (passed && rounded >= 75) {
    delete store[key];
  } else if (passed) {
    const nextMiss = prev.missCount - 1;
    if (nextMiss <= 0) delete store[key];
    else store[key] = { ...prev, missCount: nextMiss, lastScore: rounded, updatedAt: now };
  } else {
    store[key] = { ...prev, missCount: prev.missCount + 1, lastScore: rounded, updatedAt: now };
  }
  await writeStore(store);
}

