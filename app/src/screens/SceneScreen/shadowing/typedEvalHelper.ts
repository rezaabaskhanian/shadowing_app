import type { EvaluationResult, WordScore } from '../../../api/shadowing';
import { normalizeTokens } from './matchSemanticIntent';

function simpleStem(word: string): string {
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith('es')) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

export function buildTypedEvaluation(
  targetText: string,
  typedText: string
): EvaluationResult {
  const cleanTarget = targetText.trim();
  const cleanTyped = typedText.trim();
  const rawWords = cleanTarget ? cleanTarget.split(/\s+/) : [];
  const typedTokens = normalizeTokens(cleanTyped);
  const remaining = [...typedTokens];

  const words: WordScore[] = rawWords.map((rawWord, index) => {
    const normList = normalizeTokens(rawWord);
    const norm = normList[0] || rawWord.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!norm) {
      return { word: rawWord, index, score: 100, status: 'ok', heard: rawWord };
    }

    const exactIdx = remaining.indexOf(norm);
    if (exactIdx !== -1) {
      const heard = remaining.splice(exactIdx, 1)[0];
      return { word: rawWord, index, score: 100, status: 'ok', heard };
    }

    const tStem = simpleStem(norm);
    const weakIdx = remaining.findIndex((tok) => {
      if (tok.length < 4 && norm.length < 4) return false;
      const sStem = simpleStem(tok);
      return (
        sStem === tStem ||
        (tok.length >= 4 && norm.startsWith(tok.slice(0, 4))) ||
        (norm.length >= 4 && tok.startsWith(norm.slice(0, 4)))
      );
    });
    if (weakIdx !== -1) {
      const heard = remaining.splice(weakIdx, 1)[0];
      return { word: rawWord, index, score: 65, status: 'weak', heard };
    }

    return { word: rawWord, index, score: 0, status: 'missing' };
  });

  const totalScore =
    words.length > 0
      ? Math.round(words.reduce((sum, w) => sum + w.score, 0) / words.length)
      : cleanTyped
        ? 100
        : 0;

  return {
    target_text: cleanTarget,
    pronunciation_score: totalScore,
    fluency_score: totalScore,
    overall_score: totalScore,
    transcript: cleanTyped,
    words,
    is_estimated: false,
  };
}

