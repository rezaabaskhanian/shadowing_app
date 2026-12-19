import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import { useVocab } from '../../../data/VocabContext';
import { recordSpokenUtterance } from '../../../data/spokenVolume';
import { ttsStop, ttsStopThenSpeak } from '../sceneTts';
import { buildMaskedTokens } from './clozeMask';
import { evaluateClozeAttempt } from './matchSemanticIntent';
import { useStageThreeQa } from './useStageThreeQa';
import { useStitchSessionStats } from './useStitchSessionStats';
import type { StageThreeQuestion } from './extractGrammarQuestions';

export type ShadowingRound = 1 | 2 | 3 | 4;

interface UseStitchFlowParams {
  rtl: boolean; sceneId?: string; currentDialogue: DialogueItem;
  selectedLines: DialogueItem[]; activeIndex: number; totalLines: number;
  allDialogueItems: DialogueItem[]; sceneTitle?: string; sceneLevel?: string; grammarNote?: GrammarNote;
  evalState: 'idle' | 'scoring' | 'done' | 'error'; evaluation?: EvaluationResult;
  onReplayAudio: () => void; onSelectLine: (idx: number) => void;
  onPlayRemoteAudio?: (url: string, fallbackText: string) => void;
  onStopRemoteAudio?: () => void;
}

