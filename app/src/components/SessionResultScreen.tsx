import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowRight, RotateCcw, Zap } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { FONT_FAMILY } from '../theme/typography';
import { ProgressRing } from './ProgressRing';
import { GradientFill } from './GradientFill';
import { useLanguage } from '../data/i18n';
import type { EvaluationResult } from '../api/shadowing';
import { ScoredDialogueText } from '../screens/SceneScreen/shadowing/ScoredDialogueText';

/** رنگِ حلقه/تیترِ نتیجه بر اساس بازه‌ی نمره‌ی واقعی — نه یک متنِ ثابتِ
 * «عالی بود» برای هر نمره‌ای، حتی وقتی نمره ۴۱ از ۱۰۰ است. */
const scoreTier = (score: number): { color: string; titleKey: string; subKey: string } => {
  if (score >= 80) return { color: COLORS.success, titleKey: 'greatJobTitle', subKey: 'greatJobSub' };
  if (score >= 50) return { color: COLORS.warning, titleKey: 'goodJobTitle', subKey: 'goodJobSub' };
  return { color: COLORS.error, titleKey: 'needsPracticeTitle', subKey: 'needsPracticeSub' };
};

export interface SessionResultLine {
  dialogue: string;
  translation: string;
  evaluation: EvaluationResult;
}

interface SessionResultScreenProps {
  score: number;
  pronunciation: number;
  fluency: number;
  rhythm: number;
  /** هر جمله‌ای که واقعاً ضبط و نمره‌دهی شده — تحلیلِ کلمه‌به‌کلمه‌ی هرکدام
   * مستقیماً از EvaluationResultِ همان جمله می‌آید (خروجیِ واقعیِ
   * /v1/shadowing/evaluate روی صدای خودِ کاربر)، نه یک لیستِ واژگانِ ثابت. */
  lines: SessionResultLine[];
  hasRecordings?: boolean;
  onPracticeAgain: () => void;
  onFinishLesson: () => void;
}

