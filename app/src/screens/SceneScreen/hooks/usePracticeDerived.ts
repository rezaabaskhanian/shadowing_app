import { useMemo } from 'react';
import { COLORS } from '../../../theme/colors';
import type { DialogueItem } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import { STEP_ACCENT_COLOR, STEP_ACCENT_LIGHT_COLOR } from '../shadowing/StepTabs';
import { isAutoStep as stepIsAuto, type PlaybackState } from '../playbackReducer';
import type { EvalState, LineRecording } from '../sceneConstants';

/** نام‌گذاریِ خواناترِ فیلدهای ماشین حالت پخش برای بقیه‌ی صفحه. */
export const selectPlayback = (pb: PlaybackState) => ({
  activeIndex: pb.activeIndex,
  activeStepIndex: pb.step,
  isShadowingMode: pb.shadowing,
  playing: pb.playing,
  audioUri: pb.audioUri,
  actionCommand: pb.command,
  audioNonce: pb.nonce,
  bubbleVisible: pb.bubbleVisible,
  sceneFinished: pb.sceneFinished,
  repeatCount: pb.repeatCount,
  playingRecordingUrl: pb.playingRecordingUrl,
  playAllQueue: pb.playAllQueue,
});

interface DerivedInput {
  activeIndex: number;
  activeStepIndex: number;
  actionCommand: PlaybackState['command'];
  dialogueItems: DialogueItem[];
  evaluations: Record<number, EvaluationResult>;
  evalStates: Record<number, EvalState>;
  evalErrors: Record<number, string | null>;
  recordings: Record<number, LineRecording>;
  repeatsPerStep: number;
}

/** مقادیر مشتق‌شده‌ی تمرین که از روی state ساخته می‌شوند. */
export function usePracticeDerived(i: DerivedInput) {
  const { activeIndex, activeStepIndex, actionCommand, dialogueItems, evaluations, evalStates } = i;

  // آیا مرحله‌ی فعلی دور خودکار دارد یا دست خود کاربر است.
  const isAutoStep = stepIsAuto(activeStepIndex);
  // رنگ اختصاصیِ همین مرحله، برای المان‌هایی که فقط نشانگرِ «فعال/انتخاب‌شده»اند.
  const stepAccentColor = STEP_ACCENT_COLOR[activeStepIndex] ?? COLORS.primary;
  const stepAccentLightColor = STEP_ACCENT_LIGHT_COLOR[activeStepIndex] ?? COLORS.primaryLight;
  // تعداد دور پیشنهادی مرحله‌ی فعلی (از تنظیمات کاربر)؛ ۰ یعنی بی‌نهایت.
  const targetRepeats = i.repeatsPerStep;

  const currentDialogue = dialogueItems[activeIndex] || {
    dialogue: 'Great. Can I pay by card?',
    translation: 'عالی. می‌توانم با کارت پرداخت کنم؟',
    speaker: 'CU CUSTOMER',
    audioUrl: '',
  };

  // نتیجه‌ی نمره‌دهی همین جمله (اگر ضبطی ارزیابی شده باشد).
  const currentEvaluation = evaluations[activeIndex];

  // فاز جاری در شادوئینگ هوشمند (شنیدن ➔ صحبت و تکرار ➔ نمره هوش مصنوعی)
  const smartPhase: 'listen' | 'shadow' | 'score' = useMemo(() => {
    if (activeStepIndex === 0) return 'listen';
    if (activeStepIndex === 1 || activeStepIndex === 2) return 'shadow';
    if (activeStepIndex === 3) return 'score';
    if (actionCommand === 'start_record') return 'shadow';
    if (evalStates[activeIndex] === 'scoring' || currentEvaluation) return 'score';
    return 'listen';
  }, [activeStepIndex, actionCommand, evalStates, activeIndex, currentEvaluation]);

  const currentEvalState = evalStates[activeIndex] ?? 'idle';
  const currentEvalError = i.evalErrors[activeIndex] ?? null;

  // اندیس جمله‌هایی که ضبط دارند — برای علامت‌زدن در لیست ضبط‌ها.
  const recordedLineNumbers = useMemo(() => Object.keys(i.recordings).map(Number), [i.recordings]);

  // برچسب هر جمله برای لیست؛ کوتاه‌کردنِ متن‌های بلند در خودِ لیست انجام می‌شود.
  const dialogueLineLabels = useMemo(() => dialogueItems.map((d) => d.dialogue), [dialogueItems]);

  return {
    isAutoStep,
    stepAccentColor,
    stepAccentLightColor,
    targetRepeats,
    currentDialogue,
    currentEvaluation,
    smartPhase,
    currentEvalState,
    currentEvalError,
    recordedLineNumbers,
    dialogueLineLabels,
  };
}

