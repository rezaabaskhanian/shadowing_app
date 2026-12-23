export type Speaker = string;
export type DisplayType = "full" | "partial" | "none";
// starter = «قدم اول» (پایه‌تر از مبتدی) — فقط برای صحنه‌ها.
export type Difficulty = "starter" | "beginner" | "intermediate" | "advanced" | "proficient";

// یک واژه‌ی دیالوگ همراه با معنی
export interface WordInput {
  word: string;
  meaning: string;
}

// یک اصطلاح یا عبارت (idiom / phrase) دیالوگ همراه با معنی
export interface PhraseInput {
  phrase: string;
  meaning: string;
}

// ورودی‌ها (برای ساخت صحنه)
export interface DialogueInput {
  order: number;
  speaker: Speaker;
  original_text: string;
  translation: string;
  audio_url: string;
  display_type: DisplayType;
  partial_hint: string;
  wait_duration: number;
  words: WordInput[];
  phrases: PhraseInput[];
}

export interface HotspotInput {
  name: string;
  x_position: number;
  y_position: number;
  order: number;
  dialogues: DialogueInput[];
}

// یک جمله‌ی مثالِ نکته‌ی گرامری (انگلیسی + ترجمه‌ی فارسی)
export interface GrammarExampleInput {
  text: string;
  translation: string;
}

export interface CreateScenePayload {
  title: string;
  description: string;
  background_image_url: string;
  difficulty: Difficulty;
  hotspots: HotspotInput[];
  is_locked: boolean;
  is_published: boolean;
  // جایگاه در مسیرِ سطح خودش (۰ = ساخت: آخر مسیر، ویرایش: بدون تغییر)
  level_position?: number;
  category: string;
  // نکته‌ی گرامریِ اختیاری: موضوع، توضیح فارسی و ۲ تا ۴ مثال
  grammar_topic?: string;
  grammar_explanation?: string;
  grammar_examples?: GrammarExampleInput[];
  grammar_audio_url?: string;
}

// خروجی تولید صحنه با هوش مصنوعی (بدون تصویر/صدا)
export interface GeneratedDialogue {
  order: number;
  speaker: Speaker;
  original_text: string;
  translation: string;
  display_type: DisplayType;
  wait_duration: number;
  words: WordInput[];
}
export interface GeneratedHotspot {
  name: string;
  x_position: number;
  y_position: number;
  order: number;
  dialogues: GeneratedDialogue[];
}
export interface GeneratedScene {
  title: string;
  description: string;
  difficulty: Difficulty;
  image_prompt: string;
  hotspots: GeneratedHotspot[];
  // فقط وقتی موضوع گرامری داده شده باشد؛ مثال‌ها جمله‌های واقعیِ همین دیالوگ‌ها هستند.
  grammar_note?: {
    explanation_fa: string;
    examples: { hotspot_order: number; dialogue_order: number; text?: string; translation?: string }[];
  };
}

// پاسخ‌ها (از بک‌اند)
export interface DialogueResp {
  id: string;
  order: number;
  speaker: string;
  original_text: string;
  translation: string;
  audio_url: string;
  display_type: string;
  partial_hint: string;
  wait_duration: number;
  words?: WordInput[];
  phrases?: PhraseInput[];
}

export interface HotspotResp {
  id: string;
  name: string;
  x_position: number;
  y_position: number;
  order: number;
  dialogues: DialogueResp[];
}

export interface SceneResp {
  id: string;
  title: string;
  description: string;
  backgroundImageURL: string;
  difficulty: string;
  status: string;
  order: number;
  // فقط سمت پنل: جایگاه صحنه در مسیرِ سطح خودش (برای پیش‌پر کردن فرم ویرایش)
  level_position?: number;
  is_locked: boolean;
  category: string;
  grammar_topic?: string;
  grammar_explanation?: string;
  grammar_examples?: GrammarExampleInput[];
  grammar_audio_url?: string;
  hotspots: HotspotResp[] | null;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  user: { id: string; nickname: string; phone: string; role: string };
  tokens: { access_token: string; refresh_token: string };
}

// ---------- تنظیمات (کلیدهای API) ----------
export interface SettingItem {
  set: boolean;
  masked: string;
}

