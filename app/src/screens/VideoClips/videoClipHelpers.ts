import type { EvaluationResult } from '../../api/shadowing';
import type { VideoClipLine } from '../../api/videoClips';

export type Step = 'watch' | 'quiz' | 'pick' | 'perform' | 'scoring' | 'result';
export type SubtitleMode = 'en' | 'fa' | 'off';
export type RecCommand = 'none' | 'start_record' | 'stop_record' | 'play_recording';
export type HideLevel = 0 | 50 | 70 | 100;

export const REC_LEAD_MS = 150;
export const REC_TAIL_MS = 450;
export const DEFAULT_MUTE_PADDING_MS = 250;

export interface LineRecording {
  filePath: string;
  mimeType?: string;
  duration: number;
}

export type LineScore = EvaluationResult | 'error' | 'missing';

export const LEVEL_LABEL_KEY: Record<string, string> = {
  starter: 'levelStarter',
  beginner: 'levelBeginner',
  intermediate: 'levelIntermediate',
  advanced: 'levelAdvanced',
  proficient: 'levelProficient',
};

export const OPTION_LETTERS_FA = ['الف', 'ب', 'ج', 'د', 'ه'];
export const OPTION_LETTERS_EN = ['A', 'B', 'C', 'D', 'E'];

export const scoreVerdictKey = (score: number) =>
  score >= 85
    ? 'videoClipVerdictGreat'
    : score >= 70
      ? 'videoClipVerdictGood'
      : score >= 50
        ? 'videoClipVerdictOk'
        : 'videoClipVerdictWork';

export const maskLine = (text: string, percent: number) => {
  const r = percent / 100;
  let k = 0;
  return text.replace(/[A-Za-z0-9'’-]+/g, (w) => {
    const hide = Math.floor((k + 1) * r) > Math.floor(k * r);
    k += 1;
    if (!hide) return w;
    return w.length === 1 ? '_' : w[0] + '_'.repeat(w.length - 1);
  });
};

export const lineAt = (lines: VideoClipLine[], ms: number) =>
  lines.findIndex((l) => ms >= l.start_ms && ms <= l.end_ms);

