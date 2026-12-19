import React, { useState } from 'react';
import { View } from 'react-native';
import type { SpokenSrsItem } from '../../../data/spokenSrs';
import { SceneIntroScreen } from '../SceneIntroScreen';
import { SpokenRetentionBanner } from '../intro/SpokenRetentionBanner';
import { getSpeakingTier, isB2PlusTier } from '../shadowing/b1ExtendedQa';
import { SpokenReviewModal } from '../shadowing/SpokenReviewModal';
import { sceneStyles } from '../sceneStyles';
import type { SceneController } from '../hooks/useSceneController';

export const SceneIntroSection: React.FC<{ c: SceneController }> = ({ c }) => {
  const activeScenario = c.scenario || c.metaScenario;
  const [reviewItems, setReviewItems] = useState<SpokenSrsItem[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [retentionRefresh, setRetentionRefresh] = useState(0);

  return (
    <View style={sceneStyles.container}>
      <SceneIntroScreen
        scenario={activeScenario}
        dialogueItems={c.dialogueItems}
        coverImage={c.coverImage}
        screenHeight={c.screenHeight}
        showAllDialogues={c.showAllDialogues}
        onShowAllDialogues={() => c.setShowAllDialogues(true)}
        onClose={c.resetToHome}
        onEnterScene={c.handleEnterScene}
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
        retentionSlot={
          <SpokenRetentionBanner
            rtl={c.rtl}
            refreshKey={retentionRefresh}
            onStartReview={(items) => {
              setReviewItems(items);
              setReviewOpen(true);
            }}
            onStartCombinedChallenge={(challenge) => {
              const isAdvanced = isB2PlusTier(getSpeakingTier(activeScenario?.level));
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
          />
        }
        rtl={c.rtl}
        t={c.t}
      />

      <SpokenReviewModal
        visible={reviewOpen}
        items={reviewItems}
        rtl={c.rtl}
        onClose={() => {
          setReviewOpen(false);
          setRetentionRefresh((n) => n + 1);
        }}
      />
    </View>
  );
};
