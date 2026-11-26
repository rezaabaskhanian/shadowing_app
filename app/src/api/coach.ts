import { authFetch, jsonOrThrow } from './client';

export type CoachActionType =
  | 'open_scene'
  | 'open_leitner'
  | 'open_curriculum'
  | 'open_custom_scene'
  | 'open_roleplay'
  | 'open_podcasts'
  | 'open_4000_words';

export interface CoachAction {
  type: CoachActionType;
  label: string;
  target_id?: string;
  prompt?: string;
}

export interface CoachUserContext {
  nickname?: string;
  level: string;
  learning_goal?: string;
  due_leitner_count: number;
  completed_dialogues: number;
  avg_score: number;
  weak_sentence?: string;
  next_scene_id?: string;
  next_scene_title?: string;
}

export interface CoachAdvice {
  reply_fa: string;
  actions: CoachAction[];
  context: CoachUserContext;
  source: 'ai' | 'smart_rule';
}

export async function getCoachBrief(): Promise<CoachAdvice> {
  const res = await authFetch('/v1/coach/brief');
  return jsonOrThrow(res);
}

export async function askCoach(message: string): Promise<CoachAdvice> {
  const res = await authFetch('/v1/coach/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  return jsonOrThrow(res);
}

