import { useCallback, useEffect, useRef, useState } from 'react';
import { getAIUsageStatus, type AIUsageStatus } from '../../../api/aiUsage';
import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import {
  enrollLessonIntoSpokenSrs,
  getCombinedChallengeState,
  markCombinedChallengeStarted,
  type CombinedChallengeState,
} from '../../../data/spokenSrs';
import { extractGrammarQuestions } from './extractGrammarQuestions';

interface Params {
  sceneId?: string;
  sceneTitle?: string;
  selectedLines: DialogueItem[];
  allDialogueItems: DialogueItem[];
  grammarNote?: GrammarNote;
  onStartCombinedChallenge?: (challenge: CombinedChallengeState) => void;
  onOpenPaywall?: () => void;
  onOpenTokenTopup?: () => void;
}

export function useSummaryRetention({
  sceneId, sceneTitle, selectedLines, allDialogueItems, grammarNote,
  onStartCombinedChallenge, onOpenPaywall, onOpenTokenTopup,
}: Params) {
  const [enrolled, setEnrolled] = useState(false);
  const [challenge, setChallenge] = useState<CombinedChallengeState | null>(null);
  const [aiUsage, setAiUsage] = useState<AIUsageStatus | null>(null);
  const enrolledRef = useRef(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (sceneId && selectedLines.length > 0 && !enrolledRef.current) {
        enrolledRef.current = true;
        const questions = extractGrammarQuestions(
          selectedLines,
          allDialogueItems,
          sceneTitle,
          grammarNote
        );
        await enrollLessonIntoSpokenSrs({
          sceneId,
          sceneTitle: sceneTitle || 'Lesson',
          grammarTopic: grammarNote?.topic,
          lines: selectedLines,
          questions,
        }).catch(() => {});
        if (active) setEnrolled(true);
      }

      const [ch, usage] = await Promise.all([
        getCombinedChallengeState().catch(() => null),
        getAIUsageStatus().catch(() => null),
      ]);
      if (!active) return;
      if (ch) setChallenge(ch);
      if (usage) setAiUsage(usage);
    };
    run();
    return () => { active = false; };
  }, [sceneId, sceneTitle, selectedLines, allDialogueItems, grammarNote]);

  const handleStartChallenge = useCallback(async () => {
    if (!challenge?.ready) return;
    if (aiUsage) {
      const canFree = !aiUsage.has_active_subscription && aiUsage.free_trial_available;
      const canPaid =
        aiUsage.has_active_subscription &&
        aiUsage.remaining_tokens + aiUsage.credit_balance > 0;
      if (!aiUsage.has_active_subscription && !canFree) {
        onOpenPaywall?.();
        return;
      }
      if (aiUsage.has_active_subscription && !canPaid) {
        onOpenTokenTopup?.();
        return;
      }
    }
    await markCombinedChallengeStarted().catch(() => {});
    onStartCombinedChallenge?.(challenge);
  }, [challenge, aiUsage, onOpenPaywall, onOpenTokenTopup, onStartCombinedChallenge]);

  return { enrolled, challenge, aiUsage, handleStartChallenge };
}

export function getAiQuotaLabel(aiUsage: AIUsageStatus | null, rtl: boolean): string | null {
  if (!aiUsage) return null;
  if (!aiUsage.has_active_subscription) {
    return aiUsage.free_trial_available
      ? (rtl ? '۱ مکالمه رایگان' : '1 free trial')
      : (rtl ? 'نیاز به اشتراک' : 'Premium required');
  }
  const avail = aiUsage.remaining_tokens + aiUsage.credit_balance;
  if (avail <= 0) return rtl ? 'سهمیه امروز پر شد' : 'Daily limit reached';
  const approx = aiUsage.approx_remaining_conversations ?? Math.max(1, Math.floor(avail / 6000));
  const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  return rtl ? `سهمیه امروز: ~${toFa(approx)} مکالمه` : `Today: ~${approx} chats left`;
}

