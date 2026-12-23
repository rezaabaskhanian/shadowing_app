import { MapPin } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import type { Dialogue, Hotspot, Scenario } from '../data/scenarios';
import { absUrl } from './config';
import { authFetch, AuthExpiredError } from './client';

// وقتی GetScene برای صحنه‌ی قفل‌شده ۴۰۳ برمی‌گردونه، به‌جای پرت‌کردن یه خطای
// عمومی، این کلاس رو throw می‌کنیم تا صفحه بتونه به‌جای toast خطا، مستقیم
// پی‌وال (Paywall) رو باز کنه یا وضعیت قفل نشون بده.
export class SceneLockedError extends Error {
  readonly isLocked = true;
  constructor(message = 'این صحنه قفل است؛ برای دسترسی باید اشتراک فعال داشته باشید') {
    super(message);
    this.name = 'SceneLockedError';
    Object.setPrototypeOf(this, SceneLockedError.prototype);
  }
}

export function isSceneLockedError(e: any): boolean {
  if (!e) return false;
  return (
    e instanceof SceneLockedError ||
    e?.name === 'SceneLockedError' ||
    e?.isLocked === true ||
    (typeof e?.message === 'string' &&
      (e.message.includes('این صحنه قفل است') ||
        e.message.includes('اشتراک فعال') ||
        e.message.includes('سطح تو هنوز باز نیست') ||
        e.message.includes('قفل')))
  );
}

// ---- شکل پاسخ بک‌اند ----
interface BackendWord {
  word: string;
  meaning: string;
}
interface BackendPhrase {
  phrase: string;
  meaning: string;
}
interface BackendWordTiming {
  word: string;
  start: number;
  end: number;
}
interface BackendDialogue {
  id: string;
  order: number;
  speaker: string;
  original_text: string;
  translation: string;
  audio_url: string;
  display_type: string;
  partial_hint: string;
  wait_duration: number;
  words: BackendWord[] | null;
  phrases?: BackendPhrase[] | null;
  word_timings?: BackendWordTiming[] | null;
  // آیا کاربر همین دیالوگ را قبلاً (در بازدید قبلی از صحنه) ضبط/نمره‌دهی
  // کرده — از scene_dialogue_progress سمت بک‌اند.
  is_completed?: boolean;
  score?: number;
}
interface BackendHotspot {
  id: string;
  name: string;
  x_position: number;
  y_position: number;
  order: number;
  dialogues: BackendDialogue[] | null;
}
interface BackendScene {
  id: string;
  title: string;
  description: string;
  backgroundImageURL: string;
  status: string;
  order: number;
  hotspots: BackendHotspot[] | null;
  difficulty?: string;
  category?: string;
  is_locked?: boolean;
  progress?: number;
  is_completed?: boolean;
  // نکته‌ی گرامریِ اختیاری (فقط در پاسخ تک‌صحنه، نه در لیست)
  grammar_topic?: string;
  grammar_explanation?: string;
  grammar_examples?: { text: string; translation: string }[] | null;
  grammar_audio_url?: string;
}

export function difficultyToLevel(d?: string): string {
  switch ((d || '').trim()) {
    case 'starter':
      return 'Starter';
    case 'beginner':
      return 'Beginner';
    case 'intermediate':
      return 'Intermediate';
    case 'advanced':
      return 'Advanced';
    case 'proficient':
      return 'Proficient';
    default:
      return 'Beginner';
  }
}

const LOCAL_SCENE_IMAGES: Record<string, any> = {
  '770e8400-e29b-41d4-a716-446655440000': require('../assets/scenes/clothes_shopping.png'),
  '880e8400-e29b-41d4-a716-446655440000': require('../assets/scenes/hotel_reception.png'),
  '990e8400-e29b-41d4-a716-446655440000': require('../assets/scenes/driving_lesson.png'),
  'aa0e8400-e29b-41d4-a716-446655440000': require('../assets/scenes/weight_loss.png'),
};

