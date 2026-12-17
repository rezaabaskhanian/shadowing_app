import { useCallback, useEffect, type MutableRefObject } from 'react';
import { saveRecording } from '../../../services/RecordingsService';
import { evaluateRecording } from '../../../api/shadowing';
import { track } from '../../../services/analytics';
import { DEFAULT_LINE_SECONDS } from '../sceneConstants';
import type { SceneCore } from './useSceneCore';

/** ذخیره فایل ضبط روی گوشی و ارزیابی تلفظ با هوش مصنوعی. */
export function useRecordingScoring(
  c: SceneCore,
  revealedLinesRef: MutableRefObject<Set<number>>,
  playDialogueAt: (idx: number) => void
) {
  const {
    recordings,
    setRecordings,
    dialogueItems,
    evalStates,
    setEvalStates,
    setEvalErrors,
    evaluations,
    setEvaluations,
    scenarioId,
    scenario,
    progressMutation,
    activeIndex,
    recordStartedAtRef,
    setSaveState,
    setSavedFileName,
    setCanRecord,
    flowMode,
    activeStepIndex,
    setShadowPromptState,
    feedbackTimerRef,
    setShowResult,
    currentDialogue,
  } = c;

  const scoreLine = useCallback(
    (
      lineIndex: number,
      recOverride?: { filePath: string; mimeType?: string; duration: number }
    ) => {
      const rec = recOverride || recordings[lineIndex];
      if (!rec || evalStates[lineIndex] === 'scoring') return;

      const dialogue = dialogueItems[lineIndex];
      setEvalStates((prev) => ({ ...prev, [lineIndex]: 'scoring' }));
      setEvalErrors((prev) => ({ ...prev, [lineIndex]: null }));

      evaluateRecording({
        filePath: rec.filePath,
        mimeType: rec.mimeType,
        dialogueId: dialogue?.dialogueId,
        targetText: dialogue?.dialogue,
        duration: rec.duration,
        expectedDuration: DEFAULT_LINE_SECONDS,
      })
        .then((result) => {
          setEvaluations((prev) => ({ ...prev, [lineIndex]: result }));
          setEvalStates((prev) => ({ ...prev, [lineIndex]: 'done' }));

          const sceneId = scenarioId ?? scenario?.id;
          if (sceneId && dialogue?.dialogueId) {
            progressMutation.mutate({
              sceneId: String(sceneId),
              dialogueId: dialogue.dialogueId,
              score: result.overall_score,
              textRevealed: revealedLinesRef.current.has(lineIndex),
            });
          }
        })
        .catch((err) => {
          console.warn('[SceneScreen] pronunciation scoring failed:', err);
          setEvalErrors((prev) => ({ ...prev, [lineIndex]: err?.message || null }));
          setEvalStates((prev) => ({ ...prev, [lineIndex]: 'error' }));
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recordings, dialogueItems, evalStates, scenarioId, scenario, progressMutation]
  );

  const scoreCurrentLine = useCallback(() => {
    scoreLine(activeIndex);
  }, [scoreLine, activeIndex]);

  const handleRecordingStatus = useCallback(
    (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
      if (status === 'recording') {
        recordStartedAtRef.current = Date.now();
        setSaveState('idle');
        return;
      }
      if (status === 'error') {
        setCanRecord(false);
        return;
      }
      if (status !== 'stopped' || !filePath) return;

      const elapsed = recordStartedAtRef.current
        ? (Date.now() - recordStartedAtRef.current) / 1000
        : 0;
      const duration = Math.max(1, Math.round(elapsed || DEFAULT_LINE_SECONDS));
      const lineIndex = activeIndex;
      const newRec = { filePath, mimeType, duration };

      track('shadow_recorded', scenarioId ? String(scenarioId) : undefined);
      setRecordings((prev) => ({ ...prev, [lineIndex]: newRec }));
      scoreLine(lineIndex, newRec);

      if (flowMode === 'smart_flow' && activeStepIndex === 1) {
        setShadowPromptState('feedback');
        if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = setTimeout(() => {
          setShadowPromptState('idle');
          if (lineIndex + 1 < dialogueItems.length) {
            playDialogueAt(lineIndex + 1);
          } else {
            setShowResult(true);
          }
        }, 2200);
      }

      setSaveState('saving');
      saveRecording({
        sourcePath: filePath,
        mimeType,
        sceneId: String(scenarioId ?? scenario?.id ?? 'scene'),
        sceneTitle: scenario?.title || 'scene',
        lineNumber: lineIndex + 1,
        text: currentDialogue.dialogue,
      })
        .then((meta) => {
          setSavedFileName(meta.fileName);
          setSaveState('saved');
          setRecordings((prev) =>
            prev[lineIndex]
              ? { ...prev, [lineIndex]: { ...prev[lineIndex], filePath: meta.path } }
              : prev
          );
        })
        .catch(() => setSaveState('error'));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      activeIndex,
      scenarioId,
      scenario?.id,
      scenario?.title,
      currentDialogue.dialogue,
      scoreLine,
      activeStepIndex,
      dialogueItems.length,
      flowMode,
      playDialogueAt,
    ]
  );

  useEffect(() => {
    if (activeStepIndex !== 3) return;
    Object.keys(recordings)
      .map(Number)
      .filter((idx) => dialogueItems[idx]?.dialogueId)
      .forEach((idx) => {
        const state = evalStates[idx] ?? 'idle';
        if (!evaluations[idx] && state === 'idle') {
          scoreLine(idx);
        }
      });
  }, [activeStepIndex, recordings, evaluations, evalStates, scoreLine, dialogueItems]);

  return { scoreLine, scoreCurrentLine, handleRecordingStatus };
}