export function useStitchShadowingFlow({
  rtl, sceneId, currentDialogue, selectedLines, activeIndex, totalLines,
  allDialogueItems, sceneTitle, sceneLevel, grammarNote, evalState, evaluation,
  onReplayAudio, onSelectLine, onPlayRemoteAudio, onStopRemoteAudio,
}: UseStitchFlowParams) {
  const { add: addToLeitner } = useVocab();
  const stats = useStitchSessionStats();
  const [round, setRound] = useState<ShadowingRound>(1);
  const [pendingIntroRound, setPendingIntroRound] = useState<2 | 3 | 4 | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [showMeaning, setShowMeaning] = useState(false);
  const [clozeFeedback, setClozeFeedback] = useState<'none' | 'pass' | 'fail'>('none');
  const [qaIndex, setQaIndex] = useState(0);
  const [qaPassed, setQaPassed] = useState<boolean | null>(null);
  const [verifyingQa, setVerifyingQa] = useState(false);
  const [qaFeedbackFa, setQaFeedbackFa] = useState<string | null>(null);
  const [qaNativeUpgrade, setQaNativeUpgrade] = useState<string | null>(null);
  const [awaitingEval, setAwaitingEval] = useState(false);

  const qa = useStageThreeQa(sceneId, selectedLines, allDialogueItems, sceneTitle, grammarNote, sceneLevel, rtl);
  const currentQuestion = qa.questions[qaIndex];
  const consumedEvalRef = useRef<EvaluationResult | undefined>(evaluation);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qaReqIdRef = useRef(0);
  const sawScoringRef = useRef(false);
  const onStopRemoteRef = useRef(onStopRemoteAudio);
  onStopRemoteRef.current = onStopRemoteAudio;

  const clearTimer = useCallback(() => { if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; } }, []);
  const resetQaState = useCallback(() => {
    qaReqIdRef.current += 1; setVerifyingQa(false); setQaPassed(null); setQaFeedbackFa(null); setQaNativeUpgrade(null);
  }, []);

  const playQuestionAudio = useCallback((q?: StageThreeQuestion) => {
    if (!q) return;
    ttsStop();
    if (q.audioUrl && onPlayRemoteAudio) onPlayRemoteAudio(q.audioUrl, q.speechTextEn);
    else ttsStopThenSpeak(q.speechTextEn);
  }, [onPlayRemoteAudio]);

  useEffect(() => () => { clearTimer(); ttsStop(); onStopRemoteRef.current?.(); }, [clearTimer]);

  const fullText = (currentDialogue.dialogue || '').trim();
  const tokens = useMemo(() => buildMaskedTokens(fullText, round === 3 ? 2 : 1), [fullText, round]);

  const addSentenceToLeitner = useCallback((wordText: string, meaningText?: string) => {
    const clean = wordText.trim();
    if (!clean) return;
    stats.recordLeitnerAdd();
    addToLeitner({
      word: clean,
      meaning: (meaningText || '').trim() || (rtl ? 'جمله تمرینی شادویینگ' : 'Practice sentence'),
    });
  }, [addToLeitner, rtl, stats]);

  useEffect(() => {
    if (pendingIntroRound !== null || showSummary) return;
    clearTimer(); setAwaitingEval(false); setShowMeaning(false);
    sawScoringRef.current = false; consumedEvalRef.current = evaluation;
    if (round === 1 || round === 2 || round === 3) {
      onStopRemoteRef.current?.(); setClozeFeedback('none'); onReplayAudio();
    } else if (currentQuestion) {
      resetQaState(); playQuestionAudio(currentQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, activeIndex, qaIndex, pendingIntroRound, showSummary]);

  const confirmStartNextRound = useCallback(() => {
    if (!pendingIntroRound) return;
    const next = pendingIntroRound;
    setPendingIntroRound(null); setRound(next); setQaIndex(0);
    resetQaState(); onSelectLine(0);
  }, [pendingIntroRound, onSelectLine, resetQaState]);

  const advanceLine = useCallback(() => {
    clearTimer(); setClozeFeedback('none');
    if (activeIndex + 1 < totalLines) onSelectLine(activeIndex + 1);
    else {
      ttsStop(); onStopRemoteAudio?.();
      const nextRound = (round === 1 && qa.isB2Plus ? 3 : round + 1) as 2 | 3 | 4;
      setPendingIntroRound(nextRound);
    }
  }, [clearTimer, activeIndex, totalLines, onSelectLine, round, qa.isB2Plus, onStopRemoteAudio]);

  const advanceQaQuestion = useCallback(() => {
    clearTimer(); resetQaState();
    if (qaIndex + 1 < qa.questions.length) {
      const nextQ = qaIndex + 1;
      setQaIndex(nextQ);
      onSelectLine(Math.min(nextQ, Math.max(0, totalLines - 1)));
    } else {
      ttsStop(); onStopRemoteAudio?.(); setShowSummary(true);
    }
  }, [clearTimer, resetQaState, qaIndex, qa.questions.length, onSelectLine, totalLines, onStopRemoteAudio]);

  const retryClozeLine = useCallback(() => {
    clearTimer(); setClozeFeedback('none'); onReplayAudio();
  }, [clearTimer, onReplayAudio]);
  const retryQaQuestion = useCallback(() => {
    clearTimer(); resetQaState(); playQuestionAudio(currentQuestion);
  }, [clearTimer, resetQaState, playQuestionAudio, currentQuestion]);

  const restartFlow = useCallback(() => {
    clearTimer(); ttsStop(); onStopRemoteAudio?.();
    stats.resetStats(); consumedEvalRef.current = evaluation;
    setShowSummary(false); setPendingIntroRound(null); setRound(1); setQaIndex(0);
    setClozeFeedback('none'); resetQaState(); onSelectLine(0);
  }, [clearTimer, onStopRemoteAudio, stats, evaluation, resetQaState, onSelectLine]);

  useEffect(() => {
    if (evalState === 'scoring' && (round === 2 || round === 3 || round === 4)) {
      sawScoringRef.current = true;
      setAwaitingEval(true);
    }
  }, [evalState, round]);

  useEffect(() => {
    if (!awaitingEval && !sawScoringRef.current) return;
    if (evalState === 'error') {
      if (sawScoringRef.current) { sawScoringRef.current = false; setAwaitingEval(false); }
      return;
    }
    if (evalState !== 'done' || !evaluation || evaluation === consumedEvalRef.current) return;
    sawScoringRef.current = false; consumedEvalRef.current = evaluation;
    setAwaitingEval(false); clearTimer();

    if (round === 1) return;
    if (round === 2 || round === 3) {
      stats.recordLineEval(activeIndex, evaluation);
      recordSpokenUtterance((evaluation.transcript || '').trim() || fullText).catch(() => {});
      const passed = evaluateClozeAttempt(fullText, evaluation);
      setClozeFeedback(passed ? 'pass' : 'fail');
      if (passed) {
        const hasIssue = !evaluation.is_estimated && (evaluation.words || []).some((w) => w.status !== 'ok');
        timerRef.current = setTimeout(advanceLine, hasIssue ? 2300 : 1400);
      } else addSentenceToLeitner(fullText, currentDialogue.translation);
      return;
    }

    const reqId = qaReqIdRef.current + 1; qaReqIdRef.current = reqId;
    setVerifyingQa(true);
    recordSpokenUtterance((evaluation.transcript || '').trim() || currentQuestion?.fallbackSentence || '').catch(() => {});
    qa.verifyAnswer(qaIndex, evaluation).then((res) => {
      if (qaReqIdRef.current !== reqId) return;
      setVerifyingQa(false); setQaPassed(res.passed); setQaFeedbackFa(res.feedbackFa || null);
      setQaNativeUpgrade(res.passed ? (res.nativeUpgrade || null) : null);
      if (res.passed) { if (!res.nativeUpgrade) timerRef.current = setTimeout(advanceQaQuestion, 1300); }
      else if (currentQuestion) addSentenceToLeitner(currentQuestion.fallbackSentence, currentQuestion.fallbackMeaning);
    });
  }, [
    awaitingEval, evalState, evaluation, round, activeIndex, fullText, currentDialogue.translation,
    qaIndex, qa, currentQuestion, stats, addSentenceToLeitner, clearTimer, advanceLine, advanceQaQuestion,
  ]);

  const markRecordStart = useCallback(() => {
    clearTimer(); ttsStop(); onStopRemoteRef.current?.();
    sawScoringRef.current = false; consumedEvalRef.current = evaluation;
    setClozeFeedback('none'); resetQaState();
  }, [clearTimer, evaluation, resetQaState]);

  const handleReplayButton = useCallback(() => {
    if (round === 4 && currentQuestion) { playQuestionAudio(currentQuestion); return; }
    onReplayAudio();
  }, [round, currentQuestion, playQuestionAudio, onReplayAudio]);

  return {
    round, pendingIntroRound, showSummary, confirmStartNextRound,
    showMeaning, setShowMeaning, clozeFeedback, stats: stats.summary,
    qaIndex, qaTotal: Math.max(1, qa.questions.length), qaPassed, verifyingQa, qaFeedbackFa,
    qaNativeUpgrade, tier: qa.tier, isB2Plus: qa.isB2Plus, isExtendedB1: qa.isExtendedB1,
    currentQuestion, fullText, tokens,
    advanceLine, advanceQaQuestion, retryClozeLine, retryQaQuestion, restartFlow,
    pauseAutoAdvance: clearTimer, markRecordStart,
    markRecordStop: () => setAwaitingEval(true), handleReplayButton,
  };
}
