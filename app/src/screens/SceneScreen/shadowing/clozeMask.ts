export type ClozeRound = 1 | 2;

export interface MaskedToken {
  word: string;
  punct: string;
  cleanLen: number;
  hidden: boolean;
}

/**
 * تولید توکن‌های جای‌خالی به سبک اپ Speak:
 *  - دور ۱ (round 1): تا ۳ کلمه مخفی می‌شود
 *  - دور ۲ (round 2): تا ۵ کلمه مخفی می‌شود (برای جملات ۵ کلمه و کمتر، همه کلمات مخفی می‌شوند)
 */
export function buildMaskedTokens(text: string, round: ClozeRound): MaskedToken[] {
  const rawWords = text.trim().split(/\s+/).filter(Boolean);
  if (rawWords.length === 0) return [];

  const n = rawWords.length;
  const targetHideCount =
    round === 1
      ? n <= 4
        ? Math.max(1, n - 2)
        : 3
      : Math.min(5, n);

  const hiddenSet = new Set<number>();
  if (targetHideCount >= n) {
    rawWords.forEach((_, i) => hiddenSet.add(i));
  } else {
    // ترجیحاً کلمه اول در دور اول به عنوان سرنخ بماند
    const candidates = rawWords.map((_, i) => i).filter((i) => i > 0);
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
  }

  return rawWords.map((raw, i) => {
    const match = raw.match(/^(.+?)([.,!?;:]+)$/);
    const word = match ? match[1] : raw;
    const punct = match ? match[2] : '';
    const cleanLen = Math.max(2, word.replace(/[^A-Za-z0-9']/g, '').length);
    return {
      word,
      punct,
      cleanLen,
      hidden: hiddenSet.has(i),
    };
  });
}
