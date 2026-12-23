import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, Check, Home, MessageCircle, RotateCcw, Volume2 } from 'lucide-react-native';

import type { DialogueItem, GrammarNote } from '../../../data/scenarios';
import type { CombinedChallengeState } from '../../../data/spokenSrs';
import { FONT_FAMILY } from '../../../theme/typography';
import { ttsStopThenSpeak } from '../sceneTts';
import type { StitchSessionStatsSummary } from './useStitchSessionStats';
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

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const StitchSessionSummaryCard: React.FC<StitchSessionSummaryCardProps> = ({
  rtl, sceneId, sceneTitle, selectedLines, allDialogueItems, grammarNote,
  stats, nextSceneTitle, onNextLesson, onBackHome, onRestart,
  onStartCombinedChallenge, onOpenPaywall, onOpenTokenTopup,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const NextArrow = rtl ? ArrowLeft : ArrowRight;
  const { enrolled, challenge, aiUsage, handleStartChallenge } = useSummaryRetention({
    sceneId, sceneTitle, selectedLines, allDialogueItems, grammarNote,
    onStartCombinedChallenge, onOpenPaywall, onOpenTokenTopup,
  });
  const quotaLabel = getAiQuotaLabel(aiUsage, rtl);
  const countLabel = rtl ? `${toFa(selectedLines.length)} جمله‌ی تمرین‌شده` : `${selectedLines.length} practiced lines`;
  const statusLabel =
    stats.leitnerCount > 0
      ? rtl ? `${toFa(stats.leitnerCount)} لغت در لایتنر` : `${stats.leitnerCount} saved`
      : rtl ? 'بدون خطا' : 'Clean run';

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.head, rtl ? styles.alignEnd : styles.alignStart]}>
          <View style={styles.checkBadge}>
            <Check size={24} color="#FFFFFF" strokeWidth={3} />
          </View>
          <Text style={[styles.title, ta]}>
            {rtl ? 'تمرین شادوینگ کامل شد!' : 'Shadowing Complete!'}
          </Text>
          {!!grammarNote?.topic && (
            <View style={styles.grammarPill}>
              <Text style={styles.grammarText}>{grammarNote.topic}</Text>
            </View>
          )}
        </View>

        <View style={styles.linesBlock}>
          <View style={[styles.linesHead, rr]}>
            <Text style={styles.linesCount}>{countLabel}</Text>
            <Text style={[styles.linesStatus, stats.leitnerCount > 0 && styles.warnText]}>{statusLabel}</Text>
          </View>

          {selectedLines.map((line, idx) => {
            const score = stats.lineScores[idx];
            return (
              <View key={`${idx}-${line.dialogue}`} style={[styles.lineRow, styles.hairline, rr]}>
                <Check size={15} color="#0E7C5B" strokeWidth={2.6} />
                <Text style={styles.lineText} numberOfLines={2}>{line.dialogue}</Text>
                {score !== undefined && (
                  <Text style={styles.lineScore}>{rtl ? `${toFa(score)}٪` : `${score}%`}</Text>
                )}
              </View>
            );
          })}
        </View>

        {(enrolled || challenge) && (
          <View style={[styles.statsCard, rr]}>
            {enrolled && (
              <View style={styles.statCol}>
                <Text style={[styles.statLabel, ta]}>{rtl ? 'ثبت در مرور گفتاری' : 'Spoken review'}</Text>
                <Text style={[styles.statVal, ta]}>
                  {rtl ? `${toFa(selectedLines.length)} جمله (روز ۱، ۳، ۷)` : `${selectedLines.length} lines (D1, 3, 7)`}
                </Text>
              </View>
            )}
            {enrolled && challenge && <View style={styles.vDivider} />}
            {challenge && (
              <TouchableOpacity style={styles.statCol} disabled={!challenge.ready} onPress={handleStartChallenge} activeOpacity={0.78}>
                <View style={[styles.aiLabelRow, rr]}>
                  {challenge.ready && <MessageCircle size={13} color="#B8320A" />}
                  <Text style={[styles.statLabel, challenge.ready && styles.warnText, ta]}>
                    {rtl ? 'چالش مکالمه با AI' : 'AI Challenge'}
                  </Text>
                </View>
                <Text style={[styles.statVal, ta]}>
                  {challenge.ready
                    ? quotaLabel || (rtl ? 'آماده شروع ←' : 'Ready →')
                    : rtl ? `${toFa(challenge.completedSinceLast)} از ۳ درس` : `${challenge.completedSinceLast} of 3 lessons`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {stats.weakWords.length > 0 && (
          <View style={styles.weakWrap}>
            <Text style={[styles.statLabel, ta]}>{rtl ? 'کلمه‌های نیازمند تمرین:' : 'Words to practice:'}</Text>
            <View style={[styles.weakRow, rr]}>
              {stats.weakWords.map((word) => (
                <TouchableOpacity key={word} style={[styles.weakChip, rr]} onPress={() => ttsStopThenSpeak(word)} activeOpacity={0.78}>
                  <Volume2 size={12} color="#B8320A" />
                  <Text style={styles.weakChipText}>{word}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {onNextLesson ? (
          <TouchableOpacity style={[styles.primaryBtn, rr]} onPress={onNextLesson} activeOpacity={0.86}>
            <Text style={styles.primaryText} numberOfLines={1}>
              {nextSceneTitle ? (rtl ? `درس بعدی: ${nextSceneTitle}` : `Next: ${nextSceneTitle}`) : rtl ? 'درس بعدی' : 'Next lesson'}
            </Text>
            <NextArrow size={17} color="#181615" strokeWidth={2.4} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.primaryBtn} onPress={onBackHome} activeOpacity={0.86}>
            <Text style={styles.primaryText}>{rtl ? 'بازگشت به خانه' : 'Back to Home'}</Text>
          </TouchableOpacity>
        )}

        <View style={[styles.secondaryRow, rr]}>
          <TouchableOpacity style={[styles.secondaryBtn, rr]} onPress={onRestart} activeOpacity={0.82}>
            <RotateCcw size={15} color="#181615" strokeWidth={2.1} />
            <Text style={styles.secondaryText}>{rtl ? 'تمرین دوباره' : 'Retry'}</Text>
          </TouchableOpacity>
          {!!onNextLesson && (
            <TouchableOpacity style={[styles.secondaryBtn, rr]} onPress={onBackHome} activeOpacity={0.82}>
              <Home size={15} color="#181615" strokeWidth={2.1} />
              <Text style={styles.secondaryText}>{rtl ? 'بازگشت به خانه' : 'Home'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  root: { flex: 1, backgroundColor: '#FAF8F5' },
  scroll: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 24, gap: 22 },
  head: { gap: 12 },
  checkBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#0E7C5B', alignItems: 'center', justifyContent: 'center', borderWidth: 8, borderColor: '#E7F0EE' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 25, color: '#181615' },
  grammarPill: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  grammarText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  linesBlock: { gap: 0 },
  linesHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 },
  linesCount: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  linesStatus: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#0E7C5B' },
  warnText: { color: '#B8320A' },
  hairline: { borderTopWidth: 1, borderTopColor: '#ECE7DF' },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  lineText: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 15, lineHeight: 22, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  lineScore: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#0E7C5B' },
  statsCard: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingVertical: 16, paddingHorizontal: 14 },
  statCol: { flex: 1, gap: 5, paddingHorizontal: 6 },
  vDivider: { width: 1, backgroundColor: '#ECE7DF', marginVertical: 2 },
  aiLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  statVal: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
  weakWrap: { gap: 8 },
  weakRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  weakChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  weakChipText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  footer: { backgroundColor: '#FAF8F5', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 16, gap: 10, borderTopWidth: 1, borderTopColor: '#EFECE6' },
  primaryBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615', flexShrink: 1 },
  secondaryRow: { flexDirection: 'row', gap: 10 },
  secondaryBtn: { flex: 1, height: 48, borderRadius: 999, backgroundColor: '#EFECE6', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  secondaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
});
