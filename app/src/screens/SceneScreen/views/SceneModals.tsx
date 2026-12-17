import React from 'react';
import { StreakInfoModal } from '../../../components/StreakInfoModal';
import { FullSceneSelfCheckModal } from '../../../components/FullSceneSelfCheckModal';
import { VocalWarmUpModal, PracticeSettingsModal } from '../shadowing';
import { ShadowingGuideModal } from '../shadowing/ShadowingGuideModal';
import { PatternDrillModal } from '../shadowing/PatternDrillModal';
import { ttsStopThenSpeak } from '../sceneTts';
import type { SceneController } from '../hooks/useSceneController';

/** مودال‌های صفحه صحنه (استریک، راهنما، گرم‌کردن صدا، تنظیمات، مرور کل بخش و دریل الگو). */
export const SceneModals: React.FC<{ c: SceneController }> = ({ c }) => {
  const { dialogueItems, sceneHotspots, rtl } = c;

  return (
    <>
      <StreakInfoModal
        visible={c.streakInfoVisible}
        onClose={() => c.setStreakInfoVisible(false)}
        streak={c.streakCount}
        freezes={c.streakFreezes}
      />

      <ShadowingGuideModal
        visible={c.guideModalVisible}
        onClose={c.handleCloseGuide}
        language={c.language}
        initialMode={c.flowMode}
        onSelectMode={(mode) => c.setFlowMode(mode)}
        onOpenWarmUp={() => c.setWarmUpVisible(true)}
      />

      <VocalWarmUpModal
        visible={c.warmUpVisible}
        onClose={() => c.setWarmUpVisible(false)}
        rtl={rtl}
      />

      <PracticeSettingsModal
        visible={c.settingsModalVisible}
        onClose={() => c.setSettingsModalVisible(false)}
        rtl={rtl}
        flowMode={c.flowMode}
        onChangeFlowMode={c.setFlowMode}
        textDisplayMode={c.textDisplayMode}
        onChangeTextDisplayMode={c.setTextDisplayMode}
        repeatsPerStep={c.repeatsPerStep}
        onChangeRepeatsPerStep={c.setRepeatsPerStep}
        progressiveShadowing={c.progressiveShadowing}
        onToggleProgressiveShadowing={c.setProgressiveShadowing}
        showProsodyGuide={c.showProsodyGuide}
        onToggleProsodyGuide={c.setShowProsodyGuide}
        onOpenGuide={c.handleOpenGuide}
        onOpenWarmUp={() => c.setWarmUpVisible(true)}
      />

      <FullSceneSelfCheckModal
        visible={c.hotspotSelfCheckOpen}
        onClose={() => c.setHotspotSelfCheckOpen(false)}
        title={c.scenario?.title}
        lines={dialogueItems.map((d, idx) => ({
          id: d.id || String(idx),
          speaker: d.speaker,
          english: d.dialogue,
          persian: d.translation,
          audioUrl: d.audioUrl,
        }))}
        hotspots={sceneHotspots
          .map((hs, idx) => ({
            id: hs.id || String(idx),
            title: hs.speaker || (rtl ? `بخش ${idx + 1}` : `Part ${idx + 1}`),
            lines: dialogueItems
              .filter((d) => d.hotspotId === hs.id)
              .map((d, li) => ({
                id: d.id || `${hs.id}-${li}`,
                speaker: d.speaker,
                english: d.dialogue,
                persian: d.translation,
                audioUrl: d.audioUrl,
              })),
          }))
          .filter((g) => g.lines.length > 0)}
        initialHotspotIndex={c.activeHotspotIndex}
        rtl={rtl}
      />

      <PatternDrillModal
        visible={c.patternDrillOpen}
        onClose={() => {
          c.drill.setCmd('none');
          c.setPatternDrillOpen(false);
        }}
        dialogueItems={dialogueItems}
        onSpeakText={ttsStopThenSpeak}
        onStartRecord={c.drill.startRecord}
        onStopRecord={c.drill.stopRecord}
        registerAudioHandlers={c.drill.register}
        rtl={rtl}
      />
    </>
  );
};

