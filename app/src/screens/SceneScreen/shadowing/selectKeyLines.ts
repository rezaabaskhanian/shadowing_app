import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import { matchPhrasalVerbs } from '../../../data/phrasalVerbs';

export const KEY_SHADOWING_LINES_COUNT = 3;

const TOPIC_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'about',
  'your', 'have', 'has', 'had', 'use', 'using', 'used', 'form', 'tense',
  'simple', 'present', 'past', 'future', 'english', 'grammar', 'verb',
  'verbs', 'sentence', 'sentences', 'how', 'when', 'what', 'where',
]);

const HIGH_VALUE_GRAMMAR_RE =
  /\b(always|usually|sometimes|often|never|rarely|would like|'d like|could i|can i|can you|should|have to|need to|must|used to|going to|gonna|if|because|although|while|when|have been|has been|never been)\b|'ve\b/i;

const EVERYDAY_FRAME_RE =
  /\b(i'd like|i would like|can i|can you|could you|how much|where is|where's|do you|what time|i usually|i always|i need|let's|how about|excuse me|i'm looking for)\b/i;

function normalizeSimple(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTopicTokens(topic?: string): string[] {
  return normalizeSimple(topic || '')
    .split(' ')
    .filter((tok) => tok.length >= 3 && !TOPIC_STOP_WORDS.has(tok));
}

function scoreLine(
  item: DialogueItem,
  exampleSet: Set<string>,
  topicTokens: string[]
): number {
  const raw = (item.dialogue || '').trim();
  const norm = normalizeSimple(raw);
  const words = raw.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  let score = 0;

  if (norm && exampleSet.has(norm)) score += 10;
  if (topicTokens.some((tok) => norm.includes(tok))) score += 6;
  if (HIGH_VALUE_GRAMMAR_RE.test(raw)) score += 5;

  if (wordCount <= 2) score -= 10;
  else if (wordCount >= 4 && wordCount <= 12) score += 6;
  else if (wordCount === 3) score += 3;
  else if (wordCount > 16) score -= 2;

  if (EVERYDAY_FRAME_RE.test(raw)) score += 4;
  if (raw.includes('?')) score += 2;

  if (item.phrases && item.phrases.length > 0) score += 5;
  if (matchPhrasalVerbs(raw).length > 0) score += 5;
  if (item.words && item.words.length > 0) score += Math.min(6, item.words.length * 2);

  return score;
}

/**
 * انتخاب قطعی و متوازن ۳ جمله‌ی کلیدی از کل صحنه:
 * اگر صحنه چند بخش (hotspot) داشته باشد، از هر بخش بهترین جمله را به صورت
 * چرخشی (round-robin) برمی‌دارد تا کل موقعیت مکالمه پوشش داده شود.
 */
export function selectKeyShadowingLines(
  items: DialogueItem[],
  maxLines = KEY_SHADOWING_LINES_COUNT,
  grammarNote?: GrammarNote
): DialogueItem[] {
  if (items.length === 0) return [];

  const multiWord = items.filter(
    (it) => (it.dialogue || '').trim().split(/\s+/).filter(Boolean).length >= 2
  );
  const pool = multiWord.length >= Math.min(3, items.length) ? multiWord : items;
  if (pool.length <= maxLines) return pool;

  const exampleSet = new Set(
    (grammarNote?.examples || []).map((ex) => normalizeSimple(ex.text)).filter(Boolean)
  );
  const topicTokens = getTopicTokens(grammarNote?.topic);

  const scored = pool.map((item, index) => ({
    index,
    hotspotKey: item.hotspotId || '__default__',
    score: scoreLine(item, exampleSet, topicTokens),
  }));

  const groupOrder: string[] = [];
  const groups = new Map<string, Array<{ index: number; score: number }>>();
  for (const s of scored) {
    if (!groups.has(s.hotspotKey)) {
      groupOrder.push(s.hotspotKey);
      groups.set(s.hotspotKey, []);
    }
    groups.get(s.hotspotKey)!.push({ index: s.index, score: s.score });
  }

  for (const key of groupOrder) {
    groups.get(key)!.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index));
  }

  const chosenIndices = new Set<number>();
  let cursor = 0;
  let pickedAny = true;
  while (chosenIndices.size < maxLines && pickedAny) {
    pickedAny = false;
    for (const key of groupOrder) {
      if (chosenIndices.size >= maxLines) break;
      const list = groups.get(key)!;
      if (cursor < list.length) {
        chosenIndices.add(list[cursor].index);
        pickedAny = true;
      }
    }
    cursor += 1;
  }

  return pool.filter((_, idx) => chosenIndices.has(idx));
}
