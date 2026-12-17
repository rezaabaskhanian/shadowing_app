import type { EvaluationResult } from '../../../api/shadowing';

export type QaMatchOutcome = 'exact' | 'intent_ok' | 'wrong';

const FILLER_WORDS = new Set([
  'a', 'an', 'the', 'oh', 'well', 'um', 'uh', 'hey', 'hi', 'hello',
  'great', 'okay', 'ok', 'please', 'actually', 'so', 'just', 'very',
  'really', 'right', 'now', 'then', 'there', 'here', 'to', 'of', 'for',
  'in', 'on', 'at', 'by', 'with', 'from', 'and', 'or', 'but', 'is',
  'am', 'are', 'was', 'were', 'be', 'do', 'does', 'did', 'it', 'this', 'that',
]);

/** خوشه‌های هم‌معنی مکالمه‌ای تا اگر کاربر با بیان خودش منظور را رساند قبول شود. */
const SYNONYM_CLUSTERS: string[][] = [
  ['can', 'could', 'may', 'able', 'possible', 'allowed'],
  ['want', 'like', 'need', 'have', 'get', 'take', 'order', 'prefer'],
  ['pay', 'payment', 'paying', 'charge', 'settle'],
  ['card', 'credit', 'debit', 'visa'],
  ['bill', 'check', 'total', 'receipt'],
  ['cost', 'price', 'much'],
  ['where', 'location', 'find', 'way', 'direction'],
  ['thank', 'thanks', 'appreciate', 'grateful'],
  ['sorry', 'apologize', 'excuse', 'pardon'],
  ['help', 'assist', 'hand'],
  ['yes', 'yeah', 'yep', 'sure', 'certainly', 'definitely', 'course', 'alright'],
  ['no', 'nope', 'afraid'],
  ['recommend', 'suggest', 'best', 'popular', 'special'],
  ['menu', 'list'],
  ['table', 'seat', 'reservation', 'book', 'reserve'],
  ['drink', 'beverage', 'water', 'coffee', 'tea'],
];

const WORD_TO_CLUSTER = new Map<string, number>();
SYNONYM_CLUSTERS.forEach((group, idx) => {
  group.forEach((w) => WORD_TO_CLUSTER.set(w, idx));
});

function simpleStem(word: string): string {
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

export function normalizeTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bcan't\b/g, 'can not')
    .replace(/\bwanna\b/g, 'want to')
    .replace(/\bgonna\b/g, 'going to')
    .replace(/\bgotta\b/g, 'got to')
    .replace(/n't\b/g, ' not')
    .replace(/'ve\b/g, ' have')
    .replace(/'re\b/g, ' are')
    .replace(/'m\b/g, ' am')
    .replace(/'ll\b/g, ' will')
    .replace(/'d\b/g, ' would')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function tokenMatchesConcept(targetTok: string, spokenTokens: string[]): boolean {
  const tStem = simpleStem(targetTok);
  const tCluster = WORD_TO_CLUSTER.get(targetTok) ?? WORD_TO_CLUSTER.get(tStem);

  return spokenTokens.some((sp) => {
    if (sp === targetTok) return true;
    const sStem = simpleStem(sp);
    if (sStem === tStem) return true;
    if (tCluster !== undefined) {
      const sCluster = WORD_TO_CLUSTER.get(sp) ?? WORD_TO_CLUSTER.get(sStem);
      if (sCluster === tCluster) return true;
    }
    return false;
  });
}

function extractSpokenTokens(evaluation: EvaluationResult): string[] {
  if (evaluation.transcript && evaluation.transcript.trim()) {
    return normalizeTokens(evaluation.transcript);
  }
  if (evaluation.words && evaluation.words.length > 0) {
    const heard = evaluation.words
      .filter((w) => w.status !== 'missing' && w.score >= 45)
      .map((w) => w.heard || w.word)
      .join(' ');
    return normalizeTokens(heard);
  }
  return [];
}

/** ارزیابی پله‌های حذف کلمه (۳ کلمه، ۵ کلمه، جمله کامل): درست = سبز، غلط = قرمز. */
export function evaluateClozeAttempt(
  targetText: string,
  evaluation: EvaluationResult
): boolean {
  if (evaluation.is_estimated) {
    return evaluation.overall_score >= 60;
  }
  if (evaluation.overall_score >= 62) return true;

  const targetTokens = normalizeTokens(targetText);
  const spokenTokens = extractSpokenTokens(evaluation);
  if (targetTokens.length === 0 || spokenTokens.length === 0) return false;

  const exactHits = targetTokens.filter((t) =>
    spokenTokens.some((s) => simpleStem(s) === simpleStem(t))
  ).length;
  return exactHits / targetTokens.length >= 0.68;
}

/**
 * ارزیابی پاسخ سوال‌وجواب:
 *  - exact: دقیق همان جمله را گفت
 *  - intent_ok: منظور را رساند (با جمله‌بندی متفاوت یا هم‌معنی) -> قبول است + نمایش «جواب این میشه»
 *  - wrong: منظور را نرساند -> قرمز + ارسال به لایتنر
 */
export function evaluateQaAttempt(
  targetText: string,
  evaluation: EvaluationResult
): QaMatchOutcome {
  const targetTokens = normalizeTokens(targetText);
  const spokenTokens = extractSpokenTokens(evaluation);

  if (evaluation.is_estimated) {
    return evaluation.overall_score >= 60 ? 'exact' : 'wrong';
  }
  if (targetTokens.length === 0) return 'exact';

  const exactHits = targetTokens.filter((t) =>
    spokenTokens.some((s) => simpleStem(s) === simpleStem(t))
  ).length;
  const exactRatio = exactHits / targetTokens.length;

  if (exactRatio >= 0.82 || (evaluation.overall_score >= 78 && exactRatio >= 0.65)) {
    return 'exact';
  }

  // استخراج کلمات محتواییِ حاملِ منظور اصلی جمله
  const contentTargets = targetTokens.filter((t) => !FILLER_WORDS.has(t));
  const coreTargets = contentTargets.length > 0 ? contentTargets : targetTokens;

  if (spokenTokens.length === 0) {
    return evaluation.overall_score >= 52 ? 'intent_ok' : 'wrong';
  }

  const conceptHits = coreTargets.filter((t) => tokenMatchesConcept(t, spokenTokens)).length;
  const conceptRatio = conceptHits / coreTargets.length;

  if (
    conceptRatio >= 0.55 ||
    (coreTargets.length <= 2 && conceptHits >= 1) ||
    exactRatio >= 0.52 ||
    evaluation.overall_score >= 50
  ) {
    return 'intent_ok';
  }

  return 'wrong';
}

