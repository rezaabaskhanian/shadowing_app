import type {
  Song,
  Roleplay,
  InterviewSet,
  SpecialtyField,
  SpecialtyFieldDetail,
  FieldWord,
  LearningPath,
  PodcastLevelPreset,
  ContentResource,
  Idiom,
  IdiomImportResult,
  IdiomInput,
  AdminUsersResp,
  AIUsageReport,
  AnalyticsSummary,
  SpeakingTopic,
  VideoClip,
  VideoClipCompletion,
  VideoClipLine,
  WritingPrompt,
  CourseLesson,
  CourseLessonSuggestion,
  CourseUnit,
  Podcast,
  PodcastSeries,
  PodcastScript,
  SpeakingTopicSuggestion,
  AssessmentItem,
  AssessmentItemPayload,
  BroadcastItem,
  BroadcastTarget,
  CreateScenePayload,
  Difficulty,
  Feedback,
  GeneratedScene,
  LandingFAQ,
  LandingHighlight,
  LandingHighlightKind,
  LandingSection,
  LandingSettings,
  LoginResponse,
  NotificationStatsResp,
  SceneResp,
  SceneSubmission,
  RevenueStats,
  SettingsResp,
  SubscriptionPlan,
  TokenTopupPlan,
  TopicSuggestion,
  Verb,
  VerbDetail,
  VerbMeaning,
  VerbMeaningSuggestion,
  VerbOccurrence,
  VerbSummary,
  InstagramLesson,
  CinematicPocStatus,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8088";

const TOKEN_KEY = "shadowing_admin_token";
const ROLE_KEY = "shadowing_admin_role";
const NAME_KEY = "shadowing_admin_name";

// ---------- مدیریت توکن ----------
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function getRole(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ROLE_KEY);
}
export function getName(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(NAME_KEY);
}
export function saveSession(res: LoginResponse) {
  localStorage.setItem(TOKEN_KEY, res.tokens.access_token);
  localStorage.setItem(ROLE_KEY, res.user.role);
  localStorage.setItem(NAME_KEY, res.user.nickname);
}
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(NAME_KEY);
}

// ---------- ابزار داخلی ----------
async function authFetch(path: string, opts: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers = new Headers(opts.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });

  // فقط وقتی واقعاً لاگین/نقش مشکل دارد خارج می‌شویم: 401، یا 403ِ میان‌افزارِ
  // AdminOnly. خطاهای اعتبارسنجیِ سرویس‌ها که با "error":"forbidden" برمی‌گردند
  // (مثلاً دیالوگِ بدون گوینده) باید فقط پیامشان نشان داده شود، نه خروج از پنل.
  if (res.status === 401 || res.status === 403) {
    if (res.status === 403) {
      const body = await res.clone().json().catch(() => ({}));
      if (body?.error) return res;
    }
    clearSession();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("دسترسی نامعتبر است. لطفاً دوباره وارد شوید.");
  }
  return res;
}

async function jsonOrThrow(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "خطای ناشناخته");
  }
  return data;
}

// ---------- احراز هویت ----------
export async function login(
  phone: string,
  password: string
): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/v1/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone_number: phone, password_hash: password }),
  });
  return jsonOrThrow(res) as Promise<LoginResponse>;
}

export async function changePassword(password: string, confirmPassword: string) {
  const res = await authFetch("/v1/users/change-password", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      password,
      confirm_password: confirmPassword,
    }),
  });
  return jsonOrThrow(res);
}

// ---------- آپلود ----------
export async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("image", file);
  const res = await authFetch("/v1/admin/upload", { method: "POST", body: fd });
  const data = await jsonOrThrow(res);
  return data.url as string;
}

export async function uploadAudio(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("audio", file);
  const res = await authFetch("/v1/admin/upload-audio", {
    method: "POST",
    body: fd,
  });
  const data = await jsonOrThrow(res);
  return data.url as string;
}

// تولید صدای دیالوگ با هوش مصنوعی (ElevenLabs یا Gemini، طبق TTS_PROVIDER) — جایگزین آپلود دستی فایل صوتی
export async function generateAudio(
  text: string,
  voiceId?: string,
  speed?: number
): Promise<string> {
  const res = await authFetch("/v1/admin/generate-audio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice_id: voiceId || "", speed: speed || 0 }),
  });
  const data = await jsonOrThrow(res);
  return data.url as string;
}

export interface TTSVoice {
  voice_id: string;
  name: string;
  gender: string;
  accent: string;
}

export async function listTTSVoices(): Promise<TTSVoice[]> {
  const res = await authFetch("/v1/admin/tts-voices", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.voices || []) as TTSVoice[];
}

// ---------- پراکسی خروجی (vless) برای دور زدن بلاک جغرافیایی هوش مصنوعی ----------
export interface ProxyStatus {
  connected: boolean;
  ip?: string;
  country?: string;
  org?: string;
  message: string;
  link?: string;
}

