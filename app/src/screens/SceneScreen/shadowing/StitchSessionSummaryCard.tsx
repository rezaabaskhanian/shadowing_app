import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowLeft, ArrowRight, Award, BookmarkPlus, CalendarClock,
  CheckCircle2, Home, MessageCircle, RotateCcw, Volume2,
} from 'lucide-react-native';

import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import type { CombinedChallengeState } from '../../../data/spokenSrs';
import { getWeeklySpeakingStats } from '../../../data/spokenVolume';
import { useCountUp } from '../../../hooks/useCountUp';
import { COLORS } from '../../../theme/colors';
import { ttsStopThenSpeak } from '../sceneTts';
import type { StitchSessionStatsSummary } from './useStitchSessionStats';
import { stitchStyles } from './StitchShadowingStyles';
import { summaryStyles as styles } from './StitchSummaryStyles';
import { getAiQuotaLabel, useSummaryRetention } from './useSummaryRetention';

interface StitchSessionSummaryCardProps {
  rtl: boolean;
  sceneId?: string;
  sceneTitle?: string;
  selectedLines: DialogueItem[];
  allDialogueItems: DialogueItem[];
  grammarNote?: GrammarNote;
  stats: StitchSessionStatsSummary;
  nextSceneTitle?: string;
  onNextLesson?: () => void;
  onBackHome: () => void;
  onRestart: () => void;
  onStartCombinedChallenge?: (challenge: CombinedChallengeState) => void;
  onOpenPaywall?: () => void;
  onOpenTokenTopup?: () => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const dotColor = (score?: number) =>
  score === undefined ? '#D6D3D1' : score >= 75 ? '#10B981' : score >= 50 ? '#F59E0B' : '#EF4444';

export const StitchSessionSummaryCard: React.FC<StitchSessionSummaryCardProps> = ({
  rtl, sceneId, sceneTitle, selectedLines, allDialogueItems, grammarNote,
  stats, nextSceneTitle, onNextLesson, onBackHome, onRestart,
  onStartCombinedChallenge, onOpenPaywall, onOpenTokenTopup,
}) => {
  const fmtPct = (v: number) => (rtl ? `${toFa(v)}٪` : `${v}%`);
  const NextArrow = rtl ? ArrowLeft : ArrowRight;

  const { enrolled, challenge, aiUsage, handleStartChallenge } = useSummaryRetention({
    sceneId, sceneTitle, selectedLines, allDialogueItems, grammarNote,
    onStartCombinedChallenge, onOpenPaywall, onOpenTokenTopup,
  });
  const [weekSentences, setWeekSentences] = useState(0);
  useEffect(() => {
    getWeeklySpeakingStats().then((s) => setWeekSentences(s.weekSentences)).catch(() => {});
  }, []);
  const animatedWeekSentences = useCountUp(weekSentences, 750);
  const quotaLabel = getAiQuotaLabel(aiUsage, rtl);

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <View style={styles.trophyCircle}><Award size={30} color={COLORS.primary} /></View>
        <Text style={styles.title}>{rtl ? 'تمرین شادویینگ کامل شد!' : 'Shadowing Complete!'}</Text>

        {weekSentences > 0 && (
          <View style={styles.progressChip}>
            <Text style={styles.progressChipText}>
              {rtl ? `این هفته ${toFa(animatedWeekSentences)} جمله با صدای بلند گفتی` : `${animatedWeekSentences} sentences spoken out loud this week`}
            </Text>
          </View>
        )}

        {stats.hasRealScores && (
          <View style={[styles.statsRow, rtl && stitchStyles.rowReverse]}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{fmtPct(stats.avgPronunciation)}</Text>
              <Text style={styles.statLabel}>{rtl ? 'میانگین تلفظ' : 'Pronunciation'}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{fmtPct(stats.avgFluency)}</Text>
              <Text style={styles.statLabel}>{rtl ? 'روانی و ریتم' : 'Fluency'}</Text>
            </View>
          </View>
        )}

        {!!grammarNote?.topic && (
          <View style={stitchStyles.structurePill}>
            <Text style={stitchStyles.structurePillText}>{grammarNote.topic}</Text>
          </View>
        )}

        <View style={styles.linesBox}>
          {selectedLines.map((line, idx) => {
            const score = stats.lineScores[idx];
            return (
              <View key={`${idx}-${line.dialogue}`} style={[styles.lineRow, rtl && stitchStyles.rowReverse]}>
                <View style={[styles.dot, { backgroundColor: dotColor(score) }]} />
                <Text style={styles.lineText} numberOfLines={2}>{line.dialogue}</Text>
                {score !== undefined && <Text style={styles.lineScore}>{fmtPct(score)}</Text>}
              </View>
            );
          })}
        </View>

        {enrolled && (
          <View style={[styles.srsPill, rtl && stitchStyles.rowReverse]}>
            <CalendarClock size={14} color="#047857" />
            <Text style={styles.srsText}>
              {rtl ? '۳ جمله برای مرور گفتاری (روز ۱ ← ۳ ← ۷) ثبت شد' : '3 lines scheduled for Day 1 → 3 → 7 spoken review'}
            </Text>
          </View>
        )}

        {challenge?.ready ? (
          <TouchableOpacity style={styles.challengeCard} onPress={handleStartChallenge} activeOpacity={0.86}>
            <View style={[styles.challengeTop, rtl && stitchStyles.rowReverse]}>
              <View style={[styles.challengeTitleRow, rtl && stitchStyles.rowReverse]}>
                <MessageCircle size={17} color="#C2410C" />
                <Text style={[styles.challengeTitle, rtl && stitchStyles.textRight]}>
                  {rtl ? 'چالش مکالمه ترکیبی ۳ درس' : '3-Lesson AI Challenge'}
                </Text>
              </View>
              {!!quotaLabel && (
                <View style={styles.quotaPill}>
                  <Text style={styles.quotaText}>{quotaLabel}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.challengeSub, rtl && stitchStyles.textRight]}>
              {rtl ? '۲ دقیقه مکالمه واقعی با ترکیب ساختارهای ۳ درس اخیر' : '2-min real chat mixing patterns from your last 3 lessons'}
            </Text>
          </TouchableOpacity>
        ) : challenge ? (
          <View style={styles.progressChip}>
            <Text style={styles.progressChipText}>
              {rtl
                ? `${toFa(challenge.completedSinceLast)} از ۳ درس تا چالش مکالمه ترکیبی با AI`
                : `${challenge.completedSinceLast}/3 lessons to unlock AI chat challenge`}
            </Text>
          </View>
        ) : null}

        {stats.weakWords.length > 0 && (
          <View style={styles.weakSection}>
            <Text style={[styles.weakTitle, rtl && stitchStyles.textRight]}>
              {rtl ? 'کلماتی که نیاز به تمرین دارند (برای شنیدن بزن)' : 'Words to practice (tap to hear)'}
            </Text>
            <View style={styles.weakChipsRow}>
              {stats.weakWords.map((word) => (
                <TouchableOpacity key={word} style={styles.weakChip} activeOpacity={0.8} onPress={() => ttsStopThenSpeak(word)}>
                  <Volume2 size={13} color="#B45309" />
                  <Text style={styles.weakChipText}>{word}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={[styles.leitnerBanner, rtl && stitchStyles.rowReverse]}>
          {stats.leitnerCount > 0 ? <BookmarkPlus size={16} color="#DC2626" /> : <CheckCircle2 size={16} color="#0E7C5B" />}
          <Text style={[styles.leitnerText, { color: stats.leitnerCount > 0 ? '#991B1B' : '#0E7C5B' }]}>
            {stats.leitnerCount > 0
              ? rtl ? `${toFa(stats.leitnerCount)} مورد برای مرور به لایتنر اضافه شد` : `${stats.leitnerCount} items added to Leitner`
              : rtl ? 'همه مراحل بدون خطا انجام شد!' : 'All stages completed cleanly!'}
          </Text>
        </View>

        {onNextLesson ? (
          <TouchableOpacity style={styles.primaryBtn} onPress={onNextLesson} activeOpacity={0.88}>
            <View style={[styles.primaryBtnRow, rtl && stitchStyles.rowReverse]}>
              <View style={styles.primaryTextCol}>
                <Text style={styles.primaryBtnText}>{rtl ? 'درس بعدی' : 'Next Lesson'}</Text>
                {!!nextSceneTitle && <Text style={styles.primarySubText} numberOfLines={1}>{nextSceneTitle}</Text>}
              </View>
              <NextArrow size={19} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.primaryBtn} onPress={onBackHome} activeOpacity={0.88}>
            <Text style={styles.primaryBtnText}>{rtl ? 'بازگشت به خانه' : 'Back to Home'}</Text>
          </TouchableOpacity>
        )}

        <View style={[styles.secondaryRow, rtl && stitchStyles.rowReverse]}>
          {!!onNextLesson && (
            <TouchableOpacity style={[styles.secondaryBtn, rtl && stitchStyles.rowReverse]} onPress={onBackHome} activeOpacity={0.82}>
              <Home size={15} color="#3F3B37" />
              <Text style={styles.secondaryBtnText}>{rtl ? 'بازگشت به خانه' : 'Home'}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.secondaryBtn, rtl && stitchStyles.rowReverse]} onPress={onRestart} activeOpacity={0.82}>
            <RotateCcw size={15} color="#3F3B37" />
            <Text style={styles.secondaryBtnText}>{rtl ? 'تمرین دوباره' : 'Practice Again'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};