export interface SettingsResp {
  ai_provider: string;
  anthropic_api_key: SettingItem;
  claude_model: string;
  gemini_api_key: SettingItem;
  gemini_model: string;
  deepseek_api_key: SettingItem;
  deepseek_model: string;
  openrouter_api_key: SettingItem;
  openrouter_model: string;
  ai_daily_token_limit: string;
  elevenlabs_api_key: SettingItem;
  elevenlabs_voice_id: SettingItem;
  elevenlabs_model_id: string;
  tts_provider: string;
  gemini_tts_model: string;
  gemini_tts_voice: string;
  openrouter_tts_model: string;
  groq_api_key: SettingItem;
  groq_stt_model: string;
  fcm_service_account_json: SettingItem;
  telegram_bot_token: SettingItem;
  telegram_chat_id: string;
  bale_bot_token: SettingItem;
  bale_chat_id: string;
  feature_interview_enabled?: string;
  feature_esp_enabled?: string;
}

// ---------- کانال تلگرام (ارسال خودکار صبحگاهی) ----------
export interface TelegramChannelConfig {
  bot_token: SettingItem;
  channel_id: string;
  enabled: boolean;
  post_time: string;
  post_mode: "auto_daily" | "custom";
  custom_text: string;
  last_date: string;
  last_status: string;
  preview: string;
}

// ---------- پست‌های اینستاگرام ----------
export interface InstagramLesson {
  id: number;
  theme: string;
  hook_title: string;
  subtitle: string;
  key_phrase: string;
  phonetic: string;
  persian_mean: string;
  dialogue_a: string;
  dialogue_a_fa: string;
  dialogue_b: string;
  dialogue_b_fa: string;
  tip: string;
  app_practice?: string;
  app_cta?: string;
  caption: string;
  reel_caption?: string;
  hashtags: string;
}

export interface CinematicPocStatus {
  id?: string;
  status: "idle" | "generating_image" | "generating_video" | "completed" | "failed";
  progress: number;
  message: string;
  reference_image_url?: string;
  video_url?: string;
  model_used?: string;
  real_cost_usd?: number;
  duration_sec?: number;
  elapsed_sec?: number;
  error?: string;
  created_at?: string;
}

// ---------- نوتیفیکیشن‌ها ----------
export interface NotificationStatsResp {
  total_users: number;
  daily_reminder_opt_in: number;
  content_notif_opt_in: number;
  fcm_configured: boolean;
}

export type BroadcastTarget = "opted_in" | "all" | "phone";

export interface BroadcastItem {
  id: string;
  title: string;
  body: string;
  sent_count: number;
  target?: BroadcastTarget;
  target_phone?: string;
  created_at: string;
}

// ---------- پیشنهاد صحنه توسط کاربر ----------
export interface SubmissionDialogueLine {
  speaker: string;
  text: string;
}

export interface SceneSubmission {
  id: string;
  user_id: string;
  image_url: string;
  situation_text: string;
  dialogues: SubmissionDialogueLine[] | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string;
  points_awarded: number | null;
  scene_id: string;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
}

// ---------- پیشنهاد موضوع توسط کاربر ----------
export interface TopicSuggestion {
  id: string;
  user_id: string;
  topic_text: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string;
  points_awarded: number | null;
  scene_id: string;
  reviewed_by: string;
  reviewed_at: string;
  created_at: string;
}

// ---------- طرح‌های اشتراک ----------
export interface SubscriptionPlan {
  id: string;
  name: string;
  duration_days: number;
  price_toman: number;
  product_id: string;
  created_at: string;
}

// ---------- طرح‌های تاپ‌آپ توکن (خرید مصرفی) ----------
export interface TokenTopupPlan {
  id: string;
  name: string;
  tokens: number;
  price_toman: number;
  product_id: string;
  created_at: string;
}

export interface DailyRevenue {
  date: string;
  revenue_toman: number;
  purchase_count: number;
}

export interface RevenueStats {
  total_revenue_toman: number;
  total_purchase_count: number;
  period_revenue_toman: number;
  period_purchase_count: number;
  daily: DailyRevenue[];
}

// ---------- هزینه‌ی واقعیِ مصرف AI ----------
export interface DailyAIUsage {
  date: string;
  input_tokens: number;
  output_tokens: number;
}

export interface AIUsageReport {
  total_cost_usd: number;
  period_cost_usd: number;
  period_days: number;
  daily: DailyAIUsage[];
  daily_cost_usd: number[];
}

export interface AIUsageStatus {
  has_active_subscription: boolean;
  used_tokens: number;
  daily_limit: number;
  remaining_tokens: number;
  estimated_cost_usd: number;
}

