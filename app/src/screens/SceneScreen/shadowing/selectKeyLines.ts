import type { DialogueItem } from '../../../data/scenarios';
import { matchPhrasalVerbs } from '../../../data/phrasalVerbs';

/**
 * انتخاب هوشمند ۳ جمله‌ی کلیدی و کاربردی از هر هات‌اسپات (مثلاً از ۶ جمله)
 * تا تمرین شادویینگ کوتاه، متمرکز و بدون خستگی باشد.
 */
export function selectKeyShadowingLines(items: DialogueItem[], maxLines = 3): DialogueItem[] {
  if (items.length <= maxLines) return items;

  const scored = items.map((item, index) => {
    const words = (item.dialogue || '').trim().split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    let score = 0;

    // جملات خیلی کوتاه (۱–۲ کلمه مثل Hi یا Okay) امتیاز منفی می‌گیرند
    if (wordCount <= 2) score -= 10;
    else if (wordCount >= 4 && wordCount <= 10) score += 6;
    else if (wordCount >= 3) score += 3;

    if (item.phrases && item.phrases.length > 0) score += 4;
    if (item.words && item.words.length > 0) score += 2;
    if (matchPhrasalVerbs(item.dialogue || '').length > 0) score += 4;
    if ((item.dialogue || '').includes('?')) score += 2;

    return { item, index, score };
  });

  const topIndices = new Set(
    [...scored]
      .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.index - b.index))
      .slice(0, maxLines)
      .map((s) => s.index)
  );

  return items.filter((_, idx) => topIndices.has(idx));
}

