import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { getAIUsageStatus, type AIUsageStatus } from '../../api/aiUsage';
import {
  BACKLOG_THRESHOLD,
  DEFAULT_WARMUP_LIMIT,
  EXTENDED_REVIEW_LIMIT,
} from '../../data/spokenSrsQueue';

import {
  getCombinedChallengeState,
  getSpokenSrsSummary,
  markCombinedChallengeStarted,
  type CombinedChallengeState,
  type SpokenSrsItem,
} from '../../data/spokenSrs';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export interface DefaultHeroConfig {
  title?: string;
  description?: string;
  pathBadge?: string;
  minutes: number;
  ctaText: string;
  progressPercent: number;
}

interface UseHomeAutopilotParams {
  rtl: boolean;
  defaultHero: DefaultHeroConfig;
  onContinueDefault: () => void;
  onStartCombinedChallenge: (challenge: CombinedChallengeState) => void;
}

export function useHomeAutopilot({
  rtl,
  defaultHero,
  onContinueDefault,
  onStartCombinedChallenge,
}: UseHomeAutopilotParams) {
  const [dueItems, setDueItems] = useState<SpokenSrsItem[]>([]);
  const [dueTotalCount, setDueTotalCount] = useState(0);
  const [challenge, setChallenge] = useState<CombinedChallengeState | null>(null);
  const [aiUsage, setAiUsage] = useState<AIUsageStatus | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewItems, setReviewItems] = useState<SpokenSrsItem[]>([]);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const load = useCallback(() => {
    let active = true;
    Promise.all([
      getSpokenSrsSummary(EXTENDED_REVIEW_LIMIT).catch(() => ({
        dueItems: [],
        dueTotalCount: 0,
        weakDueCount: 0,
        totalCount: 0,
        nextDueDays: null,
      })),
      getCombinedChallengeState().catch(() => null),
      getAIUsageStatus().catch(() => null),
    ]).then(([srs, ch, usage]) => {
      if (!active) return;
      setDueItems(srs.dueItems);
      setDueTotalCount(srs.dueTotalCount);
      setChallenge(ch);
      setAiUsage(usage);
    });
    return () => {
      active = false;
    };
  }, [refreshNonce]);

  useFocusEffect(load);

  const canUseAi = !aiUsage
    ? true
    : aiUsage.has_active_subscription
      ? aiUsage.remaining_tokens + aiUsage.credit_balance > 0
      : aiUsage.free_trial_available;

  const isChallengeMode = Boolean(challenge?.ready && canUseAi);
  const isWarmupMode = !isChallengeMode && dueItems.length > 0;

  let heroTitle = defaultHero.title;
  let heroDescription = defaultHero.description;
  let heroPathBadge = defaultHero.pathBadge;
  let heroMinutes = defaultHero.minutes;
  let heroCtaText = defaultHero.ctaText;
  let heroProgressPercent = defaultHero.progressPercent;

  if (isChallengeMode) {
    heroPathBadge = rtl ? 'تثبیت ۳ درس اخیر' : '3-lesson consolidation';
    heroTitle = rtl ? 'مکالمه ۲ دقیقه‌ای با هوش مصنوعی' : '2-Minute AI Conversation';
    heroDescription = rtl
      ? 'ساختارهای ۳ درس قبلی را در یک گفتگوی واقعی به کار ببر تا از یادت نرود.'
      : 'Use your last 3 lessons in a real conversation so they stick.';
    heroMinutes = 2;
    heroProgressPercent = 0;
    heroCtaText = rtl ? 'شروع مکالمه ۲ دقیقه‌ای' : 'Start 2-min chat';
  } else if (isWarmupMode) {
    const pickCount = dueTotalCount > BACKLOG_THRESHOLD ? EXTENDED_REVIEW_LIMIT : DEFAULT_WARMUP_LIMIT;
    const shownCount = Math.min(dueItems.length, pickCount);
    heroPathBadge = dueTotalCount > BACKLOG_THRESHOLD
      ? (rtl
          ? `مرور ${toFa(shownCount)} جمله اولویت‌دار (از ${toFa(dueTotalCount)}) + درس امروز`
          : `${shownCount} priority lines (of ${dueTotalCount}) + today's lesson`)
      : (rtl
          ? `مرور سریع ${toFa(shownCount)} جمله + درس امروز`
          : `${shownCount}-line warmup + today's lesson`);
    heroCtaText = rtl ? 'شروع تمرین امروز' : "Start today's practice";
  }

  const onPrimaryPress = useCallback(async () => {
    if (isChallengeMode && challenge) {
      await markCombinedChallengeStarted().catch(() => {});
      setRefreshNonce((n) => n + 1);
      onStartCombinedChallenge(challenge);
      return;
    }
    if (isWarmupMode) {
      const pickCount = dueTotalCount > BACKLOG_THRESHOLD ? EXTENDED_REVIEW_LIMIT : DEFAULT_WARMUP_LIMIT;
      setReviewItems(dueItems.slice(0, pickCount));
      setReviewOpen(true);
      return;
    }
    onContinueDefault();
  }, [challenge, dueItems, dueTotalCount, isChallengeMode, isWarmupMode, onContinueDefault, onStartCombinedChallenge]);

  const closeReview = useCallback(() => {
    setReviewOpen(false);
    setRefreshNonce((n) => n + 1);
  }, []);

  const completeWarmupAndContinue = useCallback(() => {
    setReviewOpen(false);
    setRefreshNonce((n) => n + 1);
    onContinueDefault();
  }, [onContinueDefault]);

  return {
    heroTitle,
    heroDescription,
    heroPathBadge,
    heroMinutes,
    heroCtaText,
    heroProgressPercent,
    onPrimaryPress,
    reviewOpen,
    reviewItems,
    closeReview,
    completeWarmupAndContinue,
  };
}