export async function getProxyStatus(): Promise<ProxyStatus> {
  const res = await authFetch("/v1/admin/proxy/status", { method: "GET" });
  return jsonOrThrow(res) as Promise<ProxyStatus>;
}

export async function connectProxy(link: string): Promise<ProxyStatus> {
  const res = await authFetch("/v1/admin/proxy/connect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ link }),
  });
  return jsonOrThrow(res) as Promise<ProxyStatus>;
}

// ---------- تنظیمات (کلیدهای API) ----------
export async function getSettings(): Promise<SettingsResp> {
  const res = await authFetch("/v1/admin/settings", { method: "GET" });
  return jsonOrThrow(res) as Promise<SettingsResp>;
}

export async function updateSetting(key: string, value: string) {
  const res = await authFetch("/v1/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value }),
  });
  return jsonOrThrow(res);
}

// ---------- صحنه‌ها ----------
export async function createScene(payload: CreateScenePayload) {
  const res = await authFetch("/v1/admin/scenes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(res);
}

// تولید محتوای صحنه با هوش مصنوعی (فقط برای پرکردن فرم؛ چیزی ذخیره نمی‌کند)
export async function generateScene(
  prompt: string,
  difficulty: Difficulty,
  grammarTopic?: string
): Promise<GeneratedScene> {
  const res = await authFetch("/v1/admin/generate-scene", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, difficulty, grammar_topic: grammarTopic || "" }),
  });
  return jsonOrThrow(res) as Promise<GeneratedScene>;
}

export async function listScenes(): Promise<SceneResp[]> {
  const res = await authFetch("/v1/admin/scenes", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data || []) as SceneResp[];
}

export async function getScene(id: string): Promise<SceneResp> {
  const res = await authFetch(`/v1/admin/scenes/${id}`, { method: "GET" });
  return jsonOrThrow(res) as Promise<SceneResp>;
}

