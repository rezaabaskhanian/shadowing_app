import React, { useCallback, useMemo } from 'react';
import { is4000WordsItem } from '../../../api/scenes';
import { ttsStopThenSpeak } from '../sceneTts';
import { getSpeakingTier, isB2PlusTier } from '../shadowing/b1ExtendedQa';
import { StitchShadowingView } from '../shadowing/StitchShadowingView';
import type { SceneController } from '../hooks/useSceneController';

/** اتصال کنترلر صحنه به نمای تمام‌صفحه ۴ مرحله‌ای شادویینگ (Karaoke ← Cloze ← AI Q&A ← Summary). */
export const SceneStitchShadowingSection: React.FC<{ c: SceneController }> = ({ c }) => {
  const { register, playUri, setCmd } = c.qaAudio;

  const nextSc = useMemo(() => {
    const available = c.scenes.filter(
      (s) => !is4000WordsItem(s) && !s.isLocked && s.id !== c.scenarioId
    );
    const curIdx = c.scenes.findIndex((s) => s.id === c.scenarioId);
    const afterCur =
      curIdx >= 0
        ? c.scenes.slice(curIdx + 1).find((s) => !is4000WordsItem(s) && !s.isLocked)
        : undefined;
    return afterCur || available.find((s) => (s.progress || 0) < 100) || available[0];
  }, [c.scenes, c.scenarioId]);

  const handlePlayRemoteAudio = useCallback(
    (url: string, fallbackText: string) => {
      register({ onFallbackTts: () => ttsStopThenSpeak(fallbackText) });
      playUri(url);
    },
    [register, playUri]
  );

  const handleStopRemoteAudio = useCallback(() => {
    setCmd('none');
  }, [setCmd]);

  return (
    <StitchShadowingView
      insetsTop={c.insets.top}
      insetsBottom={c.insets.bottom}
      rtl={c.rtl}
      sceneId={String(c.scenarioId ?? c.scenario?.id ?? '')}
      currentDialogue={c.currentDialogue}
      selectedLines={c.dialogueItems}
      activeIndex={c.activeIndex}
      totalLines={c.dialogueItems.length}
      allDialogueItems={c.allDialogueItems}
      sceneTitle={c.scenario?.title}
      sceneLevel={c.scenario?.level}
      grammarNote={c.scenario?.grammarNote}
      playing={c.playing}
      masterPositionSeconds={c.masterPositionSeconds}
      playbackRate={c.effectivePlaybackRate}
      hasRecording={Boolean(c.recordings[c.activeIndex])}
      recording={c.actionCommand === 'start_record'}
      evalState={c.currentEvalState}
      evalError={c.currentEvalError}
      evaluation={c.currentEvaluation}
      onToggleSpeed={c.toggleSimpleSpeed}
      onPlayMyRecording={() => c.playRecordingOfLine(c.activeIndex)}
      onReplayAudio={() => c.playDialogueAt(c.activeIndex)}
      onPlayRemoteAudio={handlePlayRemoteAudio}
      onStopRemoteAudio={handleStopRemoteAudio}
      onStartRecord={() => {
        if (c.requireAuthForSecondScene()) return;
        c.dispatch({ type: 'START_RECORD', withReference: false });
      }}
      onStopRecord={() => c.dispatch({ type: 'STOP_RECORD' })}
      onSelectLine={c.selectLine}
      nextSceneTitle={nextSc?.title}
      onNextLesson={
        nextSc
          ? () => {
              c.markStitchSessionCompleted();
              c.setShowResult(false);
              c.setInScene(false);
              c.navigation.navigate('Shadowing', { scenarioId: nextSc.id, returnTo: c.returnTo });
            }
          : undefined
      }
      onBackHome={() => {
        c.markStitchSessionCompleted();
        c.resetToHome();
      }}
      onStartCombinedChallenge={(challenge) => {
        c.markStitchSessionCompleted();
        const isAdvanced = isB2PlusTier(getSpeakingTier(c.scenario?.level));
        c.navigation.navigate('AIConversation', {
          scenarioId: challenge.anchorSceneId || c.scenarioId,
          sceneTitle: isAdvanced
            ? (c.rtl ? 'چالش نقش‌آفرینی و مذاکره (B2/C1)' : 'B2/C1 Persuasion Roleplay')
            : (c.rtl ? 'چالش مکالمه ترکیبی ۳ درس' : '3-Lesson AI Challenge'),
          jumpInLines: challenge.seedLines,
          openedAt: Date.now(),
        });
      }}
      onOpenPaywall={() => c.navigation.navigate('Paywall')}
      onOpenTokenTopup={() => c.navigation.navigate('TokenTopup')}
      onClose={() => c.dispatch({ type: 'EXIT_SHADOWING' })}
    />
  );
};
