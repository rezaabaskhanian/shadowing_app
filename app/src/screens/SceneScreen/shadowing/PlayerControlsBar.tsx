import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronUp, Mic, Pause, Play, RotateCcw, SkipBack, SkipForward, Sparkles, Square, Volume2 } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import { SHADOWS } from '../../../theme/elevation';
import { ensureMicPermission } from '../../../services/micPermission';
import type { AudioActionCommand } from '../types';
import type { PracticeFlowMode } from '../../../data/PracticeSettingsContext';

/**
 * ردیف کنترل‌های یکپارچه‌ی پایین: قبلی · سرعت · دکمه‌ی اصلی (پخش/ضبط) ·
 * دکمه‌ی فرعی · بعدی.
 *
 * دکمه‌ی اصلی و فرعی بسته به مرحله معنی‌شان عوض می‌شود:
 *  - Listen (۰): دکمه‌ی اصلی پخش/توقف، فرعی تکرار.
 *  - Shadow (۱): دکمه‌ی اصلی ضبط (کلیک برای شروع/پایان)، فرعی «تکرار».
 *  - Record (۲): دکمه‌ی اصلی ضبط (کلیک برای شروع/پایان)، فرعی «صدای خودم را بشنو».
 *  - Compare (۳): دکمه‌ی اصلی پخش/توقف، فرعی «ضبط دوباره».
 */