// ---------- بخش‌های صفحه‌ی معرفی (landing, www.lingoflow.ir) ----------
export interface LandingImage {
  id: string;
  url: string;
}

export interface LandingSection {
  id: string;
  tab_label: string;
  title: string;
  description: string;
  position: number;
  images: LandingImage[];
}

export interface LandingSettings {
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string;
  google_play_url: string;
  bazaar_url: string;
  cta_title: string;
  cta_subtitle: string;
}

export type LandingHighlightKind = "feature" | "step";

export interface LandingHighlight {
  id: string;
  kind: LandingHighlightKind;
  icon: string;
  title: string;
  description: string;
  position: number;
}

export interface LandingFAQ {
  id: string;
  question: string;
  answer: string;
  position: number;
}

// ---------- کاربران و فعالیتشون (صفحه‌ی کاربران ادمین) ----------
export interface AdminUserRow {
  id: string;
  nickname: string;
  phone: string;
  role: string;
  points: number;
  created_at: string;
  current_streak: number;
  completed_scenes: number;
  last_activity_at: string | null;
  has_active_subscription: boolean;
  has_tested: boolean;
  placement_level: string;
  manual_level: string;
  test_score: number | null;
  vocab_size: number;
  listening_level: string;
  speaking_level: string;
  assessed_at: string | null;
}

export interface AdminUsersResp {
  users: AdminUserRow[];
  total: number;
  limit: number;
  offset: number;
}

// ---------- پیشنهادات و انتقادات کاربران (درج اپ موبایل) ----------
export interface Feedback {
  id: string;
  user_id: string;
  message: string;
  created_at: string;
  user_nickname: string;
  user_phone: string;
  /** آخرین جواب ادمین (از ربات یا پنل). */
  last_reply?: string;
}

// ---------- آیتم‌های تست تعیین سطح (intro/situational/shadow) ----------
export type AssessmentItemKind = "shadow" | "free_speech" | "vocab_yesno" | "listen_choice" | "imitation";
export type AssessmentItemCategory = "intro" | "situational";

export interface AssessmentItem {
  id: string;
  kind: AssessmentItemKind;
  category: AssessmentItemCategory;
  prompt_text: string;
  target_text?: string; // فقط برای kind=shadow
  audio_url?: string; // فقط برای kind=shadow
  difficulty?: Difficulty;
  // تست نسخه‌ی ۲
  cefr?: string;
  band?: number;
  is_pseudo?: boolean;
  options?: string[];
  correct_index?: number;
  is_active: boolean;
  created_at: string;
}

export interface AssessmentItemPayload {
  kind: AssessmentItemKind;
  category: AssessmentItemCategory;
  prompt_text: string;
  target_text: string;
  audio_url: string;
  difficulty: Difficulty | "";
  cefr: string;
  band: number;
  is_pseudo: boolean;
  options: string[];
  correct_index: number;
  is_active: boolean;
}

// دسته‌بندی‌های ثابت صحنه — باید با scene.Category در بک‌اند
// (internal/domain/learning/scene/category.go) یکی باشند؛ بک‌اند مقدار دیگری نمی‌پذیرد.
export const SCENE_CATEGORIES: { value: string; label: string }[] = [
  { value: "migration", label: "✈️ مهاجرت" },
  { value: "career", label: "💼 کار و شغل" },
  { value: "education", label: "🎓 تحصیل" },
  { value: "daily", label: "🗣️ مکالمه‌ی روزمره" },
  { value: "travel", label: "🌍 سفر" },
  { value: "social", label: "🎬 سرگرمی و اجتماعی" },
];

export function sceneCategoryLabel(value: string): string {
  return SCENE_CATEGORIES.find((c) => c.value === value)?.label || value;
}

// ---------- افعال چندمعنایی ----------
export interface Verb {
  id: string;
  lemma: string;
  forms: string[];
  sort_order: number;
  is_published: boolean;
}

export interface VerbSummary extends Verb {
  meaning_count: number;
  approved_count: number;
  suggested_count: number;
}

export interface VerbMeaning {
  id: string;
  verb_id: string;
  meaning_fa: string;
  explanation_fa: string;
  fallback_example: string;
  practice_prompt_fa: string;
  /** سطح CEFR معنا (A1…C1)؛ خالی = تعیین نشده */
  level: string;
  sort_order: number;
}

