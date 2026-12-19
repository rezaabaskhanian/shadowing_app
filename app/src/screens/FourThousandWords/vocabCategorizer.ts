import type { BackendLeitnerWord } from '../../api/leitner';

export type VocabStatus = 'new' | 'learning' | 'mastered';
export type VocabPos = 'verb' | 'noun' | 'adj';

export interface RawVocabItem {
  word: string;
  meaning_fa: string;
  collocation?: string;
  example?: string;
}

export interface CategorizedVocab extends RawVocabItem {
  status: VocabStatus;
  pos: VocabPos;
  leitnerLevel?: number;
}

export interface VocabStatusCounts {
  total: number;
  newCount: number;
  learningCount: number;
  masteredCount: number;
}

const KNOWN_POS: Record<string, VocabPos> = {
  develop: 'verb',
  focus: 'verb',
  gain: 'verb',
  improve: 'verb',
  learn: 'verb',
  manage: 'verb',
  notice: 'verb',
  organize: 'verb',
  achieve: 'verb',
  balance: 'verb',
  distinguish: 'verb',
  facilitate: 'verb',
  generate: 'verb',
  highlight: 'verb',
  implement: 'verb',
  justify: 'verb',
  maintain: 'verb',
  negotiate: 'verb',
  optimize: 'verb',
  participate: 'verb',
  reinforce: 'verb',
  streamline: 'verb',
  transform: 'verb',
  utilize: 'verb',
  validate: 'verb',
  withstand: 'verb',
  broaden: 'verb',
  collaborate: 'verb',
  effort: 'noun',
  journey: 'noun',
  knowledge: 'noun',
  practice: 'noun',
  quality: 'noun',
  result: 'noun',
  success: 'noun',
  talent: 'noun',
  helpful: 'adj',
  certain: 'adj',
  efficient: 'adj',
  accurate: 'adj',
};

const FA_VERB_ENDINGS = ['کردن', 'شدن', 'دادن', 'یافتن', 'آوردن', 'گرفتن', 'ساختن', 'نمودن', 'داشتن'];

export function buildLeitnerMap(words: BackendLeitnerWord[]): Map<string, BackendLeitnerWord> {
  const map = new Map<string, BackendLeitnerWord>();
  for (const w of words) {
    const key = (w.word || '').trim().toLowerCase();
    if (key && !map.has(key)) {
      map.set(key, w);
    }
  }
  return map;
}

export function classifyWordPos(word: string, meaningFa?: string): VocabPos {
  const w = (word || '').trim().toLowerCase();
  if (KNOWN_POS[w]) return KNOWN_POS[w];

  const m = (meaningFa || '').trim();
  if (m && FA_VERB_ENDINGS.some((end) => m.endsWith(end))) {
    return 'verb';
  }

  if (/(ize|ise|ate|ify|ish|en)$/.test(w) && w.length > 4) return 'verb';
  if (/(ful|less|ous|ive|al|ic|able|ible|ent|ant|ly)$/.test(w) && w.length > 4) return 'adj';
  return 'noun';
}

export function categorizeUnitVocab(
  items: RawVocabItem[],
  leitnerMap: Map<string, BackendLeitnerWord>
): CategorizedVocab[] {
  return (items || []).map((item) => {
    const key = (item.word || '').trim().toLowerCase();
    const entry = leitnerMap.get(key);
    let status: VocabStatus = 'new';
    if (entry) {
      status = entry.level >= 4 ? 'mastered' : 'learning';
    }
    return {
      ...item,
      status,
      pos: classifyWordPos(item.word, item.meaning_fa),
      leitnerLevel: entry?.level,
    };
  });
}

export function countVocabStatuses(list: CategorizedVocab[]): VocabStatusCounts {
  let newCount = 0;
  let learningCount = 0;
  let masteredCount = 0;
  for (const item of list) {
    if (item.status === 'new') newCount += 1;
    else if (item.status === 'learning') learningCount += 1;
    else masteredCount += 1;
  }
  return { total: list.length, newCount, learningCount, masteredCount };
}

export function posGroupLabel(pos: VocabPos, rtl: boolean): string {
  if (pos === 'verb') return rtl ? 'فعل‌ها (Verbs)' : 'Verbs';
  if (pos === 'adj') return rtl ? 'صفت‌ها و قیدها (Adj / Adv)' : 'Adjectives & Adverbs';
  return rtl ? 'اسم‌ها (Nouns)' : 'Nouns';
}

