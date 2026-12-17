import { useCallback, useMemo } from 'react';
import { ttsStop } from '../sceneTts';
import type { SceneCore } from './useSceneCore';

/** ناوبری بین دیالوگ‌ها و هات‌اسپات‌ها، انتخاب خط و کنترل پخش. */
export function useDialogueNavigation(c: SceneCore, playDialogueAt: (idx: number) => void) {
  const { activeIndex, sceneHotspots, dialogueItems, activeStepIndex, flowMode } = c;
  const { clearPromptTimers, setShadowPromptState, playing, sceneFinished, dispatch } = c;

  const handlePrevDialogue = useCallback(() => {
    playDialogueAt(activeIndex > 0 ? activeIndex - 1 : 0);
  }, [activeIndex, playDialogueAt]);

  // اندیس هات‌اسپاتی که خط دیالوگ فعلی به آن تعلق دارد.
  const activeHotspotIndex = useMemo(
    () =>
      Math.max(
        0,
        sceneHotspots.findIndex((hs) => hs.id === dialogueItems[activeIndex]?.hotspotId)
      ),
    [sceneHotspots, dialogueItems, activeIndex]
  );

  // پرش به اولین خط دیالوگِ یک هات‌اسپات مشخص.
  const goToHotspot = useCallback(
    (hotspotIdx: number) => {
      const target = sceneHotspots[hotspotIdx];
      if (!target) return;
      const firstIdx = dialogueItems.findIndex((d) => d.hotspotId === target.id);
      if (firstIdx === -1) return;
      playDialogueAt(firstIdx);
    },
    [sceneHotspots, dialogueItems, playDialogueAt]
  );

  const handleReplay = useCallback(() => {
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt]);

  const handleReplayCurrent = useCallback(() => {
    clearPromptTimers();
    setShadowPromptState('idle');
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt, clearPromptTimers, setShadowPromptState]);

  const handleStartMumbling = useCallback(() => {
    ttsStop();
    setShadowPromptState('mumbling');
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt, setShadowPromptState]);

  const selectLine = useCallback(
    (lineIndex: number) => {
      if (lineIndex < 0 || lineIndex >= dialogueItems.length) return;
      if (activeStepIndex === 2 || (flowMode === 'smart_flow' && activeStepIndex === 1)) {
        clearPromptTimers();
        setShadowPromptState('idle');
        playDialogueAt(lineIndex);
      } else {
        dispatch({ type: 'SELECT_LINE', index: lineIndex, items: dialogueItems });
      }
    },
    [
      dialogueItems,
      activeStepIndex,
      flowMode,
      clearPromptTimers,
      setShadowPromptState,
      playDialogueAt,
      dispatch,
    ]
  );

  const togglePlay = useCallback(() => {
    if (!playing && sceneFinished) {
      dispatch({ type: 'RESTART_LESSON', items: dialogueItems });
      return;
    }
    dispatch({ type: playing ? 'PAUSE' : 'RESUME' });
  }, [dispatch, playing, sceneFinished, dialogueItems]);

  return {
    handlePrevDialogue,
    activeHotspotIndex,
    goToHotspot,
    handleReplay,
    handleReplayCurrent,
    handleStartMumbling,
    selectLine,
    togglePlay,
  };
}

