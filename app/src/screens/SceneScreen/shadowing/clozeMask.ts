export type ClozeStage = 0 | 1 | 2;

/**
 * پنهان‌سازی تدریجی کلمات جمله (Cloze / Vanishing Words):
 *  - stage 0: ۳ کلمه از جمله خالی می‌شوند
 *  - stage 1: ۵ کلمه از جمله خالی می‌شوند
 *  - stage 2: کل کلمات جمله خالی می‌شوند تا کاربر کامل از حفظ بگوید
 */
export function maskSentenceWords(text: string, stage: ClozeStage): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  if (stage === 2) {
    return words.map(() => '____').join(' ');
  }

  const targetHideCount =
    stage === 0
      ? Math.min(3, Math.max(1, words.length - 1))
      : Math.min(5, Math.max(2, words.length - 1));

  // انتخاب پراکنده کلمات برای مخفی‌سازی (ترجیحاً غیر از کلمه اول به‌عنوان سرنخ)
  const candidates = words.map((_, i) => i).filter((i) => i > 0);
  const hiddenSet = new Set<number>();

  if (candidates.length <= targetHideCount) {
    candidates.forEach((i) => hiddenSet.add(i));
  } else {
    const step = candidates.length / targetHideCount;
    for (let k = 0; k < targetHideCount; k++) {
      const idx =
        candidates[Math.min(candidates.length - 1, Math.floor(k * step + step / 2))];
      hiddenSet.add(idx);
    }
  }

  return words.map((w, i) => (hiddenSet.has(i) ? '____' : w)).join(' ');
}

/**
 * تعیین پله بعدی حذف کلمه برای یک جمله بر اساس تعداد کلماتش:
 * جملات ۴+ کلمه‌ای هر ۳ پله (۳ خالی ← ۵ خالی ← کامل) را طی می‌کنند؛
 * جملات کوتاه‌تر از ۴ کلمه بعد از پله اول مستقیم به پله کامل می‌روند.
 */
export function getNextClozeStage(
  current: ClozeStage,
  wordCount: number
): ClozeStage | 'done' {
  if (current === 0) {
    if (wordCount <= 1) return 'done';
    return wordCount >= 4 ? 1 : 2;
  }
  if (current === 1) {
    return 2;
  }
  return 'done';
}

export function getClozeStageLabel(stage: ClozeStage, rtl: boolean): string {
  if (stage === 0) return rtl ? '۳ کلمه خالی' : '3 Blanks';
  if (stage === 1) return rtl ? '۵ کلمه خالی' : '5 Blanks';
  return rtl ? 'گفتن کامل' : 'Full Sentence';
}