export async function updateScene(id: string, payload: CreateScenePayload) {
  const res = await authFetch(`/v1/admin/scenes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(res);
}

export async function fillSceneAudio(sceneId: string): Promise<{ message: string; made: number; scene: SceneResp }> {
  const res = await authFetch(`/v1/admin/scenes/${sceneId}/fill-audio`, {
    method: "POST",
  });
  return jsonOrThrow(res);
}

export async function updateSceneOrder(id: string, order: number) {
  const res = await authFetch(`/v1/admin/scenes/${id}/order`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order }),
  });
  return jsonOrThrow(res);
}

export async function deleteScene(id: string) {
  const res = await authFetch(`/v1/admin/scenes/${id}`, { method: "DELETE" });
  return jsonOrThrow(res);
}

// ---------- نوتیفیکیشن‌ها ----------
export async function getNotificationStats(): Promise<NotificationStatsResp> {
  const res = await authFetch("/v1/admin/notifications/stats", { method: "GET" });
  return jsonOrThrow(res) as Promise<NotificationStatsResp>;
}

export async function sendBroadcast(
  title: string,
  body: string,
  target: BroadcastTarget = "opted_in",
  phone = ""
): Promise<{ sent_count: number; device_count: number; message: string }> {
  const res = await authFetch("/v1/admin/notifications/broadcast", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, body, target, phone }),
  });
  return jsonOrThrow(res);
}

export async function listBroadcasts(): Promise<BroadcastItem[]> {
  const res = await authFetch("/v1/admin/notifications/broadcasts", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.broadcasts || []) as BroadcastItem[];
}

// ---------- پیشنهادهای صحنه توسط کاربران ----------
export async function listSceneSubmissions(
  status?: string
): Promise<SceneSubmission[]> {
  const qs = status ? `?status=${status}` : "";
  const res = await authFetch(`/v1/admin/scene-submissions${qs}`, { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.submissions || []) as SceneSubmission[];
}

export async function approveSceneSubmission(
  id: string,
  payload: CreateScenePayload
): Promise<{ scene: SceneResp; points_awarded: number }> {
  const res = await authFetch(`/v1/admin/scene-submissions/${id}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(res);
}

export async function rejectSceneSubmission(id: string, note: string) {
  const res = await authFetch(`/v1/admin/scene-submissions/${id}/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note }),
  });
  return jsonOrThrow(res);
}

// ---------- پیشنهادهای موضوع توسط کاربران ----------
export async function listTopicSuggestions(
  status?: string
): Promise<TopicSuggestion[]> {
  const qs = status ? `?status=${status}` : "";
  const res = await authFetch(`/v1/admin/topic-suggestions${qs}`, { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.suggestions || []) as TopicSuggestion[];
}

export async function getTopicSuggestion(id: string): Promise<TopicSuggestion> {
  const res = await authFetch(`/v1/admin/topic-suggestions/${id}`, { method: "GET" });
  return jsonOrThrow(res) as Promise<TopicSuggestion>;
}

// ---------- کاربران و فعالیتشون ----------
export async function listUsers(params: {
  limit?: number;
  offset?: number;
  search?: string;
}): Promise<AdminUsersResp> {
  const qs = new URLSearchParams();
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));
  if (params.search) qs.set("search", params.search);

  const res = await authFetch(`/v1/admin/users?${qs.toString()}`, { method: "GET" });
  return jsonOrThrow(res);
}

export async function updateUserRole(userID: string, role: "admin" | "user") {
  const res = await authFetch(`/v1/admin/users/${userID}/role`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  return jsonOrThrow(res);
}

// ---------- پیشنهادات و انتقادات کاربران (درج اپ موبایل) ----------
export async function replyFeedback(id: string, reply: string): Promise<{ pushed: number }> {
  return jsonOrThrow(await authFetch(`/v1/admin/feedbacks/${id}/reply`, jsonBody("POST", { reply })));
}

/** پیام آزمایشی به ربات‌های تلگرام/بله؛ نتیجه‌ی هر ربات جدا. */
export async function testAdminBot(): Promise<Record<string, string>> {
  const data = await jsonOrThrow(await authFetch("/v1/admin/bot/test", { method: "POST" }));
  return (data?.results || {}) as Record<string, string>;
}

// ---------- کانال تلگرام (ارسال خودکار صبحگاهی) ----------
export async function getTelegramChannelConfig(): Promise<import("./types").TelegramChannelConfig> {
  const res = await authFetch("/v1/admin/telegram-channel", { method: "GET" });
  return jsonOrThrow(res);
}

export async function testTelegramChannel(): Promise<{ message: string }> {
  const res = await authFetch("/v1/admin/telegram-channel/test", { method: "POST" });
  return jsonOrThrow(res);
}

export async function sendTelegramChannelNow(text?: string): Promise<{ message: string }> {
  const res = await authFetch("/v1/admin/telegram-channel/send-now", jsonBody("POST", { text: text || "" }));
  return jsonOrThrow(res);
}

export async function previewTelegramChannel(): Promise<{ preview: string }> {
  const res = await authFetch("/v1/admin/telegram-channel/preview", { method: "GET" });
  return jsonOrThrow(res);
}

// ---------- پست‌های اینستاگرام ----------
export async function getInstagramPost(offset?: number): Promise<InstagramLesson> {
  const q = offset !== undefined ? `?offset=${offset}` : "";
  const res = await authFetch(`/v1/admin/instagram-post${q}`, { method: "GET" });
  return jsonOrThrow(res);
}

export async function listInstagramLessons(): Promise<InstagramLesson[]> {
  const res = await authFetch("/v1/admin/instagram-post/lessons", { method: "GET" });
  return jsonOrThrow(res);
}

export async function buildCustomInstagramPost(lesson: Partial<InstagramLesson>): Promise<InstagramLesson> {
  const res = await authFetch("/v1/admin/instagram-post/custom", jsonBody("POST", lesson));
  return jsonOrThrow(res);
}

// ---------- ریلز سینمایی با هوش مصنوعی (فاز ۱ - PoC) ----------
export async function startCinematicPoc(model: string = "kling"): Promise<CinematicPocStatus> {
  const res = await authFetch("/v1/admin/cinematic-reels/poc/start", jsonBody("POST", { model }));
  return jsonOrThrow(res);
}

export async function getCinematicPocStatus(): Promise<CinematicPocStatus> {
  const res = await authFetch("/v1/admin/cinematic-reels/poc/status", { method: "GET" });
  return jsonOrThrow(res);
}

export async function listFeedbacks(): Promise<Feedback[]> {
  const res = await authFetch("/v1/admin/feedbacks", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.feedbacks || []) as Feedback[];
}

// ---------- آیتم‌های تست تعیین سطح (intro/situational/shadow) ----------
export async function listAssessmentItems(): Promise<AssessmentItem[]> {
  const res = await authFetch("/v1/admin/assessment-items", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.items || []) as AssessmentItem[];
}

export async function createAssessmentItem(
  payload: AssessmentItemPayload
): Promise<AssessmentItem> {
  const res = await authFetch("/v1/admin/assessment-items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(res);
}

export async function updateAssessmentItem(
  id: string,
  payload: AssessmentItemPayload
): Promise<AssessmentItem> {
  const res = await authFetch(`/v1/admin/assessment-items/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(res);
}

export async function deleteAssessmentItem(id: string) {
  const res = await authFetch(`/v1/admin/assessment-items/${id}`, { method: "DELETE" });
  return jsonOrThrow(res);
}

export async function approveTopicSuggestion(
  id: string,
  payload: CreateScenePayload
): Promise<{ scene: SceneResp; points_awarded: number }> {
  const res = await authFetch(`/v1/admin/topic-suggestions/${id}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return jsonOrThrow(res);
}

export async function rejectTopicSuggestion(id: string, note: string) {
  const res = await authFetch(`/v1/admin/topic-suggestions/${id}/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ note }),
  });
  return jsonOrThrow(res);
}

// ---------- طرح‌های اشتراک ----------
export async function listSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const res = await authFetch("/v1/admin/subscription-plans", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.plans || []) as SubscriptionPlan[];
}

