import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@lingoflow_weak_sentences_v1';
const MAX_ITEMS = 40;

export interface WeakSentenceItem {
  dialogue: string;
  translation: string;
  score: number;
  savedAt: number;
}

export async function getWeakSentences(): Promise<WeakSentenceItem[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * جملاتی که در سایه‌گویی نمره‌ی کمتر از ۶۵ گرفته‌اند را خودکار برای مرور بعدی ذخیره می‌کند.
 */
export async function recordWeakSentences(
  items: Array<{ dialogue: string; translation: string; score: number }>
): Promise<number> {
  const weakOnes = items.filter((it) => it.dialogue && it.score < 65);
  if (weakOnes.length === 0) return 0;

  try {
    const existing = await getWeakSentences();
    const map = new Map<string, WeakSentenceItem>();
    for (const item of existing) {
      map.set(item.dialogue.trim().toLowerCase(), item);
    }
    const now = Date.now();
    for (const item of weakOnes) {
      map.set(item.dialogue.trim().toLowerCase(), {
        dialogue: item.dialogue,
        translation: item.translation,
        score: item.score,
        savedAt: now,
      });
    }
    // اگر جمله‌ای در همین جلسه نمره‌ی بالا (>= 80) گرفت، از صف ضعف‌ها پاک می‌شود
    for (const item of items) {
      if (item.score >= 80) {
        map.delete(item.dialogue.trim().toLowerCase());
      }
    }
    const next = Array.from(map.values())
      .sort((a, b) => a.score - b.score)
      .slice(0, MAX_ITEMS);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return weakOnes.length;
  } catch {
    return 0;
  }
}

