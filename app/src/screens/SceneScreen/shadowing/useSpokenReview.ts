import { useCallback, useEffect, useRef, useState } from 'react';
import { evaluateRecording } from '../../../api/shadowing';
import { recordSpokenSrsResult, type SpokenSrsItem } from '../../../data/spokenSrs';
import { recordSpokenUtterance } from '../../../data/spokenVolume';
import { recordWeakWordsFromEvaluation } from '../../../data/weakWords';
import { ensureMicPermission } from '../../../services/micPermission';
import { ttsStop, ttsStopThenSpeak } from '../sceneTts';
import { evaluateClozeAttempt, evaluateQaAttempt } from './matchSemanticIntent';

export type ReviewAudioCmd = 'none' | 'start_record' | 'stop_record' | 'play_original';

export function useSpokenReview(visible: boolean, initialItems: SpokenSrsItem[]) {
  const [index, setIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [checking, setChecking] = useState(false);
  const [passed, setPassed] = useState<boolean | null>(null);
  const [errorFa, setErrorFa] = useState<string | null>(null);
  const [nextDays, setNextDays] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [audioCmd, setAudioCmd] = useState<ReviewAudioCmd>('none');
  const [audioNonce, setAudioNonce] = useState(0);
  const recordStartRef = useRef(0);

  const currentItem = initialItems[index];

  const resetCard = useCallback(() => {
    setRecording(false);
    setChecking(false);
    setPassed(null);
    setErrorFa(null);
    setNextDays(null);
  }, []);

  useEffect(() => {
    if (!visible) {
      ttsStop();
      setAudioCmd('none');
      return;
    }
    setIndex(0);
    setDone(initialItems.length === 0);
    resetCard();
  }, [visible, initialItems, resetCard]);

  useEffect(() => {
    if (!visible || done || !currentItem) return;
    ttsStopThenSpeak(currentItem.promptEn);
  }, [visible, done, index, currentItem]);

  const replayPrompt = useCallback(() => {
    if (currentItem) ttsStopThenSpeak(currentItem.promptEn);
  }, [currentItem]);

  const toggleRecord = useCallback(async () => {
    if (checking || !currentItem) return;
    if (recording) {
      setAudioCmd('stop_record');
      setAudioNonce((n) => n + 1);
      return;
    }
    const granted = await ensureMicPermission();
    if (!granted) return;
    ttsStop();
    resetCard();
    recordStartRef.current = Date.now();
    setAudioCmd('start_record');
    setAudioNonce((n) => n + 1);
  }, [checking, currentItem, recording, resetCard]);

  const handleRecordingStatus = useCallback(
    (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
      if (status === 'recording') {
        setRecording(true);
        return;
      }
      if (status === 'error') {
        setRecording(false);
        setErrorFa('خطا در ضبط صدا؛ دوباره تلاش کن');
        return;
      }
      if (status !== 'stopped' || !filePath || !currentItem) return;
      setRecording(false);
      setChecking(true);
      const duration = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));

      evaluateRecording({
        filePath,
        mimeType,
        dialogueId: currentItem.dialogueId,
        targetText: currentItem.sentence,
        duration,
      })
        .then(async (res) => {
          recordSpokenUtterance((res.transcript || '').trim() || currentItem.sentence).catch(() => {});
          recordWeakWordsFromEvaluation(res, currentItem.sentence).catch(() => {});
          const ok =
            evaluateClozeAttempt(currentItem.sentence, res) ||
            evaluateQaAttempt(currentItem.sentence, res) !== 'wrong';
          const updated = await recordSpokenSrsResult(currentItem.id, ok, res.overall_score);
          setPassed(ok);
          setNextDays(updated.nextIntervalDays);
        })
        .catch(() => {
          setErrorFa('خطا در بررسی صدا؛ دوباره ضبط کن');
        })
        .finally(() => {
          setChecking(false);
          setAudioCmd('none');
        });
    },
    [currentItem]
  );

  const nextItem = useCallback(() => {
    ttsStop();
    resetCard();
    if (index + 1 < initialItems.length) setIndex(index + 1);
    else setDone(true);
  }, [index, initialItems.length, resetCard]);

  const retryItem = useCallback(() => {
    resetCard();
    replayPrompt();
  }, [resetCard, replayPrompt]);

  return {
    currentItem, index, total: initialItems.length,
    recording, checking, passed, errorFa, nextDays, done,
    audioCmd, audioNonce, replayPrompt, toggleRecord,
    handleRecordingStatus, nextItem, retryItem,
  };
}