export async function createSubscriptionPlan(
  name: string,
  durationDays: number,
  priceToman: number,
  productId: string
): Promise<SubscriptionPlan> {
  const res = await authFetch("/v1/admin/subscription-plans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      duration_days: durationDays,
      price_toman: priceToman,
      product_id: productId,
    }),
  });
  return jsonOrThrow(res);
}

export async function deleteSubscriptionPlan(id: string) {
  const res = await authFetch(`/v1/admin/subscription-plans/${id}`, { method: "DELETE" });
  return jsonOrThrow(res);
}

// ---------- طرح‌های تاپ‌آپ توکن (خرید مصرفی) ----------
export async function listTokenTopupPlans(): Promise<TokenTopupPlan[]> {
  const res = await authFetch("/v1/admin/token-topup-plans", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.plans || []) as TokenTopupPlan[];
}

export async function createTokenTopupPlan(
  name: string,
  tokens: number,
  priceToman: number,
  productId: string
): Promise<TokenTopupPlan> {
  const res = await authFetch("/v1/admin/token-topup-plans", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      tokens,
      price_toman: priceToman,
      product_id: productId,
    }),
  });
  return jsonOrThrow(res);
}

export async function deleteTokenTopupPlan(id: string) {
  const res = await authFetch(`/v1/admin/token-topup-plans/${id}`, { method: "DELETE" });
  return jsonOrThrow(res);
}

export async function getRevenueStats(days = 30): Promise<RevenueStats> {
  const res = await authFetch(`/v1/admin/subscriptions/revenue-stats?days=${days}`, {
    method: "GET",
  });
  return jsonOrThrow(res);
}

export async function getAIUsageReport(days = 30): Promise<AIUsageReport> {
  const res = await authFetch(`/v1/admin/ai-usage-report?days=${days}`, {
    method: "GET",
  });
  const data = await jsonOrThrow(res);
  return {
    total_cost_usd: data.total_cost_usd ?? 0,
    period_cost_usd: data.period_cost_usd ?? 0,
    period_days: data.period_days ?? days,
    daily: data.daily || [],
    daily_cost_usd: data.daily_cost_usd || [],
  };
}

// ---------- بخش‌های صفحه‌ی معرفی (landing) ----------
export async function listLandingSections(): Promise<LandingSection[]> {
  const res = await authFetch("/v1/admin/landing-sections", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.sections || []) as LandingSection[];
}

export async function createLandingSection(
  tabLabel: string,
  title: string,
  description: string,
  position: number
): Promise<LandingSection> {
  const res = await authFetch("/v1/admin/landing-sections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tab_label: tabLabel, title, description, position }),
  });
  return jsonOrThrow(res);
}

export async function updateLandingSection(
  id: string,
  tabLabel: string,
  title: string,
  description: string,
  position: number
) {
  const res = await authFetch(`/v1/admin/landing-sections/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tab_label: tabLabel, title, description, position }),
  });
  return jsonOrThrow(res);
}

export async function deleteLandingSection(id: string) {
  const res = await authFetch(`/v1/admin/landing-sections/${id}`, { method: "DELETE" });
  return jsonOrThrow(res);
}

export async function addLandingSectionImage(sectionId: string, url: string, position = 0) {
  const res = await authFetch(`/v1/admin/landing-sections/${sectionId}/images`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, position }),
  });
  return jsonOrThrow(res);
}

export async function deleteLandingSectionImage(sectionId: string, imageId: string) {
  const res = await authFetch(`/v1/admin/landing-sections/${sectionId}/images/${imageId}`, {
    method: "DELETE",
  });
  return jsonOrThrow(res);
}

// ---------- تنظیمات کلی صفحه‌ی معرفی (هیرو، دکمه‌های دانلود، بنر پایانی) ----------
export async function getLandingSettings(): Promise<LandingSettings> {
  const res = await authFetch("/v1/admin/landing-settings", { method: "GET" });
  return jsonOrThrow(res);
}

export async function updateLandingSettings(s: LandingSettings) {
  const res = await authFetch("/v1/admin/landing-settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(s),
  });
  return jsonOrThrow(res);
}

// ---------- آیتم‌های «چرا LingoFlow» و «چطور کار می‌کنه» ----------
export async function listLandingHighlights(kind: LandingHighlightKind): Promise<LandingHighlight[]> {
  const res = await authFetch(`/v1/admin/landing-highlights/${kind}`, { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.highlights || []) as LandingHighlight[];
}

export async function createLandingHighlight(
  kind: LandingHighlightKind,
  icon: string,
  title: string,
  description: string,
  position: number
): Promise<LandingHighlight> {
  const res = await authFetch(`/v1/admin/landing-highlights/${kind}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ icon, title, description, position }),
  });
  return jsonOrThrow(res);
}

