import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SceneCameraHero } from '../SceneCameraHero';
import { SceneExploreMode } from '../SceneExploreMode';
import { SceneJumpInCard } from '../SceneJumpInCard';
import { PlayerControlsBar } from '../shadowing';
import { StitchShadowingView } from '../shadowing/StitchShadowingView';
import { selectKeyShadowingLines } from '../shadowing/selectKeyLines';
import { sceneStyles } from '../sceneStyles';
import { SceneShadowingSheetContent } from './SceneShadowingSheetContent';
import type { SceneController } from '../hooks/useSceneController';

/** بدنه اصلی صحنه فعال: یا رابط تمام‌صفحه StitchShadowingView یا تصویر دوربین + شیت پایین. */
export const ScenePracticeView: React.FC<{ c: SceneController }> = ({ c }) => {
  const { dialogueItems, activeIndex, insets, isShadowingMode, jumpInOpen, rtl, dispatch } = c;

  const activeCameraTarget = dialogueItems[activeIndex]
    ? {
        x: dialogueItems[activeIndex].x,
        y: dialogueItems[activeIndex].y,
        hotspotId: dialogueItems[activeIndex].hotspotId,
      }
    : undefined;

  return (
    <>
      {isShadowingMode && !jumpInOpen ? (
        <StitchShadowingView
          insetsTop={insets.top}
          insetsBottom={insets.bottom}
          rtl={rtl}
          coverImage={c.coverImage}
          currentDialogue={c.currentDialogue}
          activeIndex={activeIndex}
          totalLines={dialogueItems.length}
          allDialogueItems={c.allDialogueItems}
          sceneTitle={c.scenario?.title}
          recording={c.actionCommand === 'start_record'}
          evalState={c.currentEvalState}
          evaluation={c.currentEvaluation}
          onReplayAudio={() => c.playDialogueAt(activeIndex)}
          onStartRecord={() => {
            if (c.requireAuthForSecondScene()) return;
            dispatch({ type: 'START_RECORD', withReference: false });
          }}
          onStopRecord={() => dispatch({ type: 'STOP_RECORD' })}
          onSelectLine={c.selectLine}
          onFinishSession={() => c.setShowResult(true)}
          onClose={() => dispatch({ type: 'EXIT_SHADOWING' })}
        />
      ) : (
        <ScrollView
          style={sceneStyles.scrollView}
          contentContainerStyle={sceneStyles.scrollablePlayerContainer}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          <SceneCameraHero
            coverImage={c.coverImage}
            onCoverLoad={c.handleCoverLoad}
            topViewHeight={c.topViewHeight}
            imageHeight={c.heroImageHeight}
            imageWidth={c.heroImageWidth}
            screenWidth={c.screenWidth}
            insetsTop={insets.top}
            activeTarget={activeCameraTarget}
            sceneFinished={c.sceneFinished}
            refocusKey={undefined}
            streakCount={c.streakCount}
            onStreakPress={() => c.setStreakInfoVisible(true)}
            onExit={c.resetToHome}
            bubbleSpeaker={c.currentDialogue.speaker}
            bubbleText={undefined}
            bubbleContent={undefined}
            bubbleVisible={c.bubbleVisible}
            shadowOverlayState="idle"
            countdownNum={c.countdownNum}
            onConfirmReady={c.handleConfirmReady}
            onStartMumbling={c.handleStartMumbling}
            language={c.language}
            rtl={rtl}
            isShadowingMode={false}
            onFinishAndReport={() => c.goToNextStep(true)}
            onOpenSettings={() => c.setSettingsModalVisible(true)}
            hotspotProgressLabel={undefined}
            speakerBadgeLabel={undefined}
          />

          <View
            style={[
              sceneStyles.playerSheet,
              (!isShadowingMode || jumpInOpen) && {
                paddingBottom: Math.max(insets.bottom, 16) + 16,
              },
              (!isShadowingMode || jumpInOpen) && sceneStyles.playerSheetExplore,
            ]}
          >
            <View style={sceneStyles.dragHandle} />

            {jumpInOpen ? (
              <SceneJumpInCard
                scenarioId={String(c.scenarioId ?? c.scenario?.id ?? '')}
                sceneTitle={c.scenario?.title}
                sceneCategory={c.scenario?.category}
                seedLines={dialogueItems
                  .slice(0, activeIndex + 1)
                  .map((d) => ({ speaker: d.speaker, text: d.dialogue }))}
                onClose={() => {
                  c.jumpIn.setCmd('none');
                  c.setJumpInOpen(false);
                }}
                onOpenPaywall={() => {
                  c.setJumpInOpen(false);
                  c.navigation.navigate('Paywall');
                }}
                onPlayAudio={c.jumpIn.playUri}
                onStartRecord={c.jumpIn.startRecord}
                onStopRecord={c.jumpIn.stopRecord}
                registerAudioHandlers={c.jumpIn.register}
              />
            ) : !isShadowingMode ? (
              <SceneExploreMode
                currentDialogue={c.currentDialogue}
                sceneHotspots={c.sceneHotspots}
                activeHotspotIndex={c.activeHotspotIndex}
                onGoToHotspot={c.goToHotspot}
                onStartShadowing={() =>
                  dispatch({
                    type: 'START_SHADOWING',
                    items: selectKeyShadowingLines(dialogueItems, 3),
                  })
                }
                onPlayLine={c.handleReplay}
                repeatsPerStep={c.repeatsPerStep}
                onChangeRepeatsPerStep={c.setRepeatsPerStep}
                repeatCount={c.repeatCount}
                rtl={rtl}
                t={c.t}
              />
            ) : (
              <SceneShadowingSheetContent c={c} />
            )}

            {isShadowingMode && !jumpInOpen && dialogueItems.length > 0 && (
              <TouchableOpacity
                activeOpacity={0.82}
                style={sceneStyles.hotspotSelfCheckBar}
                onPress={() => c.setHotspotSelfCheckOpen(true)}
              >
                <Text style={sceneStyles.hotspotSelfCheckText}>
                  {rtl
                    ? `مرور کل بخش ${c.activeHotspotIndex + 1} (بدون نمره)`
                    : `Practice Part ${c.activeHotspotIndex + 1} (No Score)`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      )}

      {!isShadowingMode && !jumpInOpen && (
        <View style={[sceneStyles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <PlayerControlsBar
            activeStepIndex={1}
            accentColor={c.stepAccentColor}
            playing={c.playing}
            actionCommand={c.actionCommand}
            onStartRecord={(withReference) => {
              if (c.requireAuthForSecondScene()) return;
              dispatch({ type: 'START_RECORD', withReference });
            }}
            onStopRecord={() => dispatch({ type: 'STOP_RECORD' })}
            playbackRate={c.effectivePlaybackRate}
            isSpeedLadder={c.speedMode === 'ladder'}
            toggleSpeed={c.toggleSpeed}
            togglePlay={c.togglePlay}
            onPrevDialogue={c.handlePrevDialogue}
            onNextDialogue={c.handleNextDialogue}
            onReplay={c.handleReplay}
            hasRecordingForCurrentLine={!!c.recordings[activeIndex]}
            onPlayMyRecording={() => c.playRecordingOfLine(activeIndex)}
            rtl={rtl}
            flowMode="classic_steps"
          />
        </View>
      )}
    </>
  );
};

