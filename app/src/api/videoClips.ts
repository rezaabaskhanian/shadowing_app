import { authFetch, jsonOrThrow } from './client';

/**
 * «تمرین با ویدیو»: کلیپ‌های کوتاه (ساخته‌شده با Google Flow یا تکه‌ای از
 * فیلم‌های معروف) با دیالوگ‌های زمان‌بندی‌شده (بک‌اند: videoclipservice).
 */

export type ClipLevel = 'beginner' | 'intermediate' | 'advanced' | 'proficient';

export interface CheckpointExercise {
  level: number;
  type: 'meaning_choice' | 'fill_blank' | 'voice_response';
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

export interface VideoClipQuestion {
  question_fa: string;
  options: string[];
  answer_index: number;
}

export interface VideoClip {
  id: string;
  title: string;
  description_fa: string;
  source: 'flow' | 'movie' | string;
  /** همان دسته‌های صحنه (daily, travel, ...)؛ خالی = بدون دسته. */
  category?: string;
  /** نام فیلمِ منبع (فقط برای source=movie). */
  movie_title?: string;
  /** اگر کلیپ درسیِ یکی از صحنه‌ها باشد، شناسه‌ی آن صحنه. */
  scene_id?: string;
  /** سریال: شماره‌ی فصل و قسمت (۰ = فیلم، نه سریال). */
  season?: number;
  episode?: number;
  /** حاشیه‌ی قطع صدای ویدیو قبل و بعد از جمله‌ی کاربر (ms) — از پنل ادمین. */
  mute_padding_ms?: number;
  video_url: string;
  poster_url: string;
  level: ClipLevel;
  duration_seconds: number;
  questions: VideoClipQuestion[];
  lines: VideoClipLine[];
}

export interface VideoClipListItem extends VideoClip {
  speaker_count: number;
  attempts: number;
  best_score: number;
}

export async function getVideoClips(): Promise<VideoClipListItem[]> {
  const res = await authFetch('/v1/video-clips', { method: 'GET' });
  return ((await jsonOrThrow(res)) as VideoClipListItem[]) || [];
}

/** اگر برای یک صحنه کلیپ درسیِ فعال ثبت شده باشد، آن را برمی‌گرداند. */
export async function getVideoClipForScene(sceneId: string): Promise<VideoClipListItem | null> {
  if (!sceneId) return null;
  try {
    const clips = await getVideoClips();
    return clips.find((c) => c.scene_id && String(c.scene_id) === String(sceneId)) ?? null;
  } catch {
    return null;
  }
}

export async function getVideoClip(id: string): Promise<VideoClip> {
  const res = await authFetch(`/v1/video-clips/${id}`, { method: 'GET' });
  return (await jsonOrThrow(res)) as VideoClip;
}

export async function recordVideoClipAttempt(id: string, speaker: string, score: number): Promise<void> {
  const res = await authFetch(`/v1/video-clips/${id}/attempts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ speaker, score: Math.round(score) }),
  });
  await jsonOrThrow(res);
}

export interface CheckpointCheckResult {
  transcript: string;
  content_correct: boolean;
  target_phrase_used: boolean;
  feedback_fa: string;
}

export async function checkVideoCheckpointVoice(
  clipId: string,
  params: { linePosition: number; filePath?: string; mimeType?: string; text?: string }
): Promise<CheckpointCheckResult> {
  if (params.filePath) {
    const form = new FormData();
    const type = params.mimeType || 'audio/m4a';
    const uri = params.filePath.startsWith('file://') ? params.filePath : `file://${params.filePath}`;
    form.append('line_position', String(params.linePosition));
    form.append('audio', { uri, name: 'checkpoint.m4a', type } as any);
    const res = await authFetch(`/v1/video-clips/${clipId}/checkpoint-check`, {
      method: 'POST',
      body: form,
    });
    return (await jsonOrThrow(res)) as CheckpointCheckResult;
  }

  const res = await authFetch(`/v1/video-clips/${clipId}/checkpoint-check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      line_position: params.linePosition,
      text: params.text || '',
    }),
  });
  return (await jsonOrThrow(res)) as CheckpointCheckResult;
}
