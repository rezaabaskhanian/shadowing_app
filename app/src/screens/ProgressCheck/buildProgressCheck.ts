import AsyncStorage from '@react-native-async-storage/async-storage';

import { listWords, type BackendLeitnerWord } from '../../api/leitner';
import { getSpokenSrsSummary, type SpokenSrsItem } from '../../data/spokenSrs';

const HISTORY_KEY = '@lingoflow_progress_check_history_v1';

export interface CheckVocabItem {
  id: string;
  word: string;
  meaning: string;
  level: number;
}

export interface CheckSpeakingItem {
  id: string;
  sceneId: string;
  sceneTitle: string;
  sentence: string;
  translation: string;
  previousScore?: number;
}

export interface ProgressCheckSession {
  vocab: CheckVocabItem[];
  speaking: CheckSpeakingItem[];
  previousAvg: number | null;
  totalChecksDone: number;
}

interface CheckHistory {
  lastAvg: number;
  count: number;
  lastAt: number;
}

const readHistory = async (): Promise<CheckHistory | null> => {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as CheckHistory) : null;
  } catch {
    return null;
  }
};

export const saveProgressCheckHistory = async (avgScore: number): Promise<void> => {
  const prev = await readHistory();
  const next: CheckHistory = {
    lastAvg: Math.round(avgScore),
    count: (prev?.count ?? 0) + 1,
    lastAt: Date.now(),
  };
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next)).catch(() => {});
};

/**
 * Builds a dynamic 2-minute Progress Check pulled strictly from what the user
 * has actually practiced: weakest/oldest Leitner words + spoken SRS sentences.
 */
export async function buildProgressCheckSession(): Promise<ProgressCheckSession> {
  const [srsSummary, leitnerWords, history] = await Promise.all([
    getSpokenSrsSummary(12).catch(() => ({ dueItems: [] as SpokenSrsItem[], dueTotalCount: 0, weakDueCount: 0, totalCount: 0, nextDueDays: null })),
    listWords().catch(() => [] as BackendLeitnerWord[]),
    readHistory(),
  ]);

  // Prioritize lowest-level Leitner words (most likely to need reinforcement).
  const sortedWords = [...leitnerWords].sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
  const vocab: CheckVocabItem[] = sortedWords.slice(0, 3).map((w) => ({
    id: w.id,
    word: w.word,
    meaning: w.meaning,
    level: w.level,
  }));

  // Pick up to 3 practiced sentences from spoken SRS (prioritizing weakest/due).
  const rawSpeaking = srsSummary.dueItems;
  const speaking: CheckSpeakingItem[] = rawSpeaking.slice(0, 3).map((it) => ({
    id: it.id,
    sceneId: it.sceneId,
    sceneTitle: it.sceneTitle,
    sentence: it.sentence,
    translation: it.translation,
    previousScore: it.lastScore,
  }));

  // If no due items exist yet, read the persisted SRS list directly so user can always test.
  if (speaking.length === 0) {
    try {
      const raw = await AsyncStorage.getItem('@lingoflow_spoken_srs_v1');
      const all = raw ? (JSON.parse(raw) as SpokenSrsItem[]) : [];
      const sorted = [...all].sort((a, b) => (a.lastScore ?? 100) - (b.lastScore ?? 100));
      sorted.slice(0, 3).forEach((it) => {
        speaking.push({
          id: it.id,
          sceneId: it.sceneId,
          sceneTitle: it.sceneTitle,
          sentence: it.sentence,
          translation: it.translation,
          previousScore: it.lastScore,
        });
      });
    } catch {}
  }

  return {
    vocab,
    speaking,
    previousAvg: history ? history.lastAvg : null,
    totalChecksDone: history ? history.count : 0,
  };
}

