import { useCallback, useMemo, useState } from 'react';
import type { EvaluationResult } from '../../../api/shadowing';

export interface StitchSessionStatsSummary {
  hasRealScores: boolean;
  avgPronunciation: number;
  avgFluency: number;
  leitnerCount: number;
  weakWords: string[];
  lineScores: Record<number, number>;
}

const cleanWord = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

export function useStitchSessionStats() {
  const [lineEvals, setLineEvals] = useState<Record<number, EvaluationResult>>({});
  const [leitnerCount, setLeitnerCount] = useState(0);
  const [weakWordList, setWeakWordList] = useState<string[]>([]);

  const recordLineEval = useCallback((lineIdx: number, ev: EvaluationResult) => {
    if (ev.is_estimated) return;
    setLineEvals((prev) => ({ ...prev, [lineIdx]: ev }));

    const flagged = (ev.words || [])
      .filter((w) => w.status === 'weak' || w.status === 'missing')
      .map((w) => w.word.replace(/^[.,!?;:"']+|[.,!?;:"']+$/g, '').trim())
      .filter((w) => w.length > 0);
    if (flagged.length === 0) return;

    setWeakWordList((prev) => {
      const seen = new Set(prev.map(cleanWord));
      const next = [...prev];
      for (const word of flagged) {
        const key = cleanWord(word);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        next.push(word);
        if (next.length >= 8) break;
      }
      return next;
    });
  }, []);

  const recordLeitnerAdd = useCallback(() => {
    setLeitnerCount((n) => n + 1);
  }, []);

  const resetStats = useCallback(() => {
    setLineEvals({});
    setLeitnerCount(0);
    setWeakWordList([]);
  }, []);

  const summary = useMemo<StitchSessionStatsSummary>(() => {
    const entries = Object.entries(lineEvals);
    if (entries.length === 0) {
      return {
        hasRealScores: false,
        avgPronunciation: 0,
        avgFluency: 0,
        leitnerCount,
        weakWords: weakWordList,
        lineScores: {},
      };
    }
    let pronSum = 0;
    let fluSum = 0;
    const lineScores: Record<number, number> = {};
    for (const [idxStr, ev] of entries) {
      pronSum += ev.pronunciation_score;
      fluSum += ev.fluency_score;
      lineScores[Number(idxStr)] = Math.round(ev.overall_score);
    }
    return {
      hasRealScores: true,
      avgPronunciation: Math.round(pronSum / entries.length),
      avgFluency: Math.round(fluSum / entries.length),
      leitnerCount,
      weakWords: weakWordList,
      lineScores,
    };
  }, [lineEvals, leitnerCount, weakWordList]);

  return { recordLineEval, recordLeitnerAdd, resetStats, summary };
}

