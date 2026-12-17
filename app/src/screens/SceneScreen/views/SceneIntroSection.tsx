import React from 'react';
import { View } from 'react-native';
import { SceneIntroScreen } from '../SceneIntroScreen';
import { ShadowingGuideModal } from '../shadowing/ShadowingGuideModal';
import { VocalWarmUpModal } from '../shadowing';
import { sceneStyles } from '../sceneStyles';
import type { SceneController } from '../hooks/useSceneController';

export const SceneIntroSection: React.FC<{ c: SceneController }> = ({ c }) => {
  const activeScenario = c.scenario || c.metaScenario;

  return (
    <View style={sceneStyles.container}>
      <SceneIntroScreen
        scenario={activeScenario}
        dialogueItems={c.dialogueItems}
        coverImage={c.coverImage}
        screenHeight={c.screenHeight}
        showAllDialogues={c.showAllDialogues}
        onShowAllDialogues={() => c.setShowAllDialogues(true)}
        onClose={() => c.dispatch({ type: 'EXIT_SHADOWING' })}
        onEnterScene={c.handleEnterScene}
        onOpenGuide={c.handleOpenGuide}
        onOpenWarmUp={() => c.setWarmUpVisible(true)}
        onOpenLanguageLab={
          activeScenario?.id
            ? () =>
                c.navigation.navigate('LanguageLab', {
                  scenarioId: activeScenario.id,
                  openedAt: Date.now(),
                })
            : undefined
        }
        audioPrep={c.audioPrep}
        onRetryAudio={c.retryAudio}
        loadFailed={c.loadFailed}
        onRetryLoad={c.retryLoad}
        isLocked={c.isLocked}
        lockMessage={c.lockMessage}
        onOpenPaywall={() => c.navigation.navigate('Paywall')}
        linkedVideoClip={c.linkedVideoClip}
        onStartVideoClip={
          c.linkedVideoClip
            ? () =>
                c.navigation.navigate('VideoClip', {
                  clipId: c.linkedVideoClip!.id,
                  openedAt: Date.now(),
                })
            : undefined
        }
        rtl={c.rtl}
        flowMode={c.flowMode}
        t={c.t}
      />
      <ShadowingGuideModal
        visible={c.guideModalVisible}
        onClose={c.handleCloseIntroGuide}
        language={c.language}
        initialMode={c.flowMode}
        onSelectMode={(mode) => c.setFlowMode(mode)}
        onOpenWarmUp={() => c.setWarmUpVisible(true)}
      />
      <VocalWarmUpModal
        visible={c.warmUpVisible}
        onClose={() => c.setWarmUpVisible(false)}
        rtl={c.rtl}
      />
    </View>
  );
};

