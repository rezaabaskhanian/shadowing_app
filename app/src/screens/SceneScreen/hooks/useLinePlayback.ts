import { useCallback, useEffect, useRef } from 'react';
import { ttsStop } from '../sceneTts';
import type { SceneCore } from './useSceneCore';

/** حداکثر زمان ضبط تا اگر کاربر فراموش کرد، ضبط بی‌پایان نماند. */
const MAX_RECORD_MS = 15000;

/** پخش جمله‌ها و شروع/توقف ضبط. */
export function useLinePlayback(c: SceneCore) {
  const { dispatch, dialogueItems, activeIndex, playing, actionCommand } = c;
  const { autoTimeoutRef, maxRecordTimeoutRef, startCountdownAndRecord } = c;
  const { setSaveState, setSavedFileName, requireAuthForSecondScene } = c;
  const { setHasConfirmedReady, handleCloseIntroGuide } = c;

  const handleConfirmReady = useCallback(() => {
    if (requireAuthForSecondScene()) return;
    setHasConfirmedReady(true);
    startCountdownAndRecord(3);
  }, [requireAuthForSecondScene, startCountdownAndRecord, setHasConfirmedReady]);

  const handleStopRecord = useCallback(() => {
    dispatch({ type: 'STOP_RECORD' });
  }, [dispatch]);

  // «گوش بده و ضبط کن»: با تمام شدن پخش، شمارش معکوسِ ضبط شروع می‌شود.
  const autoRecordAfterPlayRef = useRef(false);
  const wasPlayingRef = useRef(false);
  useEffect(() => {
    if (wasPlayingRef.current && !playing && autoRecordAfterPlayRef.current) {
      autoRecordAfterPlayRef.current = false;
      startCountdownAndRecord(2);
    }
    wasPlayingRef.current = playing;
  }, [playing, startCountdownAndRecord]);

  useEffect(() => {
    if (actionCommand === 'start_record') {
      if (maxRecordTimeoutRef.current) clearTimeout(maxRecordTimeoutRef.current);
      maxRecordTimeoutRef.current = setTimeout(() => {
        dispatch({ type: 'STOP_RECORD' });
      }, MAX_RECORD_MS);
    } else {
      if (maxRecordTimeoutRef.current) clearTimeout(maxRecordTimeoutRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionCommand]);

  /**
   * تنها نقطه‌ای که خط دیالوگ فعال را عوض و صدایش را پخش می‌کند. همه‌ی مسیرها
   * (بعدی، قبلی، پرش به هات‌اسپات، شروع دوباره‌ی دور) از همین‌جا رد می‌شوند.
   */
  const playDialogueAt = useCallback(
    (idx: number) => {
      ttsStop();
      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
      if (!dialogueItems[idx]) return;
      // نوار «ذخیره شد» مال جمله‌ی قبلی است؛ با عوض‌شدن جمله باید برود.
      setSaveState('idle');
      setSavedFileName(null);
      dispatch({ type: 'PLAY_LINE', index: idx, items: dialogueItems });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dialogueItems]
  );

  const handleListenAndRecord = useCallback(() => {
    if (requireAuthForSecondScene()) return;
    autoRecordAfterPlayRef.current = true;
    playDialogueAt(activeIndex);
  }, [requireAuthForSecondScene, playDialogueAt, activeIndex]);

  // بستن راهنما داخل صحنه: پخش صدا و حرکت صحنه شروع می‌شود.
  const handleCloseGuide = useCallback(() => {
    handleCloseIntroGuide();
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt, handleCloseIntroGuide]);

  return {
    handleConfirmReady,
    handleStopRecord,
    playDialogueAt,
    handleListenAndRecord,
    handleCloseGuide,
  };
}