export interface VerbOccurrence {
  id: string;
  verb_id: string;
  meaning_id: string | null;
  scene_id: string;
  scene_title: string;
  sentence: string;
  matched_form: string;
  status: "suggested" | "approved" | "rejected";
  dialogue_id: string;
}

export interface VerbDetail {
  verb: Verb;
  meanings: VerbMeaning[];
  occurrences: VerbOccurrence[];
}

export interface VerbMeaningSuggestion {
  meaning_fa: string;
  explanation_fa: string;
  example: string;
  practice_prompt_fa: string;
  level?: string;
}

// ---------- آمار اپ (آنالیتیکس) ----------
export interface AnalyticsDaily {
  date: string;
  opens: number;
  active_devices: number;
  new_devices: number;
  active_users: number;
  shadows: number;
  shadowers: number;
}

export interface AnalyticsCohort {
  app_version: string;
  new_devices: number;
  shadow_day0: number;
  d1_eligible: number;
  d1_retained: number;
  d7_eligible: number;
  d7_retained: number;
}

export interface AnalyticsSummary {
  days: number;
  daily: AnalyticsDaily[];
  versions: AnalyticsCohort[];
  screens: { screen: string; views: number; devices: number }[];
  events: { event: string; count: number; devices: number }[];
  funnel: AnalyticsFunnelStep[];
  shadowers: AnalyticsCohort;
  non_shadowers: AnalyticsCohort;
  purchase: AnalyticsFunnelStep[];
  video_clip: AnalyticsFunnelStep[];
  podcast: AnalyticsFunnelStep[];
}

export interface AnalyticsFunnelStep {
  event: string;
  devices: number;
}

// ---------- صحبت درباره‌ی یک موضوع ----------
export type SpeakingTopicLevel = "starter" | "beginner" | "intermediate" | "advanced" | "proficient";

export interface SpeakingTopic {
  id: string;
  title: string;
  prompt_fa: string;
  guide_questions: string[];
  useful_phrases: string[];
  level: SpeakingTopicLevel;
  duration_seconds: number;
  image_url: string;
  position: number;
  is_active: boolean;
  created_at?: string;
  /** عکس‌های «داستان تصویری» به ترتیب؛ خالی = موضوع عادی. */
  images?: { url: string; caption: string }[];
}

export interface SpeakingTopicSuggestion {
  title: string;
  prompt_fa: string;
  guide_questions: string[];
  useful_phrases: string[];
}

// ---------- تمرین با ویدیو ----------
export type VideoClipLevel = "beginner" | "intermediate" | "advanced" | "proficient";

export interface CheckpointExercise {
  level: number;
  type: "meaning_choice" | "fill_blank" | "voice_response";
  prompt_fa: string;
  prompt_en?: string;
  options?: string[];
  answer_index?: number;
  blank_sentence?: string;
  expected_answer?: string;
  acceptable_variations?: string[];
}

export interface VideoClipLine {
  id?: string;
  position: number;
  speaker: string;
  text: string;
  translation_fa: string;
  start_ms: number;
  end_ms: number;
  is_checkpoint?: boolean;
  target_phrase?: string;
  target_pattern?: string;
  phrase_meaning_fa?: string;
  confidence?: number;
  exercises?: CheckpointExercise[];
}

export interface VideoAnalysisJob {
  id: string;
  clip_id?: string;
  video_url: string;
  status: "pending" | "processing" | "done" | "failed";
  progress_pct: number;
  stage: string;
  ai_suggestions?: {
    lines: VideoClipLine[];
    questions: VideoClipQuestion[];
  };
  error_message?: string;
}

export interface VideoClipQuestion {
  question_fa: string;
  options: string[];
  answer_index: number;
}

export interface VideoClip {
  id: string;
  title: string;
  description_fa: string;
  source: "flow" | "movie";
  /** همان دسته‌های صحنه (SCENE_CATEGORIES)؛ خالی = بدون دسته. */
  category: string;
  /** نام فیلمِ منبع (فقط برای source=movie). */
  movie_title: string;
  /** اطلاعات داخلی منبع (فقط پنل؛ اپ نمی‌بیند). ۰ = ثبت‌نشده. */
  movie_year?: number;
  movie_start_ms?: number;
  movie_end_ms?: number;
  /** سریال: شماره‌ی فصل و قسمت (۰ = فیلم). */
  season?: number;
  episode?: number;
  /** حاشیه‌ی قطع صدای ویدیو قبل و بعد از جمله‌ی کاربر در اپ (ms). */
  mute_padding_ms: number;
  video_url: string;
  poster_url: string;
  level: VideoClipLevel;
  duration_seconds: number;
  questions: VideoClipQuestion[];
  position: number;
  is_active: boolean;
  created_at?: string;
  lines: VideoClipLine[];
  speaker_count?: number;
}