// تبدیل صحنه‌ی بک‌اند به مدل Scenario اپ
function mapScene(s: BackendScene): Scenario {
  const hotspots: Hotspot[] = (s.hotspots || []).map((h) => {
    const dialogues: Dialogue[] = (h.dialogues || []).map((d) => ({
      id: d.id,
      sequence: d.order,
      speaker: d.speaker,
      english_text: d.original_text,
      persian_text: d.translation,
      audio_url: absUrl(d.audio_url),
      duration: d.wait_duration || 3,
      words: (d.words || []).map((w) => ({ word: w.word, meaning: w.meaning })),
      // اصطلاح/عبارت اختیاری است؛ ردیف بدون متن حذف می‌شود تا کارت خالی نشان داده نشود.
      phrases: (d.phrases || [])
        .filter((p) => (p.phrase || '').trim())
        .map((p) => ({ phrase: p.phrase.trim(), meaning: (p.meaning || '').trim() })),
      wordTimings: (d.word_timings || []).map((w) => ({ word: w.word, start: w.start, end: w.end })),
      is_completed: d.is_completed,
      score: d.score,
    }));
    const first = dialogues[0];
    return {
      id: h.id,
      // بک‌اند مختصات را ۰..۱۰۰ (درصد) ذخیره می‌کند، اپ ۰..۱ می‌خواهد
      x: (h.x_position || 0) / 100,
      y: (h.y_position || 0) / 100,
      speaker: first?.speaker || h.name,
      dialogue: first?.english_text || h.name,
      translation: first?.persian_text || '',
      audioUrl: first?.audio_url || '',
      conversation:
        dialogues.length > 0
          ? { id: h.id, title: h.name, dialogues }
          : undefined,
    };
  });

  const localImg = LOCAL_SCENE_IMAGES[s.id];

  return {
    id: s.id,
    title: s.title,
    lesson: s.description || '',
    level: difficultyToLevel(s.difficulty),
    progress: s.progress ?? 0,
    time: '12 min',
    icon: MapPin,
    color: COLORS.primary,
    imageUri: localImg || (s.backgroundImageURL ? { uri: absUrl(s.backgroundImageURL) } : require('../assets/scenes/clothes_shopping.png')),
    hotspots,
    category: s.category || undefined,
    isLocked: !!s.is_locked,
    isCompleted: !!s.is_completed,
    order: s.order,
    grammarNote: mapGrammarNote(s),
  };
}

// نکته‌ی گرامری فقط وقتی ساخته می‌شود که ادمین چیزی (توضیح یا مثال) پر کرده باشد.
function mapGrammarNote(s: BackendScene): Scenario['grammarNote'] {
  const explanation = (s.grammar_explanation || '').trim();
  const examples = (s.grammar_examples || [])
    .filter((e) => (e.text || '').trim())
    .map((e) => ({ text: e.text.trim(), translation: (e.translation || '').trim() }));
  if (!explanation && examples.length === 0) return undefined;
  return {
    topic: (s.grammar_topic || '').trim(),
    explanation,
    examples,
    audioUrl: s.grammar_audio_url ? absUrl(s.grammar_audio_url) : undefined,
  };
}

// لیست صحنه‌ها (بدون هات‌اسپات - سبک)
export async function fetchScenes(): Promise<Scenario[]> {
  const res = await authFetch('/v1/scenes', { method: 'GET' });
  if (res.status === 401) throw new AuthExpiredError('unauthorized');
  if (!res.ok) throw new Error('failed to fetch scenes');
  const data = (await res.json()) as BackendScene[] | null;
  return (data || []).map(mapScene);
}

// یک صحنه با هات‌اسپات‌ها و دیالوگ‌هایش
export async function fetchScene(id: string): Promise<Scenario> {
  const res = await authFetch(`/v1/scenes/${id}`, { method: 'GET' });
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    const msg = body?.message || 'این صحنه قفل است؛ برای دسترسی باید اشتراک فعال داشته باشید';
    throw new SceneLockedError(msg);
  }
  if (!res.ok) throw new Error('failed to fetch scene');
  const data = (await res.json()) as BackendScene;
  return mapScene(data);
}

/** تشخیص می‌دهد آیا این آیتم (صحنه، پادکست، یا مجموعه) متعلق به دوره اختصاصی ۴۰۰۰ کلمه ضروری است یا خیر */
export function is4000WordsItem(item?: {
  id?: string;
  series_id?: string | null;
  category?: string | null;
  title?: string;
} | null): boolean {
  if (!item) return false;
  if (item.id && item.id.startsWith('4000')) return true;
  if (item.series_id && item.series_id.startsWith('4000')) return true;
  if (item.category === 'essential_words') return true;
  if (
    item.title &&
    (item.title.includes('4000 Essential') ||
      item.title.includes('۴۰۰۰ واژه') ||
      item.title.includes('۴۰۰۰ کلمه') ||
      /\(Book \d+ - Unit \d+\)/i.test(item.title))
  ) {
    return true;
  }
  return false;
}
