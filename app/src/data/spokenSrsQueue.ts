import type { SpokenSrsItem } from './spokenSrs';

export const DEFAULT_WARMUP_LIMIT = 3;
export const EXTENDED_REVIEW_LIMIT = 5;
export const BACKLOG_THRESHOLD = 10;

export interface PrioritizedSrsResult {
  dueItems: SpokenSrsItem[];
  dueTotalCount: number;
  weakDueCount: number;
}

export function isWeakSrsItem(item: SpokenSrsItem): boolean {
  return (item.failCount ?? 0) > 0 || (typeof item.lastScore === 'number' && item.lastScore < 75);
}

/**
 * مرتب‌سازی هوشمند صف مرور روز ۱ / ۳ / ۷:
 * اول جمله‌هایی که بیشتر غلط شده‌اند، بعد نمره‌پایین‌ترها، بعد مرحله پایین‌تر،
 * و در نهایت قدیمی‌ترین سررسید. این باعث می‌شود حتی با ۱۰ صحنه در یک روز،
 * جمله‌های سخت پشت جمله‌های آسان گیر نکنند.
 */
export function prioritizeDueItems(
  all: SpokenSrsItem[],
  now: number,
  limit: number
): PrioritizedSrsResult {
  const dueAll = all.filter((it) => it.nextReviewAt <= now);
  const weakDueCount = dueAll.filter(isWeakSrsItem).length;

  const sorted = [...dueAll].sort((a, b) => {
    const failDiff = (b.failCount ?? 0) - (a.failCount ?? 0);
    if (failDiff !== 0) return failDiff;

    const scoreA = typeof a.lastScore === 'number' ? a.lastScore : 70;
    const scoreB = typeof b.lastScore === 'number' ? b.lastScore : 70;
    if (scoreA !== scoreB) return scoreA - scoreB;

    if (a.stage !== b.stage) return a.stage - b.stage;
    return a.nextReviewAt - b.nextReviewAt;
  });

  return {
    dueItems: sorted.slice(0, limit),
    dueTotalCount: dueAll.length,
    weakDueCount,
  };
}