export interface VideoClipCompletion {
  lines: { index: number; speaker: string; translation_fa: string }[];
  questions: VideoClipQuestion[];
}

// ---------- تمرین نوشتن ----------
export interface WritingPrompt {
  id: string;
  title: string;
  prompt_fa: string;
  guide_questions: string[];
  useful_phrases: string[];
  level: SpeakingTopicLevel;
  min_words: number;
  max_words: number;
  image_url: string;
  position: number;
  is_active: boolean;
  created_at?: string;
}

// ---------- دوره‌ی شروع (مبتدی‌مبتدی) ----------
export interface CourseItem {
  id?: string;
  position: number;
  text_en: string;
  meaning_fa: string;
  emoji: string;
  image_url: string;
  audio_url: string;
  tip_fa: string;
}

export interface CourseLesson {
  id: string;
  unit_id: string;
  title_fa: string;
  title_en: string;
  emoji: string;
  goal_fa: string;
  position: number;
  is_active: boolean;
  item_count?: number;
  items?: CourseItem[];
}

export interface CourseUnit {
  id: string;
  title_fa: string;
  title_en: string;
  emoji: string;
  description_fa: string;
  position: number;
  is_active: boolean;
  lessons: CourseLesson[];
}

export interface CourseLessonSuggestion {
  title_en: string;
  goal_fa: string;
  emoji: string;
  items: { text_en: string; meaning_fa: string; emoji: string; tip_fa: string }[];
}

// ---------- پادکست ----------
export interface PodcastLine {
  id?: string;
  position: number;
  speaker: string;
  text: string;
  translation_fa: string;
  start_ms: number;
  end_ms: number;
}

export interface Podcast {
  id: string;
  title: string;
  description_fa: string;
  level: "starter" | "beginner" | "intermediate" | "advanced" | "proficient";
  /** lesson = درسی (صحنه/موضوع درس‌ها)، featured = منتخب (موضوع آزاد و جذاب)، story = فصلی از داستانِ بخش خواندن. */
  kind: "lesson" | "featured" | "story";
  /** فقط story: عنوان داستان، شماره‌ی فصل و سؤال‌های فهم آخر فصل. */
  series_title?: string;
  chapter_no?: number;
  series_id?: string;
  episode_no?: number;
  questions?: { q: string; q_fa: string; options: string[]; answer: number }[];
  scene_id: string;
  vocabulary: { word: string; meaning_fa: string }[];
  voices: Record<string, string>;
  /** سرعت گفتار TTS (۰٫۷ تا ۱٫۲) و مکث بین جمله‌ها؛ ۰ = پیش‌فرض سطح. */
  speech_speed: number;
  line_gap_ms: number;
  /** عکس‌های اسلایدشوی هنگام پخش؛ from_line = شماره‌ی جمله (از ۱)، ۰ = خودکار. */
  images: { url: string; from_line: number }[];
  audio_url: string;
  audio_status: "none" | "generating" | "ready" | "failed";
  audio_error: string;
  duration_seconds: number;
  image_url: string;
  position: number;
  is_active: boolean;
  line_count?: number;
  lines: PodcastLine[];
}

export interface PodcastScript {
  title: string;
  description_fa: string;
  lines: { speaker: string; text: string; translation_fa: string }[];
  vocabulary: { word: string; meaning_fa: string }[];
}

export interface PodcastSeries {
  id: string;
  title: string;
  description_fa: string;
  level: "starter" | "beginner" | "intermediate" | "advanced" | "proficient";
  cover_url: string;
  category: string;
  position: number;
  is_active: boolean;
  created_at: string;
  episodes_count?: number;
  total_duration?: number;
  episodes?: Podcast[];
}

// ---------- کتابخانه‌ی محتوا (فایل‌های JSON مرجع) ----------
export type ResourceKind = "lesson" | "scene" | "podcast" | "vocabulary" | "other";

export interface ContentResource {
  id: string;
  title: string;
  kind: ResourceKind;
  notes: string;
  file_name: string;
  size_bytes: number;
  /** فقط در دریافت تکی (getResource) پر است. */
  content?: unknown;
  created_at: string;
  updated_at: string;
}

