import { useCallback, useMemo } from 'react';
import type { EvaluationResult } from '../../../api/shadowing';
import { sceneKeys } from '../../../data/ScenesContext';
import { track } from '../../../services/analytics';
import { markTodayChallengeCompleted } from '../../CurriculumMap/ShadowingChallengeModal';
import type { SceneCore } from './useSceneCore';

/** محاسبه نمرات پایان جلسه، شروع دوباره درس و اعلام اتمام درس. */
export function useSessionCompletion(c: SceneCore) {
  const { evaluations, dialogueItems, setShowResult, dispatch } = c;
  const { queryClient, scenarioId, toast, language, setLessonCompleteVisible } = c;

  const sessionScores = useMemo(() => {
    const real = Object.values(evaluations).filter((e) => !e.is_estimated);
    if (real.length === 0) {
      return { hasEvaluations: false, score: 0, pronunciation: 0, fluency: 0, rhythm: 0 };
    }
    const avg = (pick: (e: EvaluationResult) => number) =>
      Math.round(real.reduce((sum, e) => sum + pick(e), 0) / real.length);
    const fluency = avg((e) => e.fluency_score);
    return {
      hasEvaluations: true,
      score: avg((e) => e.overall_score),
      pronunciation: avg((e) => e.pronunciation_score),
      fluency,
      rhythm: fluency,
    };
  }, [evaluations]);

  const gradableIndexes = useMemo(
    () =>
      dialogueItems
        .map((item, idx) => (item.dialogueId ? idx : -1))
        .filter((idx) => idx !== -1),
    [dialogueItems]
  );

  const comparedCount = useMemo(
    () => gradableIndexes.reduce((n, idx) => (evaluations[idx] ? n + 1 : n), 0),
    [gradableIndexes, evaluations]
  );

  const sessionResultLines = useMemo(
    () =>
      gradableIndexes
        .filter((idx) => evaluations[idx])
        .map((idx) => ({
          dialogue: dialogueItems[idx].dialogue,
          translation: dialogueItems[idx].translation,
          evaluation: evaluations[idx],
        })),
    [gradableIndexes, evaluations, dialogueItems]
  );

  const restartLesson = useCallback(() => {
    setShowResult(false);
    dispatch({ type: 'RESTART_LESSON', items: dialogueItems });
  }, [setShowResult, dispatch, dialogueItems]);

  const handleFinishLesson = useCallback(() => {
    const total = gradableIndexes.length;
    if (total > 0 && comparedCount === total) {
      queryClient.invalidateQueries({ queryKey: sceneKeys.all });
      track('scene_completed', scenarioId ? String(scenarioId) : undefined);
      markTodayChallengeCompleted().catch(() => {});
    } else if (comparedCount > 0) {
      queryClient.invalidateQueries({ queryKey: sceneKeys.all });
      toast.info(
        language === 'fa'
          ? `پیشرفت شما ذخیره شد (${comparedCount} از ${total} جمله) — بقیه را بعداً ادامه بده`
          : `Progress saved (${comparedCount}/${total} lines) — continue the rest anytime`
      );
    }
    setLessonCompleteVisible(true);
  }, [gradableIndexes, comparedCount, queryClient, toast, language, scenarioId, setLessonCompleteVisible]);

  const markStitchSessionCompleted = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: sceneKeys.all });
    track('scene_completed', scenarioId ? String(scenarioId) : undefined);
    markTodayChallengeCompleted().catch(() => {});
  }, [queryClient, scenarioId]);

  return {
    sessionScores,
    sessionResultLines,
    restartLesson,
    handleFinishLesson,
    markStitchSessionCompleted,
  };
}

