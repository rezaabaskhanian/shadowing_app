import { useCallback } from 'react';
import { PLAY_ALL_GAP_MS } from '../sceneConstants';
import type { SceneCore } from './useSceneCore';

/** پخش صدای مرجع، ضبط تک‌جمله و پخش پشت‌سرهمِ همه‌ی ضبط‌های صحنه. */
export function useRecordingPlayback(c: SceneCore) {
  const { recordings, dialogueItems, dispatch, playAllQueue } = c;

  const playRecordingOfLine = useCallback(
    (lineIndex: number) => {
      const rec = recordings[lineIndex];
      if (!rec) return;
      dispatch({
        type: 'PLAY_RECORDING',
        index: lineIndex,
        items: dialogueItems,
        filePath: rec.filePath,
      });
    },
    [recordings, dialogueItems, dispatch]
  );

  const playOriginalOfLine = useCallback(() => {
    dispatch({ type: 'PLAY_ORIGINAL' });
  }, [dispatch]);

  const playAllRecordings = useCallback(() => {
    const recorded = dialogueItems.map((_, idx) => idx).filter((idx) => recordings[idx]);
    if (recorded.length === 0) return;
    dispatch({ type: 'PLAY_ALL', queue: recorded.slice(1) });
    playRecordingOfLine(recorded[0]);
  }, [dialogueItems, recordings, dispatch, playRecordingOfLine]);

  const stopPlayAll = useCallback(() => {
    dispatch({ type: 'STOP_PLAY_ALL' });
  }, [dispatch]);

  const handleRecordedPlaybackEnd = useCallback(() => {
    const next = playAllQueue[0];
    if (next === undefined) return;
    dispatch({ type: 'SHIFT_PLAY_ALL' });
    setTimeout(() => playRecordingOfLine(next), PLAY_ALL_GAP_MS);
  }, [playAllQueue, dispatch, playRecordingOfLine]);

  return {
    playRecordingOfLine,
    playOriginalOfLine,
    playAllRecordings,
    stopPlayAll,
    handleRecordedPlaybackEnd,
  };
}