// ---------- اصطلاحات ----------
export interface Idiom {
  id: string;
  phrase: string;
  meaning_fa: string;
  explanation_fa: string;
  example_en: string;
  example_fa: string;
  /** سطح CEFR؛ خالی = بدون سطح */
  level: "" | "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  category: string;
  is_active: boolean;
  created_at: string;
}

export type IdiomInput = Omit<Idiom, "id" | "created_at">;

export interface IdiomImportResult {
  created: number;
  updated: number;
  skipped: number;
}

/** پیش‌فرض‌های ساخت پادکست برای هر سطح (پنل ← تنظیمات سطح‌ها). */
export interface PodcastLevelPreset {
  max_words_per_sentence: number; // ۰ = آزاد
  min_lines: number;
  max_lines: number;
  new_vocab: number;
  speech_speed: number;
  line_gap_ms: number;
}

// ---------- مسیر آموزشی ----------
export interface LearningPathItem {
  key: string;
  kind:
    | "scene"
    | "podcast"
    | "video_clip"
    | "speaking_topic"
    | "writing"
    | "leitner_review"
    | "weak_lines"
    | "checkpoint"
    | "habit_mission"
    | "dictation"
    | "self_intro"
    | "verb"
    | "idioms";
  ref_id?: string;
  title?: string;
  required: boolean;
}

export interface LearningPathWeek {
  id: string;
  position: number;
  title_fa: string;
  is_free: boolean;
  cefr?: string;
  sessions: { no: number; title_fa: string; items: LearningPathItem[] }[];
  checkpoint: { listening?: { dialogue?: { text: string; audio_url?: string }[] } } | null;
}

export interface LearningPath {
  id: string;
  level: string;
  title_fa: string;
  description_fa: string;
  goal_fa: string;
  position: number;
  is_active: boolean;
  weeks?: LearningPathWeek[];
}

// ---------- مصاحبه‌ی شبیه‌سازی‌شده و زبان تخصصی ----------
export type InterviewKind = "job" | "admission" | "visa";

export interface InterviewQuestion {
  id?: string;
  text: string;
  translation_fa: string;
  audio_url: string;
  prep_seconds: number;
  answer_seconds: number;
  tip_fa: string;
  sample_answer: string;
  sample_answer_fa: string;
  key_phrases: string[];
}

export interface InterviewSet {
  id?: string;
  kind: InterviewKind;
  field_key: string;
  title: string;
  title_fa: string;
  description_fa: string;
  level: string;
  image_url: string;
  interviewer_voice: string;
  position: number;
  is_active: boolean;
  question_count?: number;
  questions?: InterviewQuestion[];
}

export interface SpecialtyField {
  key: string;
  title_fa: string;
  title_en: string;
  icon: string;
  min_level: string;
  position: number;
  is_active: boolean;
  word_count?: number;
}

export interface FieldWord {
  id?: string;
  word: string;
  meaning_fa: string;
  example: string;
  example_fa: string;
  level: string;
  audio_url: string;
}

export interface FieldContentItem {
  kind: "scene" | "podcast" | "speaking_topic" | "writing_prompt" | "interview";
  id: string;
  title: string;
  level: string;
  image_url: string;
}

export interface SpecialtyFieldDetail extends SpecialtyField {
  words: FieldWord[];
  content: FieldContentItem[];
}

// ---------- آهنگ ----------
export interface SongLine {
  text: string;
  translation_fa: string;
  start_ms: number;
  end_ms: number;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  description_fa: string;
  level: "starter" | "beginner" | "intermediate" | "advanced" | "proficient";
  cover_url: string;
  audio_url: string;
  instrumental_url: string;
  duration_seconds: number;
  lines: SongLine[];
  vocabulary: { word: string; meaning_fa: string }[];
  license_note: string;
  position: number;
  is_active: boolean;
  line_count?: number;
}

/** سناریوی «نقش‌آفرینی»: موقعیت زندگی واقعی برای گفتگو با AI. */
export interface Roleplay {
  id: string;
  title: string;
  title_fa: string;
  situation_fa: string;
  ai_role: string;
  user_role_fa: string;
  goals_fa: string[];
  key_phrases: { en: string; fa: string }[];
  category: string;
  level: "starter" | "beginner" | "intermediate" | "advanced" | "proficient";
  podcast_id?: string;
  position: number;
  is_active: boolean;
  created_at?: string;
}
