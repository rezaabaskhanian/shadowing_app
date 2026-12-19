import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import {
  ChevronDown, ChevronUp, Mic, Pause, Play, RotateCcw,
  SkipBack, SkipForward, Sparkles, Square, Volume2,
} from 'lucide-react-native';

import { ensureMicPermission } from '../../../services/micPermission';
import type { AudioActionCommand } from '../types';
import type { PracticeFlowMode } from '../../../data/PracticeSettingsContext';
import { playerControlsStyles as styles } from './PlayerControlsBarStyles';

export interface PlayerControlsBarProps {
  activeStepIndex: number;
  accentColor: string;
  playing: boolean;
  actionCommand: AudioActionCommand;
  onStartRecord: (withReference: boolean) => void;
  onStopRecord: () => void;
  playbackRate: number;
  toggleSpeed: () => void;
  togglePlay: () => void;
  onPrevDialogue: () => void;
  onNextDialogue: () => void;
  onReplay: () => void;
  hasRecordingForCurrentLine: boolean;
  onPlayMyRecording: () => void;
  isSpeedLadder?: boolean;
  rtl?: boolean;
  flowMode?: PracticeFlowMode;
}

export const PlayerControlsBar: React.FC<PlayerControlsBarProps> = ({
  activeStepIndex, playing, actionCommand, onStartRecord, onStopRecord,
  playbackRate, toggleSpeed, togglePlay, onPrevDialogue, onNextDialogue,
  onReplay, hasRecordingForCurrentLine, onPlayMyRecording,
  isSpeedLadder, rtl = false, flowMode = 'smart_flow',
}) => {
  const micGrantedRef = React.useRef(false);
  React.useEffect(() => {
    if (activeStepIndex === 0 || activeStepIndex === 1 || activeStepIndex === 2) {
      ensureMicPermission().then((g) => { micGrantedRef.current = g; });
    }
  }, [activeStepIndex]);

  const recording = actionCommand === 'start_record';
  const statusLabel = rtl ? 'در حال گوش دادن' : 'Listening';

  const startRecord = React.useCallback((withRef: boolean) => {
    if (micGrantedRef.current) {
      onStartRecord(withRef);
      return;
    }
    ensureMicPermission().then((g) => {
      micGrantedRef.current = g;
      if (g) onStartRecord(withRef);
    });
  }, [onStartRecord]);

  const [dockCollapsed, setDockCollapsed] = React.useState(false);
  const isRecordStage = activeStepIndex === 2;
  const isCompareStage = activeStepIndex === 3;
  const isCompactPillDock = isRecordStage || isCompareStage;
  const mainBtnDisabled =
    (activeStepIndex === 2 && playing && !recording) ||
    (flowMode === 'smart_flow' && activeStepIndex === 1 && !recording);

  const renderCenterContent = () => {
    if (recording) {
      return isCompactPillDock ? (
        <Square size={18} color="#FFFFFF" fill="#FFFFFF" />
      ) : (
        <><Square size={15} color="#FFFFFF" fill="#FFFFFF" /><Text style={styles.centerCoralText}>{rtl ? 'توقف ضبط' : 'Stop'}</Text></>
      );
    }
    if (isRecordStage) return playing ? <Volume2 size={22} color="#FFFFFF" /> : <Mic size={22} color="#FFFFFF" />;
    if (isCompareStage) {
      return playing
        ? <Pause size={22} color="#FFFFFF" fill="#FFFFFF" />
        : <Play size={22} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 2 }} />;
    }
    if (activeStepIndex === 0) {
      return <><Mic size={16} color="#FFFFFF" /><Text style={styles.centerCoralText}>{rtl ? 'ضبط صدا' : 'Record'}</Text></>;
    }
    if (flowMode === 'smart_flow' && activeStepIndex === 1) {
      return playing
        ? <><Volume2 size={16} color="#FFFFFF" /><Text style={styles.centerCoralText}>{rtl ? 'گوش دهید' : 'Listen'}</Text></>
        : <><Sparkles size={16} color="#FFFFFF" /><Text style={styles.centerCoralText}>{rtl ? 'تکرار' : 'Repeat'}</Text></>;
    }
    return playing
      ? <><Pause size={16} color="#FFFFFF" fill="#FFFFFF" /><Text style={styles.centerCoralText}>{rtl ? 'توقف' : 'Pause'}</Text></>
      : <><Play size={16} color="#FFFFFF" fill="#FFFFFF" /><Text style={styles.centerCoralText}>{rtl ? 'پخش' : 'Play'}</Text></>;
  };

  return (
    <View style={[styles.darkDock, (isCompactPillDock || dockCollapsed) && styles.darkDockPill]}>
      {!isCompactPillDock && (
        <View style={[styles.dockStatusRow, rtl && styles.rowReverse]}>
          <View style={[styles.dockStatusRight, rtl && styles.rowReverse]}>
            <View style={styles.dockStatusDot} />
            <Text style={styles.dockStatusText} numberOfLines={1}>{statusLabel}</Text>
          </View>
          <View style={[styles.dockStatusActions, rtl && styles.rowReverse]}>
            <View style={styles.dockWaveBars}>
              {[6, 12, 16, 10, 7].map((h, i) => (
                <View key={i} style={[styles.dockWaveBar, { height: h, opacity: recording || playing ? 1 : 0.6 }]} />
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setDockCollapsed((v) => !v)}
              style={styles.dockCollapseBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.75}
            >
              {dockCollapsed ? <ChevronUp size={15} color="#D6D3CE" /> : <ChevronDown size={15} color="#D6D3CE" />}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {!dockCollapsed && (
        <View style={styles.controlsBar}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.outerPillBtn, isSpeedLadder && styles.speedLadderBtn]}
            onPress={toggleSpeed}
          >
            <Text style={[styles.speedPillText, isSpeedLadder && styles.speedLadderPillText]}>
              {isSpeedLadder ? `🪜 ${playbackRate}x` : `${playbackRate}x`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.transportBtn} onPress={onPrevDialogue} activeOpacity={0.75}>
            <SkipBack size={18} color="#FFFFFF" fill="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={mainBtnDisabled}
            style={[
              isRecordStage ? styles.centerMicCircle : isCompareStage ? styles.centerCompareCircle : styles.centerCoralPill,
              recording && styles.centerMicBtnActive,
              mainBtnDisabled ? styles.centerMicBtnPlaying : null,
            ]}
            onPress={() => {
              if (recording) onStopRecord();
              else if (activeStepIndex === 0) startRecord(false);
              else if (activeStepIndex === 2) { if (!playing) startRecord(false); }
              else if (!(flowMode === 'smart_flow' && activeStepIndex === 1)) togglePlay();
            }}
          >
            {renderCenterContent()}
          </TouchableOpacity>

          <TouchableOpacity style={styles.transportBtn} onPress={onNextDialogue} activeOpacity={0.75}>
            <SkipForward size={18} color="#FFFFFF" fill="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.circleActionBtn, activeStepIndex === 2 && !hasRecordingForCurrentLine ? styles.smallPlayBtnDisabled : null]}
            disabled={activeStepIndex === 2 && !hasRecordingForCurrentLine}
            activeOpacity={0.8}
            onPress={
              activeStepIndex === 0 ? togglePlay
                : activeStepIndex === 2 ? onPlayMyRecording
                : activeStepIndex === 3 ? () => startRecord(false)
                : onReplay
            }
          >
            {activeStepIndex === 0 ? (
              playing ? <Pause size={16} color="#FFFFFF" fill="#FFFFFF" /> : <RotateCcw size={16} color="#FFFFFF" />
            ) : activeStepIndex === 1 ? (
              <RotateCcw size={16} color="#FFFFFF" />
            ) : activeStepIndex === 3 ? (
              <Mic size={17} color="#FFFFFF" />
            ) : (
              <Volume2 size={16} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      )}

      {isRecordStage && <Text style={styles.recordDockHint}>{statusLabel}</Text>}
    </View>
  );
};
