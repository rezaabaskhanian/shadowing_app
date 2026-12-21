import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SeedTurn } from '../api/conversation';
import { scheduleNextSpokenReviewReminder } from '../services/spokenReviewReminder';
import type { DialogueItem } from './scenarios';
import type { StageThreeQuestion } from '../screens/SceneScreen/shadowing/extractGrammarQuestions';
import { prioritizeDueItems } from './spokenSrsQueue';

const SRS_KEY = '@lingoflow_spoken_srs_v1';
const LESSONS_KEY = '@lingoflow_completed_lessons_v1';
const DAY_MS = 24 * 60 * 60 * 1000;
const SRS_INTERVALS_DAYS = [1, 3, 7, 14] as const;

export interface SpokenSrsItem {
  id: string; sceneId: string; sceneTitle: string; dialogueId?: string;
  sentence: string; translation: string; promptEn: string; promptFa: string;
  grammarTopic?: string; stage: number; intervalDays: number;
  nextReviewAt: number; lastReviewedAt?: number;
  failCount?: number; lastScore?: number;
}

export interface CompletedLessonRecord {
  sceneId: string; sceneTitle: string; grammarTopic?: string;
  keyLines: string[]; completedAt: number;
}

interface LessonsStore {
  lessons: CompletedLessonRecord[];
  lastChallengeAtCount: number;
}

export interface SpokenSrsSummary {
  dueItems: SpokenSrsItem[]; dueTotalCount: number; weakDueCount: number;
  totalCount: number; nextDueDays: number | null;
}

export interface CombinedChallengeState {
  ready: boolean; completedSinceLast: number; targetCount: number;
  lessons: CompletedLessonRecord[]; anchorSceneId?: string; seedLines: SeedTurn[];
}

async function readSrs(): Promise<SpokenSrsItem[]> {
  try {
    const raw = await AsyncStorage.getItem(SRS_KEY);
    return raw ? (JSON.parse(raw) as SpokenSrsItem[]) : [];
  } catch {
    return [];
  }
}

async function readLessons(): Promise<LessonsStore> {
  try {
    const raw = await AsyncStorage.getItem(LESSONS_KEY);
    if (!raw) return { lessons: [], lastChallengeAtCount: 0 };
    const parsed = JSON.parse(raw) as Partial<LessonsStore>;
    return {
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
      lastChallengeAtCount: Number(parsed.lastChallengeAtCount) || 0,
    };
  } catch {
    return { lessons: [], lastChallengeAtCount: 0 };
  }
}

export async function enrollLessonIntoSpokenSrs(params: {
  sceneId: string;
  sceneTitle: string;
  grammarTopic?: string;
  lines: DialogueItem[];
  questions: StageThreeQuestion[];
}): Promise<void> {
  const { sceneId, sceneTitle, grammarTopic, lines, questions } = params;
  if (!sceneId || lines.length === 0) return;

  const now = Date.now();
  const existing = await readSrs();
  const map = new Map<string, SpokenSrsItem>(existing.map((it) => [it.id, it]));

  lines.slice(0, 3).forEach((line, idx) => {
    const sentence = (line.dialogue || '').trim();
    if (!sentence) return;
    const id = `${sceneId}::${line.dialogueId || idx}`;
    const q = questions[idx];
    const prev = map.get(id);
    map.set(id, {
      id,
      sceneId,
      sceneTitle: sceneTitle || 'Lesson',
      dialogueId: line.dialogueId,
      sentence,
      translation: (line.translation || '').trim(),
      promptEn: q?.questionEn || `Say this key sentence: "${line.translation || sentence}"`,
      promptFa: q?.questionFa || line.translation || 'جمله کلیدی این درس را بگو',
      grammarTopic,
      stage: prev ? prev.stage : 0,
      intervalDays: prev ? prev.intervalDays : SRS_INTERVALS_DAYS[0],
      nextReviewAt: prev ? prev.nextReviewAt : now + DAY_MS,
      lastReviewedAt: prev?.lastReviewedAt,
    });
  });

  const nextList = Array.from(map.values()).slice(-120);
  await AsyncStorage.setItem(SRS_KEY, JSON.stringify(nextList));
  syncSrsReminder(nextList);

  const store = await readLessons();
  const keyLines = lines.slice(0, 3).map((l) => (l.dialogue || '').trim()).filter(Boolean);
  const filtered = store.lessons.filter((l) => l.sceneId !== sceneId);
  const updated: CompletedLessonRecord[] = [
    ...filtered,
    { sceneId, sceneTitle: sceneTitle || 'Lesson', grammarTopic, keyLines, completedAt: now },
  ];
  await AsyncStorage.setItem(
    LESSONS_KEY,
    JSON.stringify({ ...store, lessons: updated })
  );
}