export function SessionResultScreen({
  score,
  pronunciation,
  fluency,
  rhythm,
  lines,
  hasRecordings = true,
  onPracticeAgain,
  onFinishLesson,
}: SessionResultScreenProps) {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const row = rtl && styles.rowReverse;
  const tier = scoreTier(score);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.badge, row]}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>{t('sessionResultBadge')}</Text>
        </View>
        <Text style={styles.title}>
          {hasRecordings
            ? t(tier.titleKey)
            : rtl
            ? 'مرور دیالوگ‌ها انجام شد'
            : 'Dialogue Review Complete'}
        </Text>
        <Text style={styles.sub}>
          {hasRecordings
            ? t(tier.subKey)
            : rtl
            ? 'در این جلسه صدایی ضبط نکردید؛ برای دریافت نمره تلفظ می‌توانید دوباره با میکروفون تمرین کنید.'
            : 'No voice was recorded in this session, so no pronunciation score was given.'}
        </Text>

        {hasRecordings ? (
          <View style={styles.heroScoreCard}>
            <View style={styles.ringWrapper}>
              <ProgressRing percent={score} size={136} strokeWidth={11} color={tier.color}>
                <Text style={styles.ringScore}>{score}%</Text>
                <Text style={styles.ringOutOf}>{rtl ? 'نمره کل' : 'Total'}</Text>
              </ProgressRing>
            </View>

            <View style={[styles.statsStrip, row]}>
              <View style={styles.statStripCell}>
                <Text style={styles.statValue}>{pronunciation}%</Text>
                <Text style={styles.statLabel}>{t('pronunciation')}</Text>
              </View>
              <View style={styles.statStripDivider} />
              <View style={styles.statStripCell}>
                <Text style={styles.statValue}>{fluency}%</Text>
                <Text style={styles.statLabel}>{t('fluency')}</Text>
              </View>
              <View style={styles.statStripDivider} />
              <View style={styles.statStripCell}>
                <Text style={styles.statValue}>{rhythm}%</Text>
                <Text style={styles.statLabel}>{t('rhythm')}</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.noRecordCard}>
            <Text style={styles.noRecordTitle}>
              {rtl ? '🎧 حالت گوش‌دادن و تکرار آزاد (بدون ضبط)' : '🎧 Listen & Speak-Along Mode (No Recording)'}
            </Text>
            <Text style={styles.noRecordDesc}>
              {rtl
                ? 'نمره فقط زمانی نمایش داده می‌شود که صدای خودتان را ضبط و ارسال کرده باشید.'
                : 'Scores are only calculated when you record and submit your voice.'}
            </Text>
          </View>
        )}

        {lines.length > 0 && (
          <View style={[styles.cardTitleRow, row]}>
            <Zap size={16} color={COLORS.primary} />
            <Text style={styles.cardTitle}>{t('sentenceAnalysis')}</Text>
          </View>
        )}
        {lines.map(({ dialogue, translation, evaluation }, idx) => (
          <View key={idx} style={styles.card}>
            {evaluation.words?.length ? (
              <ScoredDialogueText words={evaluation.words} />
            ) : (
              <Text style={styles.plainSentence}>{dialogue}</Text>
            )}
            <Text style={[styles.translation, rtl && styles.textRight]}>{translation}</Text>
            {!!evaluation.transcript && (
              <Text style={styles.transcriptText}>
                {t('weHeard')} «{evaluation.transcript}»
              </Text>
            )}
            {evaluation.is_estimated && (
              <Text style={styles.estimatedNote}>{t('scoreEstimatedNote')}</Text>
            )}
          </View>
        ))}

        {!!lines.length && (
          <View style={[styles.legendRow, row]}>
            <View style={[styles.legendItem, row]}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.error }]} />
              <Text style={styles.legendText}>{t('wordNeedsPractice')}</Text>
            </View>
            <View style={[styles.legendItem, row]}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
              <Text style={styles.legendText}>{t('wordGood')}</Text>
            </View>
            <View style={[styles.legendItem, row]}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.tertiary }]} />
              <Text style={styles.legendText}>{t('wordExcellent')}</Text>
            </View>
          </View>
        )}

        <View style={[styles.actionsRow, row]}>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onPracticeAgain}>
            <RotateCcw size={18} color={COLORS.text} />
            <Text style={styles.secondaryBtnText}>{t('practiceAgain')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.primaryBtn} onPress={onFinishLesson}>
            <GradientFill from="#FF4D15" to="#FF7043" horizontal />
            <Text style={styles.primaryBtnText}>{t('finishLesson')}</Text>
            <ArrowRight size={18} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  bottomSpace: { height: 40 },
  container: {
    flex: 1,
    backgroundColor: '#F9F7F4',
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 48,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#E9F7F1',
    marginBottom: 10,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#0E7C5B' },
  badgeText: { color: '#0E7C5B', fontFamily: FONT_FAMILY.bold, fontSize: 11.5 },
  title: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 24,
    textAlign: 'center',
  },
  sub: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  heroScoreCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 20,
    marginBottom: 20,
    shadowColor: '#181615',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  ringWrapper: {
    alignItems: 'center',
    marginBottom: 18,
  },
  ringScore: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 32,
  },
  ringOutOf: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F4F0EA',
  },
  statStripCell: {
    flex: 1,
    alignItems: 'center',
  },
  statStripDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#EFECE6',
  },
  statValue: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 18,
  },
  statLabel: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    marginTop: 3,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    marginBottom: 14,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  cardTitle: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
  },
  plainSentence: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
    marginBottom: 8,
  },
  translation: {
    color: COLORS.textSecondary,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    marginTop: 8,
  },
  transcriptText: {
    color: COLORS.muted,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 6,
  },
  estimatedNote: {
    color: COLORS.muted,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    marginTop: 6,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    borderTopWidth: 1,
    borderTopColor: '#ECE8E0',
    paddingTop: 14,
    marginBottom: 18,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: COLORS.textSecondary,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EFECE6',
    backgroundColor: COLORS.white,
  },
  secondaryBtnText: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14.5,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#FF4D15',
    elevation: 6,
    shadowColor: '#FF4D15',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  primaryBtnText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
  },
  noRecordCard: {
    width: '100%',
    backgroundColor: '#FAF9F6',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EAE6DF',
    padding: 18,
    marginVertical: 18,
    alignItems: 'center',
    gap: 8,
  },
  noRecordTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: COLORS.text,
    textAlign: 'center',
  },
  noRecordDesc: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
