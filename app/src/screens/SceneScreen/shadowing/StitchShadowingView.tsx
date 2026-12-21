import React from 'react';
import { KeyboardAvoidingView, Platform, Text, TouchableOpacity, View } from 'react-native';
import { Languages, X } from 'lucide-react-native';

import { AnimatedProgressFill } from '../../../components/AnimatedProgressFill';
import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import type { CombinedChallengeState } from '../../../data/spokenSrs';
import type { EvaluationResult } from '../../../api/shadowing';
import { StitchBottomDock } from './StitchBottomDock';
import { StitchClozeCard } from './StitchClozeCard';
import { StitchKaraokeCard } from './StitchKaraokeCard';
import { StitchQaCard } from './StitchQaCard';
import { StitchSessionSummaryCard } from './StitchSessionSummaryCard';
import { StitchStageTransitionCard } from './StitchStageTransitionCard';
import { stitchStyles } from './StitchShadowingStyles';
import { useStitchShadowingFlow } from './useStitchShadowingFlow';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export interface StitchShadowingViewProps {
  insetsTop: number; insetsBottom: number; rtl: boolean; sceneId?: string;
  currentDialogue: DialogueItem; selectedLines: DialogueItem[];
  activeIndex: number; totalLines: number; allDialogueItems: DialogueItem[];
  sceneTitle?: string; sceneLevel?: string; grammarNote?: GrammarNote;
  playing: boolean; masterPositionSeconds: number; playbackRate: number;
  hasRecording: boolean; recording: boolean;
  evalState: 'idle' | 'scoring' | 'done' | 'error'; evalError?: string | null; evaluation?: EvaluationResult;
  onToggleSpeed: () => void; onPlayMyRecording: () => void; onReplayAudio: () => void;
  onPlayRemoteAudio?: (url: string, fallbackText: string) => void;
  onStopRemoteAudio?: () => void;
  onStartRecord: () => void; onStopRecord: () => void;
  onSelectLine: (idx: number) => void;
  nextSceneTitle?: string; onNextLesson?: () => void; onBackHome: () => void;
  onStartCombinedChallenge?: (challenge: CombinedChallengeState) => void;
  onOpenPaywall?: () => void; onOpenTokenTopup?: () => void;
  onClose: () => void;
}

