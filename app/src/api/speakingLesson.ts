import { authFetch, jsonOrThrow } from './client';

export type LessonPhase = 'learn' | 'practice' | 'apply' | 'completed';

export interface LessonPattern {
  id: string;
  pattern_en: string;
  meaning_fa: string;
  example_en: string;
  example_fa: string;
  audio_url?: string;
}

export interface PracticePrompt {
  id: string;
  question_en: string;
  question_fa: string;
  target_pattern: string;
  acceptable_examples: string[];
  hint_fa: string;
  audio_url?: string;
}

export interface SpeakingLesson {
  scene_id: string;
  communicative_goal_fa: string;
  communicative_goal_en: string;
  cefr_level: string;
  patterns: LessonPattern[];
  practice_prompts: PracticePrompt[];
}

export interface MistakeRecord {
  question_en: string;
  user_transcript: string;
  corrected: string;
  explanation_fa: string;
  created_at: string;
}

export interface LessonProgress {
  user_id: string;
  scene_id: string;
  phase: LessonPhase;
  completed_patterns: string[];
  practice_index: number;
  mistakes: MistakeRecord[];
  completed_at?: string;
}

export interface LessonWithProgress {
  lesson: SpeakingLesson;
  progress: LessonProgress;
}

export interface TutorFeedback {
  type: 'none' | 'correction' | 'clarification';
  original?: string | null;
  corrected?: string | null;
  explanation_fa?: string | null;
}

export interface PracticeTurnResponse {
  transcript: string;
  transcription_confidence: number;
  intent_understood: boolean;
  answer_accepted: boolean;
  target_pattern_used: boolean;
  feedback: TutorFeedback;
  tutor_reply_en: string;
  tutor_reply_audio_url?: string;
  native_upgrade?: string;
  hint_fa?: string | null;
  retry_recommended: boolean;
  lesson_completed: boolean;
  practice_index: number;
  total_prompts: number;
}

const extensionForMime = (mime?: string) => {
  if (!mime) return 'm4a';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('mp3') || mime.includes('mpeg')) return 'mp3';
  if (mime.includes('webm')) return 'webm';
  return 'm4a';
};

export async function getSpeakingLesson(sceneId: string): Promise<LessonWithProgress> {
  const res = await authFetch(`/v1/scenes/${sceneId}/speaking-lesson`);
  return (await jsonOrThrow(res)) as LessonWithProgress;
}

export async function sendSpeakingPracticeTurn(
  sceneId: string,
  params: { filePath?: string; mimeType?: string; text?: string; promptIndex: number }
): Promise<PracticeTurnResponse> {
  if (params.filePath) {
    const form = new FormData();
    const type = params.mimeType || 'audio/m4a';
    const uri = params.filePath.startsWith('file://')
      ? params.filePath
      : `file://${params.filePath}`;
    form.append('prompt_index', String(params.promptIndex));
    form.append('audio', {
      uri,
      name: `practice.${extensionForMime(type)}`,
      type,
    } as any);
    const res = await authFetch(`/v1/scenes/${sceneId}/speaking-lesson/practice-turn`, {
      method: 'POST',
      body: form,
    });
    return (await jsonOrThrow(res)) as PracticeTurnResponse;
  }

  const res = await authFetch(`/v1/scenes/${sceneId}/speaking-lesson/practice-turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: params.text || '',
      prompt_index: params.promptIndex,
    }),
  });
  return (await jsonOrThrow(res)) as PracticeTurnResponse;
}

export async function updateSpeakingLessonProgress(
  sceneId: string,
  body: {
    phase?: LessonPhase;
    completed_patterns?: string[];
    practice_index?: number;
  }
): Promise<LessonProgress> {
  const res = await authFetch(`/v1/scenes/${sceneId}/speaking-lesson/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return (await jsonOrThrow(res)) as LessonProgress;
}

