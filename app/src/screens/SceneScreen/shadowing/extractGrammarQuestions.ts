import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import { buildSentenceQuestion } from './buildSentenceQuestion';
import { normalizeTokens } from './matchSemanticIntent';
import { GRAMMAR_FAMILIES, type GrammarFamily } from './grammarTemplates';

export interface StageThreeQuestion {
  questionEn: string;
  questionFa: string;
  hintFa?: string;
  speechTextEn: string;
  structureBadge?: string;
  requiredAnyTokens?: string[];
  acceptableAnswers: string[];
  fallbackSentence: string;
  fallbackMeaning: string;
  promptIndex?: number;
  audioUrl?: string;
}

function detectFamily(lineText: string, topic?: string): GrammarFamily | undefined {
  return (
    GRAMMAR_FAMILIES.find((f) => f.re.test(lineText)) ||
    GRAMMAR_FAMILIES.find((f) => !!topic && f.re.test(topic))
  );
}

/**
 * استخراج سوالات مرحله سوم مستقیماً از ساختار جملات منتخب درس.
 * اگر جمله دارای ساختار گرامری مشخصی باشد، کاربر باید آن را در یک موقعیت جدید به کار ببرد.
 */
export function extractGrammarQuestions(
  selectedLines: DialogueItem[],
  allDialogueItems: DialogueItem[],
  sceneTitle?: string,
  grammarNote?: GrammarNote
): StageThreeQuestion[] {
  const sourceLines = selectedLines.slice(0, 3);
  return sourceLines.map((line, idx) => {
    const family = detectFamily(line.dialogue || '', grammarNote?.topic);
    if (family) {
      const prompt = family.prompts[idx % family.prompts.length];
      return {
        questionEn: prompt.en,
        questionFa: prompt.fa,
        hintFa: prompt.hintFa,
        speechTextEn: prompt.en,
        structureBadge: family.badge,
        requiredAnyTokens: family.requiredAnyTokens,
        acceptableAnswers: [line.dialogue].filter(Boolean),
        fallbackSentence: line.dialogue,
        fallbackMeaning: line.translation || prompt.fa,
      };
    }

    const q = buildSentenceQuestion(line, allDialogueItems, sceneTitle);
    return {
      questionEn: q.questionEn,
      questionFa: q.questionFa,
      hintFa: q.answerHintFa,
      speechTextEn: q.speechTextEn,
      acceptableAnswers: [line.dialogue].filter(Boolean),
      fallbackSentence: line.dialogue,
      fallbackMeaning: line.translation || q.questionFa,
    };
  });
}

export function evaluateStructureAnswer(
  q: StageThreeQuestion,
  evaluation: EvaluationResult
): boolean {
  if (evaluation.is_estimated) {
    return evaluation.overall_score >= 55;
  }
  const tokens = normalizeTokens(evaluation.transcript || '');
  if (tokens.length < 3) return false;
  if (q.structureBadge === 'am / is / are + -ing') {
    return tokens.some((t) => t.length >= 5 && t.endsWith('ing'));
  }
  const required = q.requiredAnyTokens || [];
  if (required.length === 0) return false;

  return required.some((req) => {
    const target = req.toLowerCase();
    if (target === 'used') {
      const idx = tokens.indexOf('used');
      return idx !== -1 && (tokens[idx + 1] === 'to' || tokens.includes('used'));
    }
    return tokens.includes(target);
  });
}
