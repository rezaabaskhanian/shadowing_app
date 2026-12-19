// تصویرهای صحنه landscape هستند؛ تا وقتی ابعاد واقعی تصویر لود نشده از این
// نسبت استفاده می‌شود تا فریم اول هم تقریباً درست باشد و تصویر نپرد.
export const DEFAULT_SCENE_ASPECT = 16 / 9;

// مدت تقریبی یک جمله‌ی دیالوگ به ثانیه. مبنای سنجش روانی گفتار است: اگر کاربر
// خیلی کندتر یا تندتر از این بگوید نمره‌ی روانی پایین می‌آید. مقدار واقعی هر
// جمله در بک‌اند (`wait_duration`) هست و وقتی dialogue_id بفرستیم همان
// استفاده می‌شود؛ این فقط پشتیبان است.
export const DEFAULT_LINE_SECONDS = 3;

/** فاصله‌ی مکث بین پایان یک ضبط و شروع پخش ضبطِ بعدی در «پخش همه». */
export const PLAY_ALL_GAP_MS = 1000;

/** کلید AsyncStorage برای اینکه راهنمای شادویینگ فقط بار اول خودکار باز شود. */
export const GUIDE_SEEN_KEY = 'has_seen_shadowing_guide_v2';

/** کادر عکس صحنه ۶۰ پیکسل بلندتر از اندازه‌ی «فقط‌عرض» عکس است. */
export const HERO_EXTRA_HEIGHT = 60;
/** سقف ارتفاع کادر عکس نسبت به ارتفاع صفحه. */
export const MAX_HERO_RATIO = 0.3;

export const DEFAULT_COVER_URI =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=1000&auto=format&fit=crop';

/** ضبط کاربر برای یک جمله، همان‌طور که در حافظه‌ی این صفحه نگه داشته می‌شود. */
export interface LineRecording {
  /** مسیر فایل روی دیسک (همان چیزی که در «ضبط‌های من» هم ذخیره شده). */
  filePath: string;
  mimeType?: string;
  /** مدت واقعی ضبط به ثانیه؛ ورودی نمره‌دهی روانی است. */
  duration: number;
}

export type EvalState = 'idle' | 'scoring' | 'done' | 'error';
export type SaveState = 'idle' | 'saving' | 'saved' | 'error';
export type ShadowPromptState =
  | 'idle'
  | 'waiting_ready'
  | 'mumbling'
  | 'countdown'
  | 'recording'
  | 'feedback';
export type SpeedMode = 'ladder' | 1.0 | 0.85 | 0.8 | 0.75 | 1.25;
export type SubAudioCmd = 'none' | 'start_record' | 'stop_record' | 'play_original';

