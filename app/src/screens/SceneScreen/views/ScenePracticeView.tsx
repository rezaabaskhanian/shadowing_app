import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SceneCameraHero } from '../SceneCameraHero';
import { SceneJumpInCard } from '../SceneJumpInCard';
import { sceneStyles } from '../sceneStyles';
import { SceneListeningView } from './SceneListeningView';
import { SceneShadowingSheetContent } from './SceneShadowingSheetContent';
import { SceneStitchShadowingSection } from './SceneStitchShadowingSection';
import type { SceneController } from '../hooks/useSceneController';

/** بدنه اصلی صحنه فعال: شادویینگ ۴مرحله‌ای، نمای گوش‌دادن جدید، یا حالت JumpIn. */
export const ScenePracticeView: React.FC<{ c: SceneController }> = ({ c }) => {
  const { dialogueItems, activeIndex, insets, isShadowingMode, jumpInOpen, rtl } = c;

  if (isShadowingMode && !jumpInOpen) {
    return <SceneStitchShadowingSection c={c} />;
  }

  if (!isShadowingMode && !jumpInOpen) {
    return <SceneListeningView c={c} />;
  }

  const activeCameraTarget = dialogueItems[activeIndex]
    ? {
        x: dialogueItems[activeIndex].x,
        y: dialogueItems[activeIndex].y,
        hotspotId: dialogueItems[activeIndex].hotspotId,
      }
    : undefined;

  return (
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
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
          sceneStyles.playerSheetExplore,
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
  );
};
