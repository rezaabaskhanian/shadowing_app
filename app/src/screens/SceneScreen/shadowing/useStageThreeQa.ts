import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import { absUrl } from '../../../api/config';
import {
  getSpeakingLesson,
  sendSpeakingPracticeTurn,
  type PracticePrompt,
} from '../../../api/speakingLesson';
import {
  evaluateStructureAnswer,
  extractGrammarQuestions,
  type StageThreeQuestion,
} from './extractGrammarQuestions';
import {
  getSpeakingTier,
  getTierShortFeedback,
  hasExtendedTierResponse,
  isB1PlusTier,
  isB2PlusTier,
} from './b1ExtendedQa';
import { evaluateQaAttempt } from './matchSemanticIntent';

export type QaQuestionItem = StageThreeQuestion;

export interface QaVerifyResult {
  passed: boolean;
  feedbackFa?: string;
  nativeUpgrade?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * تولید سوالات مرحله سوم با اولویت سوالات واقعی هوش مصنوعی (/speaking-lesson).
 * در صورت نبود سرور یا خطا، به سوالات قطعی گرامری محلی برمی‌گردد.
 */
export function useStageThreeQa(
  sceneId: string | undefined,
  selectedLines: DialogueItem[],
  allDialogueItems: DialogueItem[],
  sceneTitle?: string,
  grammarNote?: GrammarNote,
  sceneLevel?: string,
  rtl = true
) {
  const [aiPrompts, setAiPrompts] = useState<PracticePrompt[] | null>(null);
  const [lessonCefr, setLessonCefr] = useState<string | undefined>(undefined);
  const canUseApi = Boolean(sceneId && UUID_RE.test(sceneId));

  useEffect(() => {
    setAiPrompts(null);
    setLessonCefr(undefined);
    if (!canUseApi || !sceneId) return;

    let cancelled = false;
    getSpeakingLesson(sceneId)
      .then((res) => {
        if (cancelled) return;
        if (res?.lesson?.cefr_level) setLessonCefr(res.lesson.cefr_level);
        const prompts = (res?.lesson?.practice_prompts || [])
          .filter((p) => Boolean(p?.question_en?.trim()))
          .slice(0, 3);
        if (prompts.length > 0) setAiPrompts(prompts);
      })
      .catch(() => {
        // Fallback محلی به صورت خودکار فعال می‌ماند
      });

    return () => {
      cancelled = true;
    };
  }, [sceneId, canUseApi]);

  const tier = getSpeakingTier(lessonCefr || sceneLevel);
  const isExtendedB1 = isB1PlusTier(tier);
  const isB2Plus = isB2PlusTier(tier);

  const fallbackQuestions = useMemo(
    () => extractGrammarQuestions(selectedLines, allDialogueItems, sceneTitle, grammarNote),
    [selectedLines, allDialogueItems, sceneTitle, grammarNote]
  );

  const questions = useMemo<StageThreeQuestion[]>(() => {
    if (!aiPrompts || aiPrompts.length === 0) return fallbackQuestions;
    return aiPrompts.map((p, idx) => {
      const refLine = selectedLines[idx] || selectedLines[0];
      const questionEn = p.question_en.trim();
      const questionFa = (p.question_fa || '').trim() || 'در پاسخ به این سوال چه می‌گویی؟';
      const acceptable = (p.acceptable_examples || []).filter(Boolean);
      return {
        questionEn,
        questionFa,
        hintFa: p.hint_fa || refLine?.translation || undefined,
        speechTextEn: questionEn,
        structureBadge: p.target_pattern || grammarNote?.topic || undefined,
        acceptableAnswers: acceptable,
        fallbackSentence: acceptable[0] || refLine?.dialogue || '',
        fallbackMeaning: refLine?.translation || p.hint_fa || questionFa,
        promptIndex: idx,
        audioUrl: p.audio_url ? absUrl(p.audio_url) : undefined,
      };
    });
  }, [aiPrompts, fallbackQuestions, selectedLines, grammarNote]);

  const verifyAnswer = useCallback(
    async (qIdx: number, evaluation: EvaluationResult): Promise<QaVerifyResult> => {
      const q = questions[qIdx];
      if (!q) return { passed: true };

      const transcript = (evaluation.transcript || '').trim();
      if (isExtendedB1 && transcript && !evaluation.is_estimated && !hasExtendedTierResponse(transcript, tier)) {
        return {
          passed: false,
          feedbackFa: getTierShortFeedback(tier, rtl),
        };
      }

      const candidates = q.acceptableAnswers.length > 0
        ? q.acceptableAnswers
        : [q.fallbackSentence].filter(Boolean);

      const isExact = candidates.some((c) => evaluateQaAttempt(c, evaluation) === 'exact');
      const localFallbackPass = (): boolean => {
        if (isExact) return true;
        if (q.requiredAnyTokens && q.requiredAnyTokens.length > 0) {
          return evaluateStructureAnswer(q, evaluation);
        }
        return candidates.some((c) => evaluateQaAttempt(c, evaluation) === 'intent_ok');
      };

      if (canUseApi && sceneId && q.promptIndex !== undefined) {
        if (isExact && !isB2Plus) return { passed: true };
        if (!transcript && !evaluation.is_estimated) return { passed: false };

        if (transcript) {
          try {
            const turn = await sendSpeakingPracticeTurn(sceneId, {
              text: transcript,
              promptIndex: q.promptIndex,
            });
            const passed = isExtendedB1
              ? Boolean(turn.answer_accepted && !turn.retry_recommended)
              : Boolean(turn.intent_understood || turn.answer_accepted);
            return {
              passed,
              feedbackFa: turn.feedback?.explanation_fa || turn.hint_fa || undefined,
              nativeUpgrade: turn.native_upgrade?.trim() || undefined,
            };
          } catch {
            return { passed: localFallbackPass() };
          }
        }
        return { passed: evaluation.overall_score >= 55 };
      }

      return { passed: localFallbackPass() };
    },
    [questions, canUseApi, sceneId, tier, isExtendedB1, isB2Plus, rtl]
  );

  return { questions, verifyAnswer, tier, isExtendedB1, isB2Plus };
}
