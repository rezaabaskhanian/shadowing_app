import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { FONT_FAMILY } from '../../../theme/typography';
import { ShadowingPracticePanel } from '../shadowing';
import { ttsStopThenSpeak } from '../sceneTts';
import type { SceneController } from '../hooks/useSceneController';

/** محتوای کارت شادویینگ چندمرحله‌ای در شیت پایین صفحه. */
export const SceneShadowingSheetContent: React.FC<{ c: SceneController }> = ({ c }) => {
  const { rtl, coverImage, currentDialogue, scenario, sceneHotspots, activePartIndex } = c;
  const { allDialogueItems, setActivePartIndex, clearPartResults, dispatch } = c;

  const passedLines = Object.entries(c.evaluations)
    .filter(([, ev]) => ev && !ev.is_estimated && ev.overall_score >= 70)
    .map(([idx]) => Number(idx));

  return (
    <>
      <View style={[styles.speakerHeader, rtl && styles.rowReverse]}>
        <View style={[styles.speakerInfo, rtl && styles.rowReverse]}>
          <Image source={coverImage} style={styles.avatar} resizeMode="cover" />
          <View>
            <Text style={styles.speakerName}>
              {currentDialogue.speaker || (rtl ? 'گوینده صحنه' : 'Speaker')}
            </Text>
            <Text style={styles.sceneTitle} numberOfLines={1}>
              {scenario?.title || ''}
            </Text>
          </View>
        </View>

        {sceneHotspots.length > 1 && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              const nextIdx =
                activePartIndex === null
                  ? 0
                  : activePartIndex + 1 < sceneHotspots.length
                  ? activePartIndex + 1
                  : 0;
              const hsId = sceneHotspots[nextIdx]?.id;
              const partLines = hsId
                ? allDialogueItems.filter((d) => d.hotspotId === hsId)
                : allDialogueItems;
              setActivePartIndex(nextIdx);
              clearPartResults();
              dispatch({
                type: 'START_SHADOWING',
                items: partLines.length > 0 ? partLines : allDialogueItems,
              });
            }}
            style={styles.partChip}
          >
            <Text style={styles.partChipText}>
              {rtl
                ? `پارت ${(activePartIndex ?? 0) + 1}/${sceneHotspots.length} ↻`
                : `Part ${(activePartIndex ?? 0) + 1}/${sceneHotspots.length} ↻`}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ShadowingPracticePanel
        language={c.language}
        t={c.t}
        accentColor={c.stepAccentColor}
        accentLightColor={c.stepAccentLightColor}
        activeStepIndex={c.activeStepIndex}
        onChangeStep={c.requestStepChange}
        flowMode={c.flowMode}
        onChangeFlowMode={c.setFlowMode}
        smartPhase={c.smartPhase}
        currentDialogue={currentDialogue}
        playing={c.playing}
        actionCommand={c.actionCommand}
        onOpenLeitner={() => c.navigation.navigate('Leitner')}
        onOpenRecordings={() => c.navigation.navigate('MyRecordings')}
        saveState={c.saveState}
        savedFileName={c.savedFileName}
        evaluation={c.currentEvaluation}
        evalState={c.currentEvalState}
        evalError={c.currentEvalError}
        onScoreCurrentLine={c.scoreCurrentLine}
        recordedLines={c.recordedLineNumbers}
        passedLines={passedLines}
        hasRecordingForCurrentLine={!!c.recordings[c.activeIndex]}
        onPlayMyRecording={() => c.playRecordingOfLine(c.activeIndex)}
        onPlayRecordingOfLine={c.playRecordingOfLine}
        onPlayOriginal={c.playOriginalOfLine}
        onPlayAllRecordings={c.playAllRecordings}
        onStopPlayAll={c.stopPlayAll}
        isPlayingAll={c.playAllQueue.length > 0}
        dialogueLines={c.dialogueLineLabels}
        activeLineIndex={c.activeIndex}
        onSelectLine={c.selectLine}
        textRevealed={c.textRevealed}
        onToggleRevealText={c.toggleRevealText}
        recordingUnavailable={!c.canRecord}
        repeatCount={c.repeatCount}
        totalRepeats={c.targetRepeats}
        autoRepeat={c.isAutoStep}
        completedSteps={c.completedSteps}
        onNextStep={() => c.goToNextStep(true)}
        masterPositionSeconds={c.masterPositionSeconds}
        recordingPositionSeconds={c.recordingPositionSeconds}
        textDisplayMode={c.textDisplayMode}
        onChangeTextDisplayMode={c.setTextDisplayMode}
        shadowPromptState={c.shadowPromptState}
        countdownNum={c.countdownNum}
        onConfirmReady={c.handleConfirmReady}
        onStartMumbling={c.handleStartMumbling}
        onStartRecord={() => {
          if (c.requireAuthForSecondScene()) return;
          dispatch({ type: 'START_RECORD', withReference: false });
        }}
        onStopRecord={c.handleStopRecord}
        onReplayCurrent={c.handleReplayCurrent}
        onListenAndRecord={c.handleListenAndRecord}
        onNextLine={() => c.selectLine(c.activeIndex + 1)}
        hasNextLine={c.activeIndex + 1 < c.dialogueItems.length}
        onOpenGuide={c.handleOpenGuide}
        onOpenSettings={() => c.setSettingsModalVisible(true)}
        onSpeakChunk={(chunk) => {
          dispatch({ type: 'PAUSE' });
          ttsStopThenSpeak(chunk);
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  speakerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  speakerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#EFEAE2',
  },
  speakerName: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  sceneTitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#6B6560',
  },
  partChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#F3EFEA',
  },
  partChipText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#57534E',
  },
});

