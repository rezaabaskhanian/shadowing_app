import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react-native';
import { FONT_FAMILY } from '../../../theme/typography';

import type { DialogueItem } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import type { AudioActionCommand } from '../types';
import type { PracticeFlowMode, TextDisplayMode } from '../../../data/PracticeSettingsContext';

import { StepTabs } from './StepTabs';
import { LineChipsRow } from './LineChipsRow';
import { DialogueSentenceBox } from './DialogueSentenceBox';
import { PracticeWaveformCard } from './PracticeWaveformCard';
import { RecordingsList } from './RecordingsList';

interface ShadowingPracticePanelProps {
  language: string;
  t: (key: string) => string;
  /** رنگ اختصاصیِ مرحله‌ی فعلی (آبی/بنفش/نارنجی/سبز)؛ نگاه کن به STEP_ACCENT_COLOR در StepTabs. */
  accentColor: string;
  /** نسخه‌ی کم‌رنگِ همون accentColor؛ نگاه کن به STEP_ACCENT_LIGHT_COLOR در StepTabs. */
  accentLightColor: string;
  activeStepIndex: number;
  onChangeStep: (stepIdx: number) => void;
  currentDialogue: DialogueItem;
  playing: boolean;
  actionCommand: AudioActionCommand;
  onOpenLeitner: () => void;
  /** رفتن به صفحه‌ی «ضبط‌های من» برای گوش‌دادن دوباره به ضبط‌های قبلی. */
  onOpenRecordings: () => void;
  /** وضعیت ذخیره‌ی آخرین ضبط روی گوشی. */
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  /** نام فایلی که روی گوشی ساخته شد (برای نشان‌دادن به کاربر). */
  savedFileName: string | null;
  /** نتیجه‌ی نمره‌دهی تلفظ برای همین جمله (اگر ضبطی ارزیابی شده باشد). */
  evaluation?: EvaluationResult;
  /** وضعیت درخواست نمره‌دهی. */
  evalState: 'idle' | 'scoring' | 'done' | 'error';
  /** پیام خطای نمره‌دهی، برای وقتی که شبکه یا سرور مشکل داشته. */
  evalError: string | null;
  /** فرستادن ضبط جمله‌ی جاری برای نمره‌دهی (دکمه‌ی مرحله‌ی مقایسه). */
  onScoreCurrentLine: () => void;

  /** اندیس جمله‌هایی که کاربر ضبطشان کرده. */
  recordedLines: number[];
  /** اندیس جمله‌هایی که نمره خوب (۷۰٪+) گرفته‌اند. */
  passedLines?: number[];
  /** آیا جمله‌ی جاری ضبط دارد (برای فعال/غیرفعال کردن دکمه‌های پخش). */
  hasRecordingForCurrentLine: boolean;
  /** پخش ضبط جمله‌ی جاری. */
  onPlayMyRecording: () => void;
  /** پخش ضبط یک جمله‌ی مشخص از لیست. */
  onPlayRecordingOfLine: (lineIndex: number) => void;
  /** پخش صدای مرجع جمله‌ی جاری. */
  onPlayOriginal: () => void;
  /** پخش پشت‌سرهم همه‌ی ضبط‌های صحنه. */
  onPlayAllRecordings: () => void;
  onStopPlayAll: () => void;
  isPlayingAll: boolean;
  /** متن همه‌ی جمله‌های صحنه، برای لیست ضبط‌ها. */
  dialogueLines: string[];
  activeLineIndex: number;
  /** انتخاب یک جمله از لیست (برای ضبط دوباره‌ی همان جمله). */
  onSelectLine: (lineIndex: number) => void;

  /** آیا کاربر متن این جمله را آشکار کرده (در مرحله‌ی ضبط پیش‌فرض مخفی است). */
  textRevealed: boolean;
  onToggleRevealText: () => void;
  /**
   * true یعنی وب‌ویو اصلاً امکان ضبط ندارد (origin ناامن یا نبود
   * MediaRecorder). به‌جای اینکه دکمه بی‌صدا کار نکند، به کاربر گفته می‌شود.
   */
  recordingUnavailable: boolean;
  /** چندمین دورِ پخش دیالوگ‌ها در مرحله‌ی فعلی (۱ تا totalRepeats). */
  repeatCount: number;
  /** دورِ پیشنهادی این مرحله (از تنظیمات کاربر)؛ ۰ یعنی بی‌نهایت. */
  totalRepeats: number;
  /** آیا این مرحله دور خودکار دارد؛ false یعنی با سرعت خود کاربر پیش می‌رود. */
  autoRepeat: boolean;
  /** مرحله‌هایی که تا آخر رفته شده‌اند (فقط برای تیکِ روی تب). */
  completedSteps: number[];
  /** رفتن دستی به مرحله‌ی بعد، بدون منتظرماندن برای دورهای خودکار. */
  onNextStep: () => void;