export async function getSpokenSrsSummary(limit = 6): Promise<SpokenSrsSummary> {
  const all = await readSrs();
  const now = Date.now();
  const { dueItems, dueTotalCount, weakDueCount } = prioritizeDueItems(all, now, limit);

  let nextDueDays: number | null = null;
  if (dueTotalCount === 0 && all.length > 0) {
    const earliest = Math.min(...all.map((it) => it.nextReviewAt));
    nextDueDays = Math.max(1, Math.ceil((earliest - now) / DAY_MS));
  }
  return { dueItems, dueTotalCount, weakDueCount, totalCount: all.length, nextDueDays };
}

export async function recordSpokenSrsResult(
  id: string,
  passed: boolean,
  score?: number
): Promise<{ nextIntervalDays: number }> {
  const all = await readSrs();
  const now = Date.now();
  let nextIntervalDays = 1;

  const updated = all.map((it) => {
    if (it.id !== id) return it;
    const nextStage = passed ? Math.min(SRS_INTERVALS_DAYS.length - 1, it.stage + 1) : 0;
    nextIntervalDays = SRS_INTERVALS_DAYS[nextStage];
    const prevFail = it.failCount ?? 0;
    const failCount = passed ? Math.max(0, prevFail - 1) : prevFail + 1;
    const lastScore = typeof score === 'number' ? Math.round(score) : it.lastScore;
    return {
      ...it, stage: nextStage, intervalDays: nextIntervalDays,
      nextReviewAt: now + nextIntervalDays * DAY_MS, lastReviewedAt: now,
      failCount, lastScore,
    };
  });

  await AsyncStorage.setItem(SRS_KEY, JSON.stringify(updated));
  syncSrsReminder(updated);
  return { nextIntervalDays };
}

function syncSrsReminder(items: SpokenSrsItem[]): void {
  if (items.length === 0) return;
  const earliest = Math.min(...items.map((it) => it.nextReviewAt));
  scheduleNextSpokenReviewReminder(earliest, items.length).catch(() => {});
}

export async function getCombinedChallengeState(): Promise<CombinedChallengeState> {
  const store = await readLessons();
  const count = store.lessons.length;
  const completedSinceLast = Math.max(0, count - store.lastChallengeAtCount);
  const ready = count >= 3 && completedSinceLast >= 3;
  const recent = store.lessons.slice(-3);

  const seedLines: SeedTurn[] = [
    { speaker: 'TUTOR', text: '[COMBINED 3-LESSON CHALLENGE]' },
    ...recent.map((l) => ({
      speaker: l.sceneTitle,
      text: `${l.grammarTopic ? `[${l.grammarTopic}] ` : ''}${l.keyLines.join(' | ')}`,
    })),
  ];

  return {
    ready,
    completedSinceLast: Math.min(3, completedSinceLast),
    targetCount: 3,
    lessons: recent,
    anchorSceneId: recent[recent.length - 1]?.sceneId,
    seedLines,
  };
}

export async function markCombinedChallengeStarted(): Promise<void> {
  const store = await readLessons();
  await AsyncStorage.setItem(
    LESSONS_KEY,
    JSON.stringify({ ...store, lastChallengeAtCount: store.lessons.length })
  );
}