export async function updateLandingHighlight(
  kind: LandingHighlightKind,
  id: string,
  icon: string,
  title: string,
  description: string,
  position: number
) {
  const res = await authFetch(`/v1/admin/landing-highlights/${kind}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ icon, title, description, position }),
  });
  return jsonOrThrow(res);
}

export async function deleteLandingHighlight(kind: LandingHighlightKind, id: string) {
  const res = await authFetch(`/v1/admin/landing-highlights/${kind}/${id}`, { method: "DELETE" });
  return jsonOrThrow(res);
}

// ---------- سوالات متداول صفحه‌ی معرفی ----------
export async function listLandingFAQs(): Promise<LandingFAQ[]> {
  const res = await authFetch("/v1/admin/landing-faqs", { method: "GET" });
  const data = await jsonOrThrow(res);
  return (data.faqs || []) as LandingFAQ[];
}

export async function createLandingFAQ(question: string, answer: string, position: number): Promise<LandingFAQ> {
  const res = await authFetch("/v1/admin/landing-faqs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, answer, position }),
  });
  return jsonOrThrow(res);
}

export async function updateLandingFAQ(id: string, question: string, answer: string, position: number) {
  const res = await authFetch(`/v1/admin/landing-faqs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, answer, position }),
  });
  return jsonOrThrow(res);
}

export async function deleteLandingFAQ(id: string) {
  const res = await authFetch(`/v1/admin/landing-faqs/${id}`, { method: "DELETE" });
  return jsonOrThrow(res);
}

export async function grantSubscription(
  phone: string,
  planId: string,
  pointsToRedeem: number
) {
  const res = await authFetch("/v1/admin/subscriptions/grant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, plan_id: planId, points_to_redeem: pointsToRedeem }),
  });
  return jsonOrThrow(res);
}

// ---------- افعال چندمعنایی ----------
export async function listVerbs(): Promise<VerbSummary[]> {
  return jsonOrThrow(await authFetch("/v1/admin/verbs", { method: "GET" }));
}

export async function getVerb(id: string): Promise<VerbDetail> {
  return jsonOrThrow(await authFetch(`/v1/admin/verbs/${id}`, { method: "GET" }));
}

export async function saveVerb(v: Partial<Verb>): Promise<Verb> {
  return jsonOrThrow(
    await authFetch(v.id ? `/v1/admin/verbs/${v.id}` : "/v1/admin/verbs", {
      method: v.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    })
  );
}

export async function deleteVerb(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/verbs/${id}`, { method: "DELETE" }));
}

export async function suggestVerbMeanings(id: string): Promise<VerbMeaningSuggestion[]> {
  return jsonOrThrow(await authFetch(`/v1/admin/verbs/${id}/suggest-meanings`, { method: "POST" }));
}

export async function scanVerb(id: string): Promise<{ found: number; classified: boolean }> {
  return jsonOrThrow(await authFetch(`/v1/admin/verbs/${id}/scan`, { method: "POST" }));
}

export async function saveVerbMeaning(verbId: string, m: Partial<VerbMeaning>): Promise<VerbMeaning> {
  return jsonOrThrow(
    await authFetch(m.id ? `/v1/admin/verbs/meanings/${m.id}` : `/v1/admin/verbs/${verbId}/meanings`, {
      method: m.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(m),
    })
  );
}

export async function deleteVerbMeaning(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/verbs/meanings/${id}`, { method: "DELETE" }));
}

export async function reviewVerbOccurrence(
  id: string,
  status: VerbOccurrence["status"],
  meaningId: string | null
): Promise<void> {
  await jsonOrThrow(
    await authFetch(`/v1/admin/verbs/occurrences/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, meaning_id: meaningId || "" }),
    })
  );
}

// ---------- آمار اپ (آنالیتیکس) ----------
export async function getAnalyticsSummary(days = 30): Promise<AnalyticsSummary> {
  const res = await authFetch(`/v1/admin/analytics?days=${days}`, { method: "GET" });
  return jsonOrThrow(res);
}

// ---------- صحبت درباره‌ی یک موضوع ----------
export async function listSpeakingTopics(): Promise<SpeakingTopic[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/speaking-topics", { method: "GET" }))) || [];
}

export async function saveSpeakingTopic(t: Omit<SpeakingTopic, "id"> & { id?: string }): Promise<SpeakingTopic> {
  return jsonOrThrow(
    await authFetch(t.id ? `/v1/admin/speaking-topics/${t.id}` : "/v1/admin/speaking-topics", {
      method: t.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(t),
    })
  );
}

export async function deleteSpeakingTopic(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/speaking-topics/${id}`, { method: "DELETE" }));
}

export async function suggestSpeakingTopic(idea: string, level: string): Promise<SpeakingTopicSuggestion> {
  return jsonOrThrow(
    await authFetch("/v1/admin/speaking-topics/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea, level }),
    })
  );
}

// ---------- تمرین با ویدیو ----------
export async function listVideoClips(): Promise<VideoClip[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/video-clips", { method: "GET" }))) || [];
}

export async function getVideoClip(id: string): Promise<VideoClip> {
  return jsonOrThrow(await authFetch(`/v1/admin/video-clips/${id}`, { method: "GET" }));
}