  /** موقعیتِ زنده‌ی پخشِ صدای مرجع (ثانیه)، برای هایلایتِ کلمه‌به‌کلمه. */
  masterPositionSeconds?: number;
  /** موقعیتِ زنده‌ی پخشِ ضبطِ کاربر (ثانیه)، برای هایلایتِ کلمه‌به‌کلمه در Compare. */
  recordingPositionSeconds?: number;
  /** جمله در حباب بالای شخصیت نشان داده شود یا کارتِ پایین. */
  textDisplayMode: TextDisplayMode;
  onChangeTextDisplayMode: (mode: TextDisplayMode) => void;
  /** حالت تمرین: جریان هوشمند پیوسته یا ۴ مرحله‌ای سنتی. */
  flowMode?: PracticeFlowMode;
  onChangeFlowMode?: (mode: PracticeFlowMode) => void;
  smartPhase?: 'listen' | 'shadow' | 'score';
  shadowPromptState?: 'idle' | 'waiting_ready' | 'mumbling' | 'countdown' | 'recording' | 'feedback';
  countdownNum?: number;
  onConfirmReady?: () => void;
  onStartMumbling?: () => void;
  onStartRecord?: () => void;
  onStopRecord?: () => void;
  onReplayCurrent?: () => void;
  onListenAndRecord?: () => void;
  onNextLine?: () => void;
  hasNextLine?: boolean;
  onOpenGuide?: () => void;
  onOpenSettings?: () => void;
  onSpeakChunk?: (chunk: string) => void;
}

/**
 * پنل تمرینِ ۴مرحله‌ای (Listen / Shadow / Record / Compare).
 *
 * این فایل فقط چیدمان و مسیردهیِ state است؛ هر بخش بصری کامپوننت جدای خودش
 * را در همین پوشه دارد:
 *  - StepTabs             → نوار تب‌های بالا
 *  - RepeatProgressRow     → شمارنده‌ی دور + دکمه‌ی مرحله بعد
 *  - DialogueSentenceBox   → متن جمله (مخفی/هایلایت) + ترجمه + لغت‌ها
 *  - PracticeWaveformCard  → کارت وسط (شامل CompareAudioSection برای مرحله ۴)
 *  - RecordingSaveStatus   → راهنما/هشدار ضبط + وضعیت ذخیره‌ی روی گوشی
 *  - RecordingsList        → لیست جمله‌های صحنه با وضعیت ضبطشان
 *
 * دکمه‌های کنترل (`PlayerControlsBar`) اینجا رندر نمی‌شوند — SceneScreen آن‌ها
 * را به‌همراه جمله‌ی جاری به‌صورت نواری ثابت پایین صفحه نگه می‌دارد تا با
 * اسکرول‌شدنِ این پنل (مثلاً وقتی لیست جمله‌ها در مرحله‌ی ضبط زیاد می‌شود)
 * ناپدید نشوند.
 */
