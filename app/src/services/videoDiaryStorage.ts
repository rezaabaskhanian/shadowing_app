import AsyncStorage from '@react-native-async-storage/async-storage';
import * as RNFS from '@dr.pogodin/react-native-fs';

import { fetchScene } from '../api/scenes';
import type { EvaluationResult, WordScore } from '../api/shadowing';

export type DiaryMode = 'full' | 'keywords';

export interface VideoDiaryEvaluation {
  overallScore: number;
  pronunciationScore: number;
  fluencyScore: number;
  transcript: string;
  words: WordScore[];
  isEstimated: boolean;
}

export interface VideoDiaryEntry {
  id: string;
  videoPath: string;
  weekNumber: number;
  level: string;
  weekTitle: string;
  mode: DiaryMode;
  promptLines: string[];
  targetText: string;
  durationSec: number;
  createdAt: number;
  evaluation?: VideoDiaryEvaluation;
}

const DIARY_DIR = `${RNFS.DocumentDirectoryPath}/video_diary`;
const INDEX_KEY = '@lingoflow_video_diary_v1';
const SRS_KEY = '@lingoflow_spoken_srs_v1';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'and', 'or', 'but',
  'is', 'are', 'am', 'was', 'were', 'be', 'my', 'your', 'our', 'his', 'her',
  'their', 'this', 'that', 'it', 'with', 'from', 'by', 'as', 'do', 'does',
]);

const FALLBACK_SCRIPT = [
  'I usually wake up early and practice English.',
  'Yesterday I stayed home and watched a great movie.',
  "This weekend I'm going to meet my friends.",
  'Speaking out loud every day makes me feel more confident.',
];

export const toFsPath = (value: string): string =>
  value.startsWith('file://') ? value.slice('file://'.length) : value;

export const toFileUri = (value: string): string =>
  value.startsWith('file://') ? value : `file://${value}`;

export function extractKeywordsHint(line: string): string {
  const words = line.trim().split(/\s+/);
  if (words.length <= 3) return line;
  return words
    .map((w, idx) => {
      const clean = w.toLowerCase().replace(/[^a-z']/g, '');
      if (idx === 0 || idx === words.length - 1 || clean.length >= 5 || !STOP_WORDS.has(clean)) {
        return w;
      }
      return `___${w.match(/[.,!?]+$/)?.[0] || ''}`;
    })
    .join(' ');
}

const readIndex = async (): Promise<VideoDiaryEntry[]> => {
  try {
    const raw = await AsyncStorage.getItem(INDEX_KEY);
    return raw ? (JSON.parse(raw) as VideoDiaryEntry[]) : [];
  } catch {
    return [];
  }
};

const writeIndex = (items: VideoDiaryEntry[]): Promise<void> =>
  AsyncStorage.setItem(INDEX_KEY, JSON.stringify(items)).catch(() => {});

export const listVideoDiaryEntries = async (): Promise<VideoDiaryEntry[]> =>
  (await readIndex()).sort((a, b) => b.createdAt - a.createdAt);

export async function saveVideoDiaryEntry(params: {
  sourcePath: string;
  weekNumber: number;
  level: string;
  weekTitle: string;
  mode: DiaryMode;
  promptLines: string[];
  durationSec: number;
}): Promise<VideoDiaryEntry> {
  if (!(await RNFS.exists(DIARY_DIR))) await RNFS.mkdir(DIARY_DIR);
  const createdAt = Date.now();
  const id = `vd_${createdAt}`;
  const fileName = `week-${String(params.weekNumber).padStart(2, '0')}_${createdAt}.mp4`;
  const targetPath = `${DIARY_DIR}/${fileName}`;
  await RNFS.moveFile(toFsPath(params.sourcePath), targetPath);

  const cleanLines = params.promptLines.map((l) => l.trim()).filter(Boolean);
  const entry: VideoDiaryEntry = {
    id,
    videoPath: targetPath,
    weekNumber: params.weekNumber,
    level: params.level || 'A2',
    weekTitle: params.weekTitle || `Week ${params.weekNumber}`,
    mode: params.mode,
    promptLines: cleanLines,
    targetText: cleanLines.join(' '),
    durationSec: Math.max(1, Math.round(params.durationSec)),
    createdAt,
  };
  await writeIndex([entry, ...(await readIndex())]);
  return entry;
}

export async function updateVideoDiaryEvaluation(
  id: string,
  res: EvaluationResult
): Promise<VideoDiaryEntry | null> {
  const prev = await readIndex();
  let updatedEntry: VideoDiaryEntry | null = null;
  const evaluation: VideoDiaryEvaluation = {
    overallScore: Math.round(res.overall_score ?? 0),
    pronunciationScore: Math.round(res.pronunciation_score ?? 0),
    fluencyScore: Math.round(res.fluency_score ?? 0),
    transcript: (res.transcript || '').trim(),
    words: Array.isArray(res.words) ? res.words : [],
    isEstimated: Boolean(res.is_estimated),
  };
  const next = prev.map((item) => {
    if (item.id !== id) return item;
    updatedEntry = { ...item, evaluation };
    return updatedEntry;
  });
  await writeIndex(next);
  return updatedEntry;
}

export async function deleteVideoDiaryEntry(id: string): Promise<void> {
  const prev = await readIndex();
  const target = prev.find((it) => it.id === id);
  if (target) await RNFS.unlink(toFsPath(target.videoPath)).catch(() => {});
  await writeIndex(prev.filter((it) => it.id !== id));
}

export async function buildDiaryPromptLines(params: {
  sceneIds?: string[];
  promptLines?: string[];
}): Promise<string[]> {
  if (params.promptLines?.length) return params.promptLines.slice(0, 4);
  const sceneSet = new Set(params.sceneIds || []);
  try {
    const raw = await AsyncStorage.getItem(SRS_KEY);
    if (raw) {
      const srs = JSON.parse(raw) as { sceneId?: string; sentence?: string }[];
      const matched = sceneSet.size
        ? srs.filter((x) => x.sceneId && sceneSet.has(x.sceneId) && x.sentence)
        : [];
      if (matched.length > 0) return matched.slice(0, 4).map((x) => x.sentence!.trim());
      if (sceneSet.size === 0 && srs.length > 0) {
        const recent = srs.filter((x) => x.sentence).slice(-4);
        if (recent.length > 0) return recent.map((x) => x.sentence!.trim());
      }
    }
  } catch {}

  if (params.sceneIds?.length) {
    try {
      const scene = await fetchScene(params.sceneIds[0]);
      const lines: string[] = [];
      for (const h of scene.hotspots || []) {
        for (const d of h.conversation?.dialogues || []) {
          const txt = (d.english_text || '').trim();
          if (txt && lines.length < 4) lines.push(txt);
        }
        if (lines.length < 4 && h.dialogue?.trim()) lines.push(h.dialogue.trim());
      }
      if (lines.length > 0) return lines.slice(0, 4);
      const ex = (scene.grammarNote?.examples || []).map((e) => e.text.trim()).filter(Boolean);
      if (ex.length > 0) return ex.slice(0, 4);
    } catch {}
  }

  return FALLBACK_SCRIPT;
}
