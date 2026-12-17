import { useCallback, useRef, useState } from 'react';
import type { EvaluationResult } from '../../../api/shadowing';
import type { EvalState, LineRecording, SaveState } from '../sceneConstants';

/**
 * state خامِ تمرین: ضبط‌ها، نمره‌ها و وضعیت‌های کمکی. همه به «اندیس جمله» در
 * dialogueItems کلید خورده‌اند، تا با جابه‌جا شدن بین جمله‌ها بازخورد جمله‌ی
 * قبلی روی جمله‌ی جدید نماند.
 */
export function usePracticeState() {
  const [showResult, setShowResult] = useState(false);
  // موقعیتِ زنده‌ی پخش (ثانیه)، برای هایلایتِ کلمه‌به‌کلمه‌ی هم‌زمان با صدا؛
  // مرجع و ضبطِ کاربر جدا نگه داشته می‌شوند چون هرکدام جای متفاوتی هایلایت می‌شوند.
  const [masterPositionSeconds, setMasterPositionSeconds] = useState(0);
  const [recordingPositionSeconds, setRecordingPositionSeconds] = useState(0);
  // وضعیت ذخیره‌ی صدای ضبط‌شده روی گوشی + نام فایلی که ساخته شد.
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [savedFileName, setSavedFileName] = useState<string | null>(null);
  const [evaluations, setEvaluations] = useState<Record<number, EvaluationResult>>({});
  // وضعیت/خطای نمره‌دهی به‌ازای هر جمله جداست چون همه‌ی جمله‌های ضبط‌شده
  // هم‌زمان و موازی نمره‌دهی می‌شوند (ورود به Compare).
  const [evalStates, setEvalStates] = useState<Record<number, EvalState>>({});
  const [evalErrors, setEvalErrors] = useState<Record<number, string | null>>({});
  // زمان شروع ضبط، برای اینکه مدت واقعی ضبط را به سرور بدهیم (نمره‌ی روانی).
  const recordStartedAtRef = useRef<number>(0);
  const [recordings, setRecordings] = useState<Record<number, LineRecording>>({});
  // false فقط بعد از یک شکست واقعی در native module (مثلاً مجوز میکروفن رد شده).
  const [canRecord, setCanRecord] = useState(true);
  // مرحله‌هایی که کاربر تا آخر رفته؛ فقط برای تیک روی تب است، نه قفل‌کردن مسیر.
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [hotspotSelfCheckOpen, setHotspotSelfCheckOpen] = useState(false);

  /** پاک کردن نتیجه‌های پارت فعلی (برای رفتن به پارت دیگر). */
  const clearPartResults = useCallback(() => {
    setRecordings({});
    setEvaluations({});
    setEvalStates({});
    setEvalErrors({});
    setCompletedSteps([]);
  }, []);

  return {
    showResult,
    setShowResult,
    masterPositionSeconds,
    setMasterPositionSeconds,
    recordingPositionSeconds,
    setRecordingPositionSeconds,
    saveState,
    setSaveState,
    savedFileName,
    setSavedFileName,
    evaluations,
    setEvaluations,
    evalStates,
    setEvalStates,
    evalErrors,
    setEvalErrors,
    recordStartedAtRef,
    recordings,
    setRecordings,
    canRecord,
    setCanRecord,
    completedSteps,
    setCompletedSteps,
    hotspotSelfCheckOpen,
    setHotspotSelfCheckOpen,
    clearPartResults,
  };
}

