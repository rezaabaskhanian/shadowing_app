import { useCallback } from 'react';
import type { SceneCore } from './useSceneCore';

/** تعویض مرحله‌ی تمرین و رفتن به جمله/دور بعدی. */
export function useStepFlow(c: SceneCore, playDialogueAt: (idx: number) => void) {
  const { dispatch, recordings, activeIndex, dialogueItems, toast, t, flowMode } = c;
  const { activeStepIndex, setShowResult, setCompletedSteps, autoTimeoutRef } = c;
  const { isShadowingMode, isAutoStep, repeatCount, targetRepeats } = c;

  // ورود به «مقایسه» (idx 3) بدون هیچ ضبطی معنی ندارد. اگر خطِ فعلی ضبط ندارد
  // ولی جای دیگری دارد، مستقیم به اولین جمله‌ی ضبط‌شده می‌پریم.
  const jumpToCompare = useCallback(() => {
    const forceIndex = recordings[activeIndex]
      ? undefined
      : Object.keys(recordings)
          .map(Number)
          .sort((a, b) => a - b)[0];

    dispatch({
      type: 'CHANGE_STEP',
      step: 3,
      items: dialogueItems,
      forceIndex,
      hasRecording: (idx) => !!recordings[idx],
    });
  }, [recordings, activeIndex, dialogueItems, dispatch]);

  const requestStepChange = useCallback(
    (targetIdx: number) => {
      if (targetIdx === 3 && Object.keys(recordings).length === 0) {
        toast.warning(t('recordingRequiredMessage'), { title: t('recordingRequiredTitle') });
        return;
      }
      if (targetIdx === 3) {
        jumpToCompare();
        return;
      }
      dispatch({ type: 'CHANGE_STEP', step: targetIdx, items: dialogueItems });
    },
    [recordings, t, toast, jumpToCompare, dialogueItems, dispatch]
  );

  // رفتن به مرحله‌ی بعد؛ روی مرحله‌ی آخر جلسه تمام‌شده تلقی می‌شود. `markDone`
  // فقط وقتی true است که مرحله واقعاً تمام شده، نه وقتی روی تب دیگری پریده.
  const goToNextStep = useCallback(
    (markDone = true) => {
      if (flowMode === 'smart_flow') {
        if (activeStepIndex === 0) {
          dispatch({ type: 'CHANGE_STEP', step: 1, items: dialogueItems, forceIndex: 0 });
        } else {
          setShowResult(true);
        }
        return;
      }

      if (activeStepIndex === 2 && Object.keys(recordings).length === 0) {
        toast.warning(t('recordingRequiredMessage'), { title: t('recordingRequiredTitle') });
        return;
      }
      if (markDone) {
        setCompletedSteps((prev) => (prev.includes(activeStepIndex) ? prev : [...prev, activeStepIndex]));
      }
      if (activeStepIndex === 2) {
        jumpToCompare();
      } else if (activeStepIndex < 3) {
        dispatch({ type: 'CHANGE_STEP', step: activeStepIndex + 1, items: dialogueItems });
      } else {
        setShowResult(true);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [flowMode, activeStepIndex, recordings, t, toast, jumpToCompare, dialogueItems]
  );

  const handleNextDialogue = useCallback(() => {
    const nextIdx = activeIndex + 1;
    if (nextIdx < dialogueItems.length) {
      playDialogueAt(nextIdx);
      return;
    }

    // ——— یک دور کامل دیالوگ‌ها تمام شد ———
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);

    // فاز ۱ (اکسپلور): targetRepeats بار پخش می‌شود و در پایان متوقف می‌ماند (خودکار وارد شدویینگ نمی‌شود).
    if (!isShadowingMode) {
      if (targetRepeats === 0 || repeatCount < targetRepeats) {
        dispatch({ type: 'NEXT_REPEAT', items: dialogueItems });
      } else {
        dispatch({ type: 'SCENE_FINISHED' });
      }
      return;
    }

    // در smart_flow فقط با پایان مرحله‌ی دوم (تکرار همزمان) به کارنامه می‌رویم.
    if (flowMode === 'smart_flow' && activeStepIndex === 1) {
      goToNextStep(true);
      return;
    }

    // مرحله‌های دست‌کاربر (ضبط/مقایسه): همین‌جا می‌ایستیم تا خودش تصمیم بگیرد.
    if (!isAutoStep) {
      dispatch({ type: 'SCENE_FINISHED' });
      return;
    }

    // تا targetRepeats بار دوباره از اول؛ بعد خودکار مرحله‌ی بعد (۰ = بی‌نهایت).
    if (targetRepeats === 0 || repeatCount < targetRepeats) {
      dispatch({ type: 'NEXT_REPEAT', items: dialogueItems });
    } else {
      goToNextStep();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeIndex,
    dialogueItems,
    isShadowingMode,
    isAutoStep,
    repeatCount,
    targetRepeats,
    playDialogueAt,
    goToNextStep,
    flowMode,
    activeStepIndex,
  ]);

  return { jumpToCompare, requestStepChange, goToNextStep, handleNextDialogue };
}