export async function saveVideoClip(c: Omit<VideoClip, "id"> & { id?: string }): Promise<VideoClip> {
  return jsonOrThrow(
    await authFetch(c.id ? `/v1/admin/video-clips/${c.id}` : "/v1/admin/video-clips", {
      method: c.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(c),
    })
  );
}

export async function deleteVideoClip(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/video-clips/${id}`, { method: "DELETE" }));
}

export async function uploadVideo(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("video", file);
  const data = await jsonOrThrow(await authFetch("/v1/admin/video-clips/upload-video", { method: "POST", body: fd }));
  return data.url as string;
}

/** تنظیمات سراسری «تمرین با ویدیو» (مثل پنهان کردن یکجای کلیپ‌های فیلم). */
export async function getVideoClipSettings(): Promise<{ hide_movie_clips: boolean }> {
  return jsonOrThrow(await authFetch("/v1/admin/video-clips/settings", { method: "GET" }));
}

export async function saveVideoClipSettings(s: { hide_movie_clips: boolean }): Promise<{ hide_movie_clips: boolean }> {
  return jsonOrThrow(await authFetch("/v1/admin/video-clips/settings", jsonBody("PUT", s)));
}

export async function detectVideoLines(videoUrl: string): Promise<VideoClipLine[]> {
  return (
    (await jsonOrThrow(
      await authFetch("/v1/admin/video-clips/detect-lines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video_url: videoUrl }),
      })
    )) || []
  );
}

export async function startVideoAnalysis(payload: {
  clip_id?: string;
  video_url: string;
  title: string;
  description_fa: string;
  level: string;
  force?: boolean;
}): Promise<import("./types").VideoAnalysisJob> {
  return jsonOrThrow(
    await authFetch("/v1/admin/video-clips/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

export async function getVideoAnalysisJob(jobId: string): Promise<import("./types").VideoAnalysisJob> {
  return jsonOrThrow(await authFetch(`/v1/admin/video-clips/analyze/${jobId}`, { method: "GET" }));
}

export async function completeVideoClip(payload: {
  title: string;
  description_fa: string;
  level: string;
  lines: VideoClipLine[];
}): Promise<VideoClipCompletion> {
  return jsonOrThrow(
    await authFetch("/v1/admin/video-clips/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );
}

// ---------- تمرین نوشتن ----------
export async function listWritingPrompts(): Promise<WritingPrompt[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/writing-prompts", { method: "GET" }))) || [];
}

export async function saveWritingPrompt(p: Omit<WritingPrompt, "id"> & { id?: string }): Promise<WritingPrompt> {
  return jsonOrThrow(
    await authFetch(p.id ? `/v1/admin/writing-prompts/${p.id}` : "/v1/admin/writing-prompts", {
      method: p.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    })
  );
}

export async function deleteWritingPrompt(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/writing-prompts/${id}`, { method: "DELETE" }));
}

export async function suggestWritingPrompt(idea: string, level: string): Promise<SpeakingTopicSuggestion> {
  return jsonOrThrow(
    await authFetch("/v1/admin/writing-prompts/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea, level }),
    })
  );
}

// ---------- دوره‌ی شروع (مبتدی‌مبتدی) ----------
const jsonBody = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export async function getCourseTree(): Promise<CourseUnit[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/course", { method: "GET" }))) || [];
}

export async function saveCourseUnit(u: Omit<CourseUnit, "id" | "lessons"> & { id?: string }): Promise<string> {
  const data = await jsonOrThrow(
    await authFetch(u.id ? `/v1/admin/course/units/${u.id}` : "/v1/admin/course/units", jsonBody(u.id ? "PUT" : "POST", u))
  );
  return data.id as string;
}

export async function deleteCourseUnit(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/course/units/${id}`, { method: "DELETE" }));
}

export async function getCourseLesson(id: string): Promise<CourseLesson> {
  return jsonOrThrow(await authFetch(`/v1/admin/course/lessons/${id}`, { method: "GET" }));
}

export async function saveCourseLesson(l: Omit<CourseLesson, "id"> & { id?: string }): Promise<CourseLesson> {
  return jsonOrThrow(
    await authFetch(l.id ? `/v1/admin/course/lessons/${l.id}` : "/v1/admin/course/lessons", jsonBody(l.id ? "PUT" : "POST", l))
  );
}

export async function deleteCourseLesson(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/course/lessons/${id}`, { method: "DELETE" }));
}

export async function suggestCourseLesson(topic: string, unit: string, count: number): Promise<CourseLessonSuggestion> {
  return jsonOrThrow(await authFetch("/v1/admin/course/suggest", jsonBody("POST", { topic, unit, count })));
}

/** برای کارت‌های بدون صدا TTS می‌سازد؛ اگر وسط کار خطا بدهد، درسِ به‌روز همراه پیام خطا برمی‌گردد. */
export async function generateCourseAudio(
  lessonId: string,
  voiceId: string
): Promise<{ lesson: CourseLesson; made: number; message?: string }> {
  const res = await authFetch(`/v1/admin/course/lessons/${lessonId}/generate-audio`, jsonBody("POST", { voice_id: voiceId }));
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !data.lesson) throw new Error(data.message || "خطای ناشناخته");
  return { lesson: data.lesson, made: data.made ?? 0, message: res.ok ? undefined : data.message };
}

