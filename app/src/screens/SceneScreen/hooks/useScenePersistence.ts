import { useCallback, useEffect, useRef, useState } from 'react';
import { listRecordings } from '../../../services/RecordingsService';
import { DEFAULT_LINE_SECONDS } from '../sceneConstants';
import type { SceneCore } from './useSceneCore';

/**
 * مدیریت آشکارسازی متن در مرحله ضبط، ریست state هنگام تعویض صحنه،
 * و بازیابی ضبط‌های محلی و نمره‌های بک‌اند پس از لود صحنه.
 */
export function useScenePersistence(c: SceneCore) {
  const { activeStepIndex, activeIndex, scenarioId, dialogueItems, scenario, dispatch } = c;
  const {
    setShowResult,
    setLessonCompleteVisible,
    setInScene,
    setShowAllDialogues,
    setCompletedSteps,
    setShadowPromptState,
    setRecordings,
    setEvaluations,
    setEvalStates,
    setEvalErrors,
    setSaveState,
    setSavedFileName,
  } = c;

  const [textRevealed, setTextRevealed] = useState(false);
  const revealedLinesRef = useRef<Set<number>>(new Set());

  const toggleRevealText = useCallback(() => {
    setTextRevealed((prev) => !prev);
  }, []);

  useEffect(() => {
    if (activeStepIndex === 2 && textRevealed) {
      revealedLinesRef.current.add(activeIndex);
    }
  }, [activeStepIndex, textRevealed, activeIndex]);

  // پاک‌سازی کامل داده‌های کلیدخورده به اندیس جمله هنگام تعویض صحنه
  useEffect(() => {
    dispatch({ type: 'RESET_SCENE' });
    setShowResult(false);
    setLessonCompleteVisible(false);
    setInScene(false);
    setShowAllDialogues(false);
    setCompletedSteps([]);
    setShadowPromptState('idle');
    setRecordings({});
    setEvaluations({});
    setTextRevealed(false);
    revealedLinesRef.current = new Set();
    setEvalStates({});
    setEvalErrors({});
    setSaveState('idle');
    setSavedFileName(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId]);

  // بازیابی فایل‌های ضبط‌شده‌ی محلی و نمره‌های قبلی سرور
  useEffect(() => {
    if (dialogueItems.length === 0) return;
    let mounted = true;

    (async () => {
      const sceneIdForFiles = String(scenarioId ?? scenario?.id ?? '');
      let localByLine = new Map<number, { path: string; mimeType: string }>();
      try {
        const saved = await listRecordings(sceneIdForFiles);
        localByLine = new Map(
          saved.map((m) => [m.lineNumber - 1, { path: m.path, mimeType: m.mimeType }])
        );
      } catch {}
      if (!mounted) return;

      setRecordings((prev) => {
        const next = { ...prev };
        let changed = false;
        localByLine.forEach((meta, idx) => {
          if (!next[idx]) {
            next[idx] = {
              filePath: meta.path,
              mimeType: meta.mimeType,
              duration: DEFAULT_LINE_SECONDS,
            };
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      setEvaluations((prev) => {
        const next = { ...prev };
        let changed = false;
        dialogueItems.forEach((item, idx) => {
          if (item.is_completed && item.score != null && !next[idx]) {
            next[idx] = {
              target_text: item.dialogue,
              pronunciation_score: item.score,
              fluency_score: item.score,
              overall_score: item.score,
              is_estimated: false,
            };
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      setEvalStates((prev) => {
        const next = { ...prev };
        let changed = false;
        dialogueItems.forEach((item, idx) => {
          if (item.is_completed && item.score != null && next[idx] !== 'done') {
            next[idx] = 'done';
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    })();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogueItems, scenarioId, scenario]);

  return { textRevealed, revealedLinesRef, toggleRevealText };
}