export const ShadowingPracticePanel: React.FC<ShadowingPracticePanelProps> = ({
  language,
  t,
  accentColor,
  accentLightColor,
  activeStepIndex,
  onChangeStep,
  currentDialogue,
  playing,
  actionCommand,
  onOpenLeitner,
  onOpenRecordings: _onOpenRecordings,
  saveState: _saveState,
  savedFileName: _savedFileName,
  evaluation,
  evalState,
  evalError,
  onScoreCurrentLine,
  recordedLines,
  passedLines = [],
  hasRecordingForCurrentLine,
  onPlayMyRecording,
  onPlayRecordingOfLine,
  onPlayOriginal,
  onPlayAllRecordings,
  onStopPlayAll,
  isPlayingAll,
  dialogueLines,
  activeLineIndex,
  onSelectLine,
  textRevealed,
  onToggleRevealText,
  recordingUnavailable: _recordingUnavailable,
  repeatCount: _repeatCount,
  totalRepeats: _totalRepeats,
  autoRepeat: _autoRepeat,
  completedSteps,
  onNextStep,
  masterPositionSeconds,
  recordingPositionSeconds,
  textDisplayMode,
  onChangeTextDisplayMode,
  flowMode,
  onChangeFlowMode,
  smartPhase,
  shadowPromptState,
  countdownNum,
  onConfirmReady,
  onStartMumbling,
  onStartRecord,
  onStopRecord,
  onReplayCurrent,
  onListenAndRecord,
  onNextLine,
  hasNextLine = false,
  onOpenGuide,
  onOpenSettings,
  onSpeakChunk,
}) => {
  const rtl = language === 'fa';
  const [recordingsExpanded, setRecordingsExpanded] = useState(false);

  return (
    <View>
      <StepTabs
        language={language}
        activeStepIndex={activeStepIndex}
        completedSteps={completedSteps}
        onChangeStep={onChangeStep}
        flowMode={flowMode}
        onChangeFlowMode={onChangeFlowMode}
        smartPhase={smartPhase}
        onOpenGuide={onOpenGuide}
        onOpenSettings={onOpenSettings}
        t={t}
      />

      {flowMode === 'classic_steps' &&
        (activeStepIndex === 2 || activeStepIndex === 3) &&
        (dialogueLines.length > 1 || !!onNextStep) && (
          <View style={[panelStyles.lineStripRow, rtl && panelStyles.rowReverse]}>
            <View style={panelStyles.chipsFlex}>
              {dialogueLines.length > 1 && (
                <LineChipsRow
                  lineCount={dialogueLines.length}
                  recordedLines={recordedLines}
                  passedLines={passedLines}
                  activeLineIndex={activeLineIndex}
                  onSelectLine={onSelectLine}
                  sequentialLockEnabled={false}
                  accentColor={accentColor}
                  accentLightColor={accentLightColor}
                  rtl={rtl}
                />
              )}
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              style={
                activeStepIndex === 2
                  ? [panelStyles.nextStagePillBtn, rtl && panelStyles.rowReverse]
                  : panelStyles.finishPillBtn
              }
              onPress={onNextStep}
            >
              <Text
                style={
                  activeStepIndex === 2
                    ? panelStyles.nextStagePillText
                    : panelStyles.finishPillText
                }
              >
                {activeStepIndex === 2
                  ? rtl
                    ? 'مرحله بعد'
                    : 'Next Step'
                  : rtl
                  ? 'پایان تمرین و کارنامه'
                  : 'Finish & Report'}
              </Text>
              {activeStepIndex === 2 &&
                (rtl ? (
                  <ArrowLeft size={13} color="#181615" />
                ) : (
                  <ArrowRight size={13} color="#181615" />
                ))}
            </TouchableOpacity>
          </View>
        )}

      <DialogueSentenceBox
        activeStepIndex={activeStepIndex}
        currentDialogue={currentDialogue}
        textRevealed={textRevealed}
        onToggleRevealText={onToggleRevealText}
        onOpenLeitner={onOpenLeitner}
        masterPositionSeconds={masterPositionSeconds}
        textDisplayMode={textDisplayMode}
        onChangeTextDisplayMode={onChangeTextDisplayMode}
        accentColor={accentColor}
        accentLightColor={accentLightColor}
        evaluation={evaluation}
        recordingPositionSeconds={recordingPositionSeconds}
        onSpeakChunk={onSpeakChunk}
        rtl={rtl}
        t={t}
      />

      {!(flowMode === 'classic_steps' && activeStepIndex === 2) && (
        <PracticeWaveformCard
          activeStepIndex={activeStepIndex}
          accentColor={accentColor}
          playing={playing}
          actionCommand={actionCommand}
          hasRecordingForCurrentLine={hasRecordingForCurrentLine}
          onPlayOriginal={onPlayOriginal}
          onPlayMyRecording={onPlayMyRecording}
          evaluation={evaluation}
          evalState={evalState}
          evalError={evalError}
          onScoreCurrentLine={onScoreCurrentLine}
          recordingPositionSeconds={recordingPositionSeconds}
          isPlayingRecording={actionCommand === 'play_recording'}
          rtl={rtl}
          t={t}
          shadowPromptState={shadowPromptState}
          countdownNum={countdownNum}
          onConfirmReady={onConfirmReady}
          onStartMumbling={onStartMumbling}
          onStartRecord={onStartRecord}
          onStopRecord={onStopRecord}
          onReplayCurrent={onReplayCurrent}
          onListenAndRecord={onListenAndRecord}
          onNextLine={onNextLine}
          hasNextLine={hasNextLine}
          flowMode={flowMode}
        />
      )}

      {activeStepIndex === 2 && dialogueLines.length > 0 && (
        <View style={panelStyles.recordingsToggleWrap}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[panelStyles.recordingsToggleBtn, rtl && panelStyles.rowReverse]}
            onPress={() => setRecordingsExpanded((v) => !v)}
          >
            <Text style={panelStyles.recordingsToggleText}>
              {rtl
                ? `ضبط‌های این صحنه (${recordedLines.length} از ${dialogueLines.length})`
                : `Scene Recordings (${recordedLines.length}/${dialogueLines.length})`}
            </Text>
            {recordingsExpanded ? (
              <ChevronUp size={15} color="#6B6560" />
            ) : (
              <ChevronDown size={15} color="#6B6560" />
            )}
          </TouchableOpacity>
          {recordingsExpanded && (
            <RecordingsList
              lines={dialogueLines}
              recordedLines={recordedLines}
              activeLineIndex={activeLineIndex}
              onPlayLine={onPlayRecordingOfLine}
              onSelectLine={onSelectLine}
              onPlayAll={onPlayAllRecordings}
              onStopPlayAll={onStopPlayAll}
              isPlayingAll={isPlayingAll}
              rtl={rtl}
              t={t}
            />
          )}
        </View>
      )}
    </View>
  );
};

const panelStyles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  lineStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  chipsFlex: {
    flex: 1,
    minWidth: 0,
  },
  finishPillBtn: {
    backgroundColor: '#0E7C5B',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  finishPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  nextStagePillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  nextStagePillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#181615',
  },
  recordingsToggleWrap: {
    marginTop: 8,
  },
  recordingsToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#EFECE6',
    marginBottom: 8,
  },
  recordingsToggleText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#6B6560',
  },
});