// ---------- پادکست ----------
export async function listPodcasts(): Promise<Podcast[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/podcasts", { method: "GET" }))) || [];
}

export async function getPodcast(id: string): Promise<Podcast> {
  return jsonOrThrow(await authFetch(`/v1/admin/podcasts/${id}`, { method: "GET" }));
}

export async function savePodcast(p: Omit<Podcast, "id"> & { id?: string }): Promise<Podcast> {
  return jsonOrThrow(
    await authFetch(p.id ? `/v1/admin/podcasts/${p.id}` : "/v1/admin/podcasts", jsonBody(p.id ? "PUT" : "POST", p))
  );
}

export async function deletePodcast(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/podcasts/${id}`, { method: "DELETE" }));
}

export async function generatePodcastScript(payload: {
  topic: string;
  scene: string;
  /** متن یکی از فایل‌های کتابخانه‌ی محتوا (درس/صحنه). */
  source?: string;
  level: string;
  max_words_per_sentence: number;
  min_lines: number;
  max_lines: number;
  new_vocab: number;
  kind: string;
}): Promise<PodcastScript> {
  return jsonOrThrow(await authFetch("/v1/admin/podcasts/generate-script", jsonBody("POST", payload)));
}

export async function getPodcastLevelPresets(): Promise<Record<string, PodcastLevelPreset>> {
  return jsonOrThrow(await authFetch("/v1/admin/podcasts/level-presets", { method: "GET" }));
}

export async function savePodcastLevelPresets(
  presets: Record<string, PodcastLevelPreset>
): Promise<Record<string, PodcastLevelPreset>> {
  return jsonOrThrow(await authFetch("/v1/admin/podcasts/level-presets", jsonBody("PUT", presets)));
}

/** ساخت صدا در پس‌زمینه شروع می‌شود؛ وضعیت را با getPodcast دنبال کن. */
export async function generatePodcastAudio(id: string): Promise<Podcast> {
  return jsonOrThrow(await authFetch(`/v1/admin/podcasts/${id}/generate-audio`, { method: "POST" }));
}

/** تولید و بازنویسی داستان کامل یونیت با هوش مصنوعی (مدل ۱: روایت داستانی کامل) */
export async function generatePodcastStory(id: string): Promise<Podcast> {
  return jsonOrThrow(await authFetch(`/v1/admin/podcasts/${id}/generate-story`, { method: "POST" }));
}

export async function listPodcastSeries(): Promise<PodcastSeries[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/podcasts/series", { method: "GET" }))) || [];
}

export async function getPodcastSeries(id: string): Promise<PodcastSeries> {
  return jsonOrThrow(await authFetch(`/v1/admin/podcasts/series/${id}`, { method: "GET" }));
}

export async function savePodcastSeries(s: Omit<PodcastSeries, "id"> & { id?: string }): Promise<PodcastSeries> {
  return jsonOrThrow(
    await authFetch(s.id ? `/v1/admin/podcasts/series/${s.id}` : "/v1/admin/podcasts/series", jsonBody(s.id ? "PUT" : "POST", s))
  );
}

export async function deletePodcastSeries(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/podcasts/series/${id}`, { method: "DELETE" }));
}

// ---------- کتابخانه‌ی محتوا (فایل‌های JSON مرجع) ----------
export async function listResources(): Promise<ContentResource[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/resources", { method: "GET" }))) || [];
}

export async function getResource(id: string): Promise<ContentResource> {
  return jsonOrThrow(await authFetch(`/v1/admin/resources/${id}`, { method: "GET" }));
}

/** content در ویرایش اختیاری است؛ بدون آن فقط عنوان/نوع/یادداشت عوض می‌شود. */
export async function saveResource(r: {
  id?: string;
  title: string;
  kind: string;
  notes: string;
  file_name?: string;
  content?: unknown;
}): Promise<ContentResource> {
  return jsonOrThrow(
    await authFetch(r.id ? `/v1/admin/resources/${r.id}` : "/v1/admin/resources", jsonBody(r.id ? "PUT" : "POST", r))
  );
}