export const StitchShadowingView: React.FC<StitchShadowingViewProps> = (props) => {
  const {
    insetsTop, insetsBottom, rtl, sceneId, sceneTitle, allDialogueItems,
    currentDialogue, selectedLines, activeIndex, totalLines, grammarNote,
    playing, masterPositionSeconds, playbackRate, hasRecording, recording,
    evalState, onToggleSpeed, onPlayMyRecording, onStartRecord, onStopRecord,
    nextSceneTitle, onNextLesson, onBackHome,
    onStartCombinedChallenge, onOpenPaywall, onOpenTokenTopup, onClose,
  } = props;
  const f = useStitchShadowingFlow(props);
  const ev = f.effectiveEval;

  const safeTotal = Math.max(1, totalLines);
  const totalStageCount = f.isB2Plus ? 3 : 4;
  const displayRound = f.isB2Plus && f.round >= 3 ? f.round - 1 : f.round;
  const totalSteps = safeTotal * (f.isB2Plus ? 2 : 3) + f.qaTotal;
  const currentStep = f.showSummary
    ? totalSteps
    : f.round <= 3
      ? (displayRound - 1) * safeTotal + activeIndex + 1
      : safeTotal * (f.isB2Plus ? 2 : 3) + f.qaIndex + 1;
  const progressPct = (currentStep / Math.max(1, totalSteps)) * 100;
  const roundIdx = f.round === 4 ? f.qaIndex + 1 : activeIndex + 1;
  const roundMax = f.round === 4 ? f.qaTotal : safeTotal;
  const progressLabel = f.showSummary
    ? (rtl ? 'خلاصه تمرین' : 'Session Summary')
    : rtl
      ? `مرحله ${toFa(displayRound)} از ${toFa(totalStageCount)} · ${f.round === 4 ? 'سوال' : 'جمله'} ${toFa(roundIdx)} از ${toFa(roundMax)}`
      : `Stage ${displayRound} of ${totalStageCount} · ${f.round === 4 ? 'Question' : 'Line'} ${roundIdx} of ${roundMax}`;
  const showDock = f.pendingIntroRound === null && !f.showSummary;

  return (
    <KeyboardAvoidingView style={stitchStyles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[stitchStyles.topBar, { paddingTop: insetsTop + 10 }]}>
        <TouchableOpacity style={stitchStyles.circleIconBtn} onPress={onClose} activeOpacity={0.8}>
          <X size={20} color="#181615" />
        </TouchableOpacity>
        <View style={stitchStyles.topProgressCol}>
          <View style={stitchStyles.topProgressTrack}>
            <AnimatedProgressFill percent={Math.max(6, Math.min(100, progressPct))} style={stitchStyles.topProgressFill} />
          </View>
          {f.pendingIntroRound === null && (
            <Text style={stitchStyles.topProgressLabel} numberOfLines={1}>{progressLabel}</Text>
          )}
        </View>
        {showDock ? (
          <TouchableOpacity
            style={[stitchStyles.circleIconBtn, f.showMeaning && stitchStyles.circleIconBtnActive]}
            onPress={() => f.setShowMeaning((v) => !v)}
            activeOpacity={0.85}
          >
            <Languages size={18} color={f.showMeaning ? '#FFFFFF' : '#181615'} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 42 }} />
        )}
      </View>

      <View style={stitchStyles.centerArea}>
        {f.showSummary ? (
          <StitchSessionSummaryCard
            rtl={rtl} sceneId={sceneId} sceneTitle={sceneTitle}
            selectedLines={selectedLines} allDialogueItems={allDialogueItems}
            grammarNote={grammarNote} stats={f.stats}
            nextSceneTitle={nextSceneTitle} onNextLesson={onNextLesson}
            onBackHome={onBackHome} onRestart={f.restartFlow}
            onStartCombinedChallenge={onStartCombinedChallenge}
            onOpenPaywall={onOpenPaywall} onOpenTokenTopup={onOpenTokenTopup}
          />
        ) : f.pendingIntroRound !== null ? (
          <StitchStageTransitionCard
            targetRound={f.pendingIntroRound} rtl={rtl}
            tier={f.tier} onStart={f.confirmStartNextRound}
          />
        ) : f.round === 1 ? (
          <StitchKaraokeCard
            rtl={rtl} fullText={f.fullText} wordTimings={currentDialogue.wordTimings}
            currentTimeSeconds={masterPositionSeconds} playing={playing}
            playbackRate={playbackRate} translation={currentDialogue.translation}
            showMeaning={f.showMeaning} onToggleSpeed={onToggleSpeed}
            onReplay={f.handleReplayButton} onNext={f.advanceLine}
          />
        ) : f.round === 2 || f.round === 3 ? (
          <StitchClozeCard
            rtl={rtl} tokens={f.tokens} fullText={f.fullText}
            translation={currentDialogue.translation} showMeaning={f.showMeaning}
            recording={recording} evalState={evalState} evalError={props.evalError}
            resultFeedback={f.clozeFeedback} words={ev?.words} isEstimated={ev?.is_estimated}
            pronunciationScore={ev?.pronunciation_score} fluencyScore={ev?.fluency_score}
            playbackRate={playbackRate} hasRecording={hasRecording}
            onInspectWord={f.pauseAutoAdvance} onToggleSpeed={onToggleSpeed}
            onPlayMyRecording={onPlayMyRecording} onListenAgain={f.handleReplayButton}
            onRetry={f.retryClozeLine} onNext={f.advanceLine}
          />
        ) : (
          <StitchQaCard
            rtl={rtl} question={f.currentQuestion} showHint={f.showMeaning}
            tier={f.tier} transcript={ev?.transcript}
            checking={evalState === 'scoring' || f.verifyingQa}
            qaPassed={f.qaPassed} feedbackFa={f.qaFeedbackFa} nativeUpgrade={f.qaNativeUpgrade}
            playbackRate={playbackRate} onToggleSpeed={onToggleSpeed}
            onReplayQuestion={f.handleReplayButton}
            onRetry={f.retryQaQuestion} onContinue={f.advanceQaQuestion}
          />
        )}
      </View>

      {showDock ? (
        <StitchBottomDock
          insetsBottom={insetsBottom} isKaraoke={f.round === 1}
          playing={playing} recording={recording} rtl={rtl}
          isQa={f.round === 4} chatMode={f.chatMode}
          checking={evalState === 'scoring' || f.verifyingQa}
          onReplay={f.handleReplayButton}
          onToggleRecord={() => {
            if (recording) { f.markRecordStop(); onStopRecord(); }
            else { f.markRecordStart(); onStartRecord(); }
          }}
          onNext={f.round === 4 ? f.advanceQaQuestion : f.advanceLine}
          onToggleChatMode={f.toggleChatMode}
          onSubmitText={f.submitTypedAnswer}
        />
      ) : (
        <View style={{ height: Math.max(insetsBottom, 20) }} />
      )}
    </KeyboardAvoidingView>
  );
};