export const PlayerControlsBar: React.FC<{
  activeStepIndex: number;
  /** رنگ اختصاصیِ مرحله‌ی فعلی؛ وقتی واقعاً درحال ضبطیم، قرمزِ ثابت جایگزینش می‌شود. */
  accentColor: string;
  playing: boolean;
  actionCommand: AudioActionCommand;
  /** شروع ضبط؛ پارامتر یعنی صدای مرجع هم هم‌زمان پخش شود (مرحله‌ی شدو). */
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
  /** آیا حالت نردبان سرعت هوشمند فعال است */
  isSpeedLadder?: boolean;
  /** در فارسی ترتیب دکمه‌ها برعکس است: «قبلی» سمت راست. */
  rtl?: boolean;
  flowMode?: PracticeFlowMode;
}> = ({
  activeStepIndex,
  accentColor: _accentColor,
  playing,
  actionCommand,
  onStartRecord,
  onStopRecord,
  playbackRate,
  toggleSpeed,
  togglePlay,
  onPrevDialogue,
  onNextDialogue,
  onReplay,
  hasRecordingForCurrentLine,
  onPlayMyRecording,
  isSpeedLadder,
  rtl = false,
  flowMode = 'smart_flow',
}) => {
  // مجوز میکروفن را از همان لحظه ورود به تمرین می‌گیریم تا ضبط در صفحه اول بدون تأخیر شروع شود.
  const micGrantedRef = React.useRef(false);
  React.useEffect(() => {
    if (activeStepIndex === 0 || activeStepIndex === 1 || activeStepIndex === 2) {
      ensureMicPermission().then((granted) => {
        micGrantedRef.current = granted;
      });
    }
  }, [activeStepIndex]);

  const recording = actionCommand === 'start_record';
  const statusLabel = recording
    ? rtl
      ? 'در حال ضبط صدا...'
      : 'Recording...'
    : playing
    ? rtl
      ? 'در حال گوش دادن • آماده تکرار'
      : 'Listening • Ready to repeat'
    : rtl
    ? 'نوبت شماست • آماده تکرار'
    : 'Your turn • Ready to repeat';

  const startRecord = React.useCallback(
    (withReference: boolean) => {
      if (micGrantedRef.current) {
        onStartRecord(withReference);
        return;
      }
      ensureMicPermission().then((granted) => {
        micGrantedRef.current = granted;
        if (granted) onStartRecord(withReference);
      });
    },
    [onStartRecord]
  );

  const [dockCollapsed, setDockCollapsed] = React.useState(false);

  const isRecordStage = activeStepIndex === 2;
  const isCompareStage = activeStepIndex === 3;
  const isCompactPillDock = isRecordStage || isCompareStage;

  return (
    <View style={[styles.darkDock, (isCompactPillDock || dockCollapsed) && styles.darkDockPill]}>
      {/* ردیف وضعیت بالای داک (در حالت‌های غیر از ضبط و مقایسه کلاسیک) */}
      {!isCompactPillDock && (
        <View style={[styles.dockStatusRow, rtl && styles.rowReverse]}>
          <View style={[styles.dockStatusRight, rtl && styles.rowReverse]}>
            <View style={styles.dockStatusDot} />
            <Text style={styles.dockStatusText} numberOfLines={1}>
              {statusLabel}
            </Text>
          </View>
          <View style={[styles.dockStatusActions, rtl && styles.rowReverse]}>
            <View style={styles.dockWaveBars}>
              {[6, 12, 16, 10, 7].map((h, i) => (
                <View
                  key={i}
                  style={[
                    styles.dockWaveBar,
                    { height: h, opacity: recording || playing ? 1 : 0.6 },
                  ]}
                />
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setDockCollapsed((v) => !v)}
              style={styles.dockCollapseBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.75}
            >
              {dockCollapsed ? (
                <ChevronUp size={15} color="#D6D3CE" />
              ) : (
                <ChevronDown size={15} color="#D6D3CE" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ردیف کنترل‌های پایین داک مشکی (قابل جمع‌شدن برای تمرکز بیشتر روی صحنه) */}
      {!dockCollapsed && (
        <View style={styles.controlsBar}>
        {/* سرعت پخش */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={[styles.outerPillBtn, isSpeedLadder && styles.speedLadderBtn]}
          onPress={toggleSpeed}
        >
          <Text style={[styles.speedPillText, isSpeedLadder && styles.speedLadderPillText]}>
            {isSpeedLadder ? `🪜 ${playbackRate}x` : `${playbackRate}x`}
          </Text>
        </TouchableOpacity>

        {/* جمله قبلی */}
        <TouchableOpacity style={styles.transportBtn} onPress={onPrevDialogue} activeOpacity={0.75}>
          <SkipBack size={18} color="#FFFFFF" fill="#FFFFFF" />
        </TouchableOpacity>

        {/* دکمه اصلی وسط: در گام ضبط دایره میکروفون مرجانی، در مقایسه دایره پخش سبز، در بقیه کپسول مرجانی */}
        <TouchableOpacity
          activeOpacity={0.85}
          disabled={(activeStepIndex === 2 && playing && !recording) || (flowMode === 'smart_flow' && activeStepIndex === 1 && !recording)}
          style={[
            isRecordStage
              ? styles.centerMicCircle
              : isCompareStage
              ? styles.centerCompareCircle
              : styles.centerCoralPill,
            recording && styles.centerMicBtnActive,
            (activeStepIndex === 2 && playing && !recording) || (flowMode === 'smart_flow' && activeStepIndex === 1 && !recording)
              ? styles.centerMicBtnPlaying
              : null,
          ]}
          onPress={() => {
            if (recording) {
              onStopRecord();
            } else if (activeStepIndex === 0) {
              startRecord(false);
            } else if (activeStepIndex === 2) {
              if (!playing) {
                startRecord(false);
              }
            } else if (flowMode === 'smart_flow' && activeStepIndex === 1) {
              // جریان هوشمند: شروع ضبط خودکار از طریق دکمه تایید صحنه
            } else {
              togglePlay();
            }
          }}
        >
          {recording ? (
            isCompactPillDock ? (
              <Square size={18} color="#FFFFFF" fill="#FFFFFF" />
            ) : (
              <>
                <Square size={15} color="#FFFFFF" fill="#FFFFFF" />
                <Text style={styles.centerCoralText}>{rtl ? 'توقف ضبط' : 'Stop'}</Text>
              </>
            )
          ) : isRecordStage ? (
            playing ? (
              <Volume2 size={22} color="#FFFFFF" />
            ) : (
              <Mic size={22} color="#FFFFFF" />
            )
          ) : isCompareStage ? (
            playing ? (
              <Pause size={22} color="#FFFFFF" fill="#FFFFFF" />
            ) : (
              <Play size={22} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 2 }} />
            )
          ) : activeStepIndex === 0 ? (
            <>
              <Mic size={16} color="#FFFFFF" />
              <Text style={styles.centerCoralText}>{rtl ? 'ضبط صدا' : 'Record'}</Text>
            </>
          ) : flowMode === 'smart_flow' && activeStepIndex === 1 ? (
            playing ? (
              <>
                <Volume2 size={16} color="#FFFFFF" />
                <Text style={styles.centerCoralText}>{rtl ? 'گوش دهید' : 'Listen'}</Text>
              </>
            ) : (
              <>
                <Sparkles size={16} color="#FFFFFF" />
                <Text style={styles.centerCoralText}>{rtl ? 'تکرار' : 'Repeat'}</Text>
              </>
            )
          ) : playing ? (
            <>
              <Pause size={16} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.centerCoralText}>{rtl ? 'توقف' : 'Pause'}</Text>
            </>
          ) : (
            <>
              <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.centerCoralText}>{rtl ? 'پخش' : 'Play'}</Text>
            </>
          )}
        </TouchableOpacity>

        {/* جمله بعدی */}
        <TouchableOpacity style={styles.transportBtn} onPress={onNextDialogue} activeOpacity={0.75}>
          <SkipForward size={18} color="#FFFFFF" fill="#FFFFFF" />
        </TouchableOpacity>

        {/* دکمه پخش / تکرار / صدای من */}
        <TouchableOpacity
          style={[
            styles.circleActionBtn,
            activeStepIndex === 2 && !hasRecordingForCurrentLine ? styles.smallPlayBtnDisabled : null,
          ]}
          disabled={activeStepIndex === 2 && !hasRecordingForCurrentLine}
          activeOpacity={0.8}
          onPress={
            activeStepIndex === 0
              ? togglePlay
              : activeStepIndex === 1
              ? (playing ? togglePlay : onReplay)
              : activeStepIndex === 2
              ? onPlayMyRecording
              : activeStepIndex === 3
              ? () => startRecord(false)
              : onReplay
          }
        >
          {activeStepIndex === 0 ? (
            playing ? (
              <Pause size={16} color="#FFFFFF" fill="#FFFFFF" />
            ) : (
              <RotateCcw size={16} color="#FFFFFF" />
            )
          ) : activeStepIndex === 1 ? (
            playing ? (
              <Pause size={16} color="#FFFFFF" fill="#FFFFFF" />
            ) : (
              <RotateCcw size={16} color="#FFFFFF" />
            )
          ) : activeStepIndex === 3 ? (
            <Mic size={17} color="#FFFFFF" />
          ) : (
            <Volume2 size={16} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>
      )}

      {isRecordStage && (
        <Text style={styles.recordDockHint}>
          {recording
            ? rtl
              ? 'در حال ضبط صدا... برای توقف لمس کنید'
              : 'Recording... Tap to stop'
            : playing
            ? rtl
              ? 'در حال پخش جمله... گوش دهید'
              : 'Playing sentence... Listen'
            : rtl
            ? 'نوبت شماست! برای ضبط لمس کنید'
            : 'Your turn! Tap to record'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  darkDock: {
    backgroundColor: '#181615',
    borderRadius: 26,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 12,
    gap: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  darkDockPill: {
    borderRadius: 34,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 8,
  },
  centerMicCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF4D15',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  centerCompareCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#0E7C5B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E7C5B',
    shadowOpacity: 0.38,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  recordDockHint: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
  },
  dockStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  dockStatusRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  dockStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF4D15',
  },
  dockStatusText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  dockWaveBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dockWaveBar: {
    width: 2.5,
    borderRadius: 1.5,
    backgroundColor: '#FF4D15',
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  outerPillBtn: {
    minWidth: 50,
    height: 38,
    paddingHorizontal: 10,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transportBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedPillText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
  },
  speedLadderBtn: {
    backgroundColor: 'rgba(255, 77, 21, 0.22)',
  },
  speedLadderPillText: {
    color: '#FF7043',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
  },
  centerCoralPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 22,
    backgroundColor: '#FF4D15',
    shadowColor: '#FF4D15',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  centerCoralText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  circleActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPlayBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.level2,
    elevation: 6,
  },
  centerMicBtnActive: {
    backgroundColor: '#DC2626',
    shadowColor: '#DC2626',
  },
  centerMicBtnPlaying: {
    opacity: 0.75,
  },
  micActionBtn: {
    backgroundColor: '#FFF5F0',
    borderColor: COLORS.primary,
  },
  micRecordingBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },
  smallPlayBtnDisabled: {
    opacity: 0.35,
    backgroundColor: '#FAF7F2',
  },
  dockStatusActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dockCollapseBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