export async function deleteResource(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/resources/${id}`, { method: "DELETE" }));
}

// ---------- اصطلاحات ----------
export async function listIdioms(): Promise<Idiom[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/idioms", { method: "GET" }))) || [];
}

export async function saveIdiom(i: IdiomInput & { id?: string }): Promise<Idiom> {
  return jsonOrThrow(
    await authFetch(i.id ? `/v1/admin/idioms/${i.id}` : "/v1/admin/idioms", jsonBody(i.id ? "PUT" : "POST", i))
  );
}

export async function importIdioms(items: Partial<IdiomInput>[], overwrite: boolean): Promise<IdiomImportResult> {
  return jsonOrThrow(await authFetch("/v1/admin/idioms/import", jsonBody("POST", { items, overwrite })));
}

export async function deleteIdioms(ids: string[]): Promise<void> {
  await jsonOrThrow(await authFetch("/v1/admin/idioms/delete", jsonBody("POST", { ids })));
}

// ---------- مسیر آموزشی ----------
export async function listLearningPaths(): Promise<LearningPath[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/paths", { method: "GET" }))) || [];
}

export async function getLearningPath(level: string): Promise<LearningPath> {
  return jsonOrThrow(await authFetch(`/v1/admin/paths/${encodeURIComponent(level)}`, { method: "GET" }));
}

export async function setLearningPathActive(level: string, isActive: boolean): Promise<void> {
  await jsonOrThrow(
    await authFetch(`/v1/admin/paths/${encodeURIComponent(level)}/active`, jsonBody("PUT", { is_active: isActive }))
  );
}

// ---------- مصاحبه‌ی شبیه‌سازی‌شده ----------
export async function listInterviewSets(): Promise<InterviewSet[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/interviews", { method: "GET" }))) || [];
}

export async function getInterviewSet(id: string): Promise<InterviewSet> {
  return jsonOrThrow(await authFetch(`/v1/admin/interviews/${id}`, { method: "GET" }));
}

export async function saveInterviewSet(set: InterviewSet): Promise<InterviewSet> {
  return jsonOrThrow(
    await authFetch(set.id ? `/v1/admin/interviews/${set.id}` : "/v1/admin/interviews", {
      method: set.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(set),
    })
  );
}

export async function deleteInterviewSet(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/interviews/${id}`, { method: "DELETE" }));
}

// ---------- زبان تخصصی ----------
export async function listSpecialtyFields(): Promise<SpecialtyField[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/specialty/fields", { method: "GET" }))) || [];
}

export async function getSpecialtyField(key: string): Promise<SpecialtyFieldDetail> {
  return jsonOrThrow(await authFetch(`/v1/admin/specialty/fields/${encodeURIComponent(key)}`, { method: "GET" }));
}

export async function saveSpecialtyField(f: SpecialtyField): Promise<SpecialtyFieldDetail> {
  return jsonOrThrow(
    await authFetch(`/v1/admin/specialty/fields/${encodeURIComponent(f.key)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(f),
    })
  );
}

export async function deleteSpecialtyField(key: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/specialty/fields/${encodeURIComponent(key)}`, { method: "DELETE" }));
}

export async function saveFieldWords(key: string, words: FieldWord[]): Promise<SpecialtyFieldDetail> {
  return jsonOrThrow(
    await authFetch(`/v1/admin/specialty/fields/${encodeURIComponent(key)}/words`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ words }),
    })
  );
}

// ---------- آهنگ ----------
export async function listSongs(): Promise<Song[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/songs", { method: "GET" }))) || [];
}

export async function getSong(id: string): Promise<Song> {
  return jsonOrThrow(await authFetch(`/v1/admin/songs/${id}`, { method: "GET" }));
}

export async function saveSong(s: Omit<Song, "id"> & { id?: string }): Promise<Song> {
  return jsonOrThrow(await authFetch(s.id ? `/v1/admin/songs/${s.id}` : "/v1/admin/songs", jsonBody(s.id ? "PUT" : "POST", s)));
}

export async function deleteSong(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/songs/${id}`, { method: "DELETE" }));
}

// ---- نقش‌آفرینی ----

export async function listRoleplays(): Promise<Roleplay[]> {
  return (await jsonOrThrow(await authFetch("/v1/admin/roleplays", { method: "GET" }))) || [];
}

/** بدون id سناریوی تازه می‌سازد، با id جایگزین می‌کند. */
export async function saveRoleplay(r: Omit<Roleplay, "id"> & { id?: string }): Promise<Roleplay> {
  return jsonOrThrow(await authFetch(r.id ? `/v1/admin/roleplays/${r.id}` : "/v1/admin/roleplays", jsonBody(r.id ? "PUT" : "POST", r)));
}

export async function deleteRoleplay(id: string): Promise<void> {
  await jsonOrThrow(await authFetch(`/v1/admin/roleplays/${id}`, { method: "DELETE" }));
}

// ---- موقعیت‌های واقعی (عادت زبانی) ----
export interface HabitActivityAdmin {
  id: string;
  code: string;
  name_en: string;
  name_fa: string;
  icon: string;
  image_url?: string;
  video_url?: string;
}

export async function listHabitActivities(): Promise<HabitActivityAdmin[]> {
  const res = await jsonOrThrow(await authFetch("/v1/admin/habit-activities", { method: "GET" }));
  return (res?.activities as HabitActivityAdmin[]) || [];
}

export async function updateHabitActivityMedia(
  id: string,
  payload: { image_url: string; video_url: string }
): Promise<HabitActivityAdmin> {
  return jsonOrThrow(await authFetch(`/v1/admin/habit-activities/${id}`, jsonBody("PUT", payload)));
}
