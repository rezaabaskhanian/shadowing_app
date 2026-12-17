import { useCallback, useEffect, useRef, useState, type Dispatch } from 'react';
import type { PlaybackAction } from '../playbackReducer';
import type { ShadowPromptState } from '../sceneConstants';
import { ttsStop } from '../sceneTts';

/**
 * جریان سایه‌زنی تعاملی هوشمند (آماده‌ای؟ ← شمارش معکوس ← ضبط ← بازخورد) و
 * همه‌ی تایمرهای صفحه که باید موقع خروج پاک شوند.
 */
export function useShadowPrompt(dispatch: Dispatch<PlaybackAction>) {
  const autoTimeoutRef = useRef<any>(null);
  const maxRecordTimeoutRef = useRef<any>(null);
  const [shadowPromptState, setShadowPromptState] = useState<ShadowPromptState>('idle');
  const [, setHasConfirmedReady] = useState<boolean>(false);
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const countdownTimerRef = useRef<any>(null);
  const feedbackTimerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
      if (maxRecordTimeoutRef.current) clearTimeout(maxRecordTimeoutRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      ttsStop();
    };
  }, []);

  /** پاک کردن تایمرهای شمارش معکوس و بازخورد. */
  const clearPromptTimers = useCallback(() => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
  }, []);

  // شروع شمارش معکوس و سپس ضبط خودکار
  const startCountdownAndRecord = useCallback(
    (initialCount: number) => {
      clearPromptTimers();
      setShadowPromptState('countdown');
      setCountdownNum(initialCount);

      let count = initialCount;
      countdownTimerRef.current = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setCountdownNum(count);
        } else {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
          setShadowPromptState('recording');
          dispatch({ type: 'START_RECORD', withReference: false });
        }
      }, 1000);
    },
    [clearPromptTimers, dispatch]
  );

  return {
    autoTimeoutRef,
    maxRecordTimeoutRef,
    countdownTimerRef,
    feedbackTimerRef,
    shadowPromptState,
    setShadowPromptState,
    setHasConfirmedReady,
    countdownNum,
    clearPromptTimers,
    startCountdownAndRecord,
  };
}
