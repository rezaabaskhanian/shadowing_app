import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DialogueItem } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import { useVocab } from '../../../data/VocabContext';
import { ttsStop, ttsStopThenSpeak } from '../sceneTts';
import { type ClozeStage, getNextClozeStage, maskSentenceWords } from './clozeMask';
import {
  evaluateClozeAttempt,
  evaluateQaAttempt,
  type QaMatchOutcome,
} from './matchSemanticIntent';
import { buildSentenceQuestion } from './buildSentenceQuestion';

interface UseStitchFlowParams {
  rtl: boolean;
  currentDialogue: DialogueItem;
  activeIndex: number;
  totalLines: number;
  allDialogueItems: DialogueItem[];
  sceneTitle?: string;
  evalState: 'idle' | 'scoring' | 'done' | 'error';
  evaluation?: EvaluationResult;
  onReplayAudio: () => void;
  onSelectLine: (idx: number) => void;
  onFinishSession: () => void;
}

export function useStitchShadowingFlow({
  rtl,
  currentDialogue,
  activeIndex,
  totalLines,
  allDialogueItems,
  sceneTitle,
  evalState,
  evaluation,
  onReplayAudio,
  onSelectLine,
  onFinishSession,
}: UseStitchFlowParams) {
  const { add: addToLeitner } = useVocab();
  const [phase, setPhase] = useState<'cloze' | 'qa'>('cloze');
  const [showMeaning, setShowMeaning] = useState(false);
  const [clozeStage, setClozeStage] = useState<ClozeStage>(0);
  const [clozeFeedback, setClozeFeedback] = useState<'none' | 'pass' | 'fail'>('none');
  const [qaOutcome, setQaOutcome] = useState<QaMatchOutcome | null>(null);
  const [awaitingEval, setAwaitingEval] = useState(false);

  const consumedEvalRef = useRef<EvaluationResult | undefined>(evaluation);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    clearTimer();
    ttsStop();
  }, [clearTimer]);

  const fullText = (currentDialogue.dialogue || '').trim();
  const wordCount = useMemo(() => fullText.split(/\s+/).filter(Boolean).length, [fullText]);
  const maskedText = useMemo(() => maskSentenceWords(fullText, clozeStage), [fullText, clozeStage]);

  const question = useMemo(
    () => buildSentenceQuestion(currentDialogue, allDialogueItems, sceneTitle, rtl),
    [currentDialogue, allDialogueItems, sceneTitle, rtl]
  );

  const sendCurrentToLeitner = useCallback(() => {
    if (!fullText) return;
    const meaning =
      (currentDialogue.translation || '').trim() ||
      (rtl ? 'جمله تمرینی شادویینگ' : 'Shadowing sentence');
    addToLeitner({ word: fullText, meaning });
  }, [fullText, currentDialogue.translation, rtl, addToLeitner]);

  // ورود به هر جمله جدید در فاز ۱ (حذف کلمات) یا هر سوال جدید در فاز ۲ (سوال‌وجواب)
  useEffect(() => {
    clearTimer();
    setAwaitingEval(false);
    if (phase === 'cloze') {
      setShowMeaning(false);
      setClozeStage(0);
      setClozeFeedback('none');
      onReplayAudio();
    } else {
      setQaOutcome(null);
      ttsStopThenSpeak(question.speechTextEn);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, activeIndex, fullText]);

  const advanceQaQuestion = useCallback(() => {
    clearTimer();
    setQaOutcome(null);
    if (activeIndex + 1 < totalLines) {
      onSelectLine(activeIndex + 1);
    } else {
      ttsStop();
      onFinishSession();
    }
  }, [clearTimer, activeIndex, totalLines, onSelectLine, onFinishSession]);

  // پردازش نتیجه ارزیابی جدید (جلوگیری از مصرف ارزیابی قبلی همان جمله)
  useEffect(() => {
    if (!awaitingEval) return;
    if (evalState === 'error') {
      setAwaitingEval(false);
      return;
    }
    if (evalState !== 'done' || !evaluation || evaluation === consumedEvalRef.current) return;

    consumedEvalRef.current = evaluation;
    setAwaitingEval(false);

    if (phase === 'cloze') {
      const passed = evaluateClozeAttempt(fullText, evaluation);
      setClozeFeedback(passed ? 'pass' : 'fail');
      if (!passed) sendCurrentToLeitner();

      clearTimer();
      timerRef.current = setTimeout(() => {
        setClozeFeedback('none');
        const nextStage = getNextClozeStage(clozeStage, wordCount);
        if (nextStage !== 'done') {
          setClozeStage(nextStage);
        } else if (activeIndex + 1 < totalLines) {
          onSelectLine(activeIndex + 1);
        } else {
          setPhase('qa');
          onSelectLine(0);
        }
      }, passed ? 1150 : 2000);
      return;
    }

    const outcome = evaluateQaAttempt(fullText, evaluation);
    setQaOutcome(outcome);
    if (outcome === 'wrong') sendCurrentToLeitner();
    if (outcome === 'intent_ok' || outcome === 'wrong') {
      onReplayAudio();
    }

    clearTimer();
    timerRef.current = setTimeout(
      advanceQaQuestion,
      outcome === 'exact' ? 1400 : 3800
    );
  }, [
    awaitingEval, evalState, evaluation, phase, fullText, clozeStage, wordCount,
    activeIndex, totalLines, sendCurrentToLeitner, clearTimer, onSelectLine,
    onReplayAudio, advanceQaQuestion,
  ]);

  const markRecordStart = useCallback(() => {
    clearTimer();
    ttsStop();
    consumedEvalRef.current = evaluation;
  }, [clearTimer, evaluation]);

  const markRecordStop = useCallback(() => {
    setAwaitingEval(true);
  }, []);

  const handleReplayButton = useCallback(() => {
    if (phase === 'qa' && qaOutcome === null) {
      ttsStopThenSpeak(question.speechTextEn);
      return;
    }
    onReplayAudio();
  }, [phase, qaOutcome, question.speechTextEn, onReplayAudio]);

  return {
    phase,
    showMeaning,
    setShowMeaning,
    clozeStage,
    clozeFeedback,
    qaOutcome,
    fullText,
    wordCount,
    maskedText,
    question,
    advanceQaQuestion,
    markRecordStart,
    markRecordStop,
    handleReplayButton,
  };
}

