import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CalendarClock, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react-native';

import { getAIUsageStatus, type AIUsageStatus } from '../../../api/aiUsage';
import {
  getCombinedChallengeState,
  getSpokenSrsSummary,
  markCombinedChallengeStarted,
  type CombinedChallengeState,
  type SpokenSrsItem,
} from '../../../data/spokenSrs';
import { FONT_FAMILY } from '../../../theme/typography';
import { getAiQuotaLabel } from '../shadowing/useSummaryRetention';

interface SpokenRetentionBannerProps {
  rtl: boolean;
  refreshKey?: number;
  onStartReview: (items: SpokenSrsItem[]) => void;
  onStartCombinedChallenge: (challenge: CombinedChallengeState) => void;
  onOpenPaywall: () => void;
  onOpenTokenTopup: () => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const SpokenRetentionBanner: React.FC<SpokenRetentionBannerProps> = ({
  rtl, refreshKey = 0, onStartReview, onStartCombinedChallenge,
  onOpenPaywall, onOpenTokenTopup,
}) => {
  const [dueItems, setDueItems] = useState<SpokenSrsItem[]>([]);
  const [challenge, setChallenge] = useState<CombinedChallengeState | null>(null);
  const [aiUsage, setAiUsage] = useState<AIUsageStatus | null>(null);

  const load = useCallback(async () => {
    const [srs, ch, usage] = await Promise.all([
      getSpokenSrsSummary(6).catch(() => ({ dueItems: [], totalCount: 0, nextDueDays: null })),
      getCombinedChallengeState().catch(() => null),
      getAIUsageStatus().catch(() => null),
    ]);
    setDueItems(srs.dueItems);
    setChallenge(ch);
    setAiUsage(usage);
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const handleChallengePress = async () => {
    if (!challenge?.ready) return;
    if (aiUsage) {
      const canFree = !aiUsage.has_active_subscription && aiUsage.free_trial_available;
      const canPaid =
        aiUsage.has_active_subscription &&
        aiUsage.remaining_tokens + aiUsage.credit_balance > 0;
      if (!aiUsage.has_active_subscription && !canFree) { onOpenPaywall(); return; }
      if (aiUsage.has_active_subscription && !canPaid) { onOpenTokenTopup(); return; }
    }
    await markCombinedChallengeStarted().catch(() => {});
    onStartCombinedChallenge(challenge);
  };

  if (dueItems.length === 0 && !challenge?.ready) return null;

  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const quotaLabel = getAiQuotaLabel(aiUsage, rtl);

  return (
    <View style={styles.wrap}>
      {dueItems.length > 0 && (
        <TouchableOpacity
          style={[styles.reviewBanner, rtl && styles.rowReverse]}
          activeOpacity={0.84}
          onPress={() => onStartReview(dueItems)}
        >
          <View style={styles.reviewIcon}>
            <CalendarClock size={18} color="#047857" />
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.reviewTitle, rtl && styles.textRight]}>
              {rtl
                ? `مرور گفتاری امروز · ${toFa(dueItems.length)} جمله`
                : `Today's Spoken Review · ${dueItems.length} lines`}
            </Text>
            <Text style={[styles.reviewSub, rtl && styles.textRight]}>
              {rtl ? 'با فاصله روز ۱ ← ۳ ← ۷ صوتی تمرین کن' : 'Quick voice recall (Day 1 → 3 → 7)'}
            </Text>
          </View>
          <Chevron size={17} color="#047857" />
        </TouchableOpacity>
      )}

      {challenge?.ready && (
        <TouchableOpacity
          style={[styles.challengeBanner, rtl && styles.rowReverse]}
          activeOpacity={0.84}
          onPress={handleChallengePress}
        >
          <View style={styles.challengeIcon}>
            <MessageCircle size={18} color="#C2410C" />
          </View>
          <View style={styles.textCol}>
            <Text style={[styles.challengeTitle, rtl && styles.textRight]}>
              {rtl ? 'چالش مکالمه ترکیبی ۳ درس آماده است' : '3-Lesson AI Challenge Ready'}
            </Text>
            <Text style={[styles.challengeSub, rtl && styles.textRight]}>
              {quotaLabel
                ? (rtl ? `۲ دقیقه مکالمه · ${quotaLabel}` : `2-min chat · ${quotaLabel}`)
                : (rtl ? '۲ دقیقه مکالمه با ساختارهای ۳ درس اخیر' : '2-min chat mixing your last 3 lessons')}
            </Text>
          </View>
          <Chevron size={17} color="#C2410C" />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 8, marginBottom: 14 },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textCol: { flex: 1, gap: 2 },
  reviewBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 11,
    backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0',
    borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11,
  },
  reviewIcon: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: '#D1FAE5',
    alignItems: 'center', justifyContent: 'center',
  },
  reviewTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#065F46' },
  reviewSub: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#047857' },
  challengeBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 11,
    backgroundColor: '#FFF5F0', borderWidth: 1, borderColor: '#FDBA9C',
    borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11,
  },
  challengeIcon: {
    width: 36, height: 36, borderRadius: 12, backgroundColor: '#FFEDD5',
    alignItems: 'center', justifyContent: 'center',
  },
  challengeTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#9A3412' },
  challengeSub: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#C2410C' },
});

