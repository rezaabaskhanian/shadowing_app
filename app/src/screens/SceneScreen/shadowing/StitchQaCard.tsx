import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookmarkPlus, Check, Gauge, RotateCcw, Volume2, XCircle } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { StageThreeQuestion } from './extractGrammarQuestions';
import type { SpeakingTier } from './b1ExtendedQa';
import { StitchQaB1Cue, StitchQaUpgradeBox } from './StitchQaB1Cue';
import { stitchStyles } from './StitchShadowingStyles';

interface StitchQaCardProps {
  rtl: boolean;
  question?: StageThreeQuestion;
  showHint: boolean;
  tier?: SpeakingTier;
  transcript?: string;
  checking: boolean;
  qaPassed: boolean | null;
  feedbackFa?: string | null;
  nativeUpgrade?: string | null;
  playbackRate: number;
  onToggleSpeed: () => void;
  onReplayQuestion: () => void;
  onRetry: () => void;
  onContinue: () => void;
}

export const StitchQaCard: React.FC<StitchQaCardProps> = ({
  rtl, question, showHint, tier = 'basic', transcript, checking, qaPassed,
  feedbackFa, nativeUpgrade, playbackRate, onToggleSpeed, onReplayQuestion, onRetry, onContinue,
}) => {
  if (!question) return null;

  return (
    <View
      style={[
        stitchStyles.card,
        qaPassed === true && stitchStyles.cardPass,
        qaPassed === false && stitchStyles.cardFail,
      ]}
    >
      <View style={stitchStyles.cardTopRow}>
        <TouchableOpacity
          style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}
          onPress={onToggleSpeed}
          activeOpacity={0.8}
        >
          <Gauge size={14} color="#3F3B37" />
          <Text style={stitchStyles.softPillText}>{`${Number(playbackRate.toFixed(2))}x`}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}
          onPress={onReplayQuestion}
          activeOpacity={0.8}
        >
          <Volume2 size={15} color="#181615" />
          <Text style={stitchStyles.softPillText}>{rtl ? 'پخش سوال' : 'Play question'}</Text>
        </TouchableOpacity>
      </View>

      <View style={stitchStyles.cardCenter}>
        {!!question.structureBadge && (
          <View style={stitchStyles.structurePill}>
            <Text style={stitchStyles.structurePillText}>
              {rtl ? `با ساختار: ${question.structureBadge}` : `Use: ${question.structureBadge}`}
            </Text>
          </View>
        )}

        <Text style={styles.questionEn}>{question.questionEn}</Text>
        <Text style={[styles.questionFa, rtl && stitchStyles.textRight]}>
          {question.questionFa}
        </Text>
        {tier !== 'basic' && qaPassed === null && <StitchQaB1Cue rtl={rtl} tier={tier} />}

        {showHint && !!question.hintFa && qaPassed === null && (
          <View style={styles.hintBox}>
            <Text style={styles.hintText}>
              {rtl ? `راهنما: ${question.hintFa}` : `Hint: ${question.hintFa}`}
            </Text>
          </View>
        )}

        {checking && (
          <View style={stitchStyles.scoringPill}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={stitchStyles.scoringText}>
              {rtl ? 'در حال بررسی پاسخ...' : 'Checking answer...'}
            </Text>
          </View>
        )}

        {qaPassed === true && (
          <View style={[styles.feedbackBox, styles.revealPass]}>
            <View style={[styles.outcomeRow, rtl && stitchStyles.rowReverse]}>
              <Check size={18} color="#0E7C5B" strokeWidth={2.8} />
              <Text style={[styles.outcomeTitle, stitchStyles.textPass]}>
                {rtl ? 'عالی! منظورت رو کامل رسوندی' : 'Great! Meaning conveyed'}
              </Text>
            </View>
            {!!transcript && (
              <Text style={[styles.spokenSentence, stitchStyles.textPass]}>
                {transcript}
              </Text>
            )}
            {!!nativeUpgrade && (
              <StitchQaUpgradeBox
                rtl={rtl}
                nativeUpgrade={nativeUpgrade}
                tier={tier}
                onContinue={onContinue}
              />
            )}
          </View>
        )}

        {qaPassed === false && (
          <View style={[styles.feedbackBox, styles.revealFail]}>
            <View style={[styles.outcomeRow, rtl && stitchStyles.rowReverse]}>
              <XCircle size={17} color="#DC2626" />
              <Text style={[styles.outcomeTitle, stitchStyles.textFail]}>
                {rtl ? 'نیاز به مرور دارد' : 'Needs review'}
              </Text>
              <View style={[styles.leitnerTag, rtl && stitchStyles.rowReverse]}>
                <BookmarkPlus size={13} color="#DC2626" />
                <Text style={styles.leitnerTagText}>{rtl ? 'رفت به لایتنر' : 'To Leitner'}</Text>
              </View>
            </View>

            {!!feedbackFa ? (
              <Text style={styles.reminderText}>{feedbackFa}</Text>
            ) : !!question.structureBadge ? (
              <Text style={styles.reminderText}>
                {rtl
                  ? `سعی کن از «${question.structureBadge}» در جوابت استفاده کنی.`
                  : `Try using "${question.structureBadge}" in your answer.`}
              </Text>
            ) : null}

            {!!question.fallbackSentence && (
              <Text style={[styles.spokenSentence, stitchStyles.textFail]}>
                {question.fallbackSentence}
              </Text>
            )}

            <View style={[stitchStyles.retryActionsRow, rtl && stitchStyles.rowReverse]}>
              <TouchableOpacity style={stitchStyles.retryBtn} onPress={onRetry} activeOpacity={0.85}>
                <RotateCcw size={14} color="#DC2626" />
                <Text style={stitchStyles.retryBtnText}>{rtl ? 'تلاش دوباره' : 'Retry'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.continueBtn} onPress={onContinue} activeOpacity={0.85}>
                <Text style={styles.continueBtnText}>{rtl ? 'ادامه' : 'Continue'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <View style={styles.bottomSpacer} />
    </View>
  );
};

const styles = StyleSheet.create({
  questionEn: {
    fontFamily: FONT_FAMILY.bold, fontSize: 25, lineHeight: 37,
    color: '#181615', textAlign: 'center', writingDirection: 'ltr',
  },
  questionFa: { fontFamily: FONT_FAMILY.medium, fontSize: 17.5, lineHeight: 27, color: '#4B5563', textAlign: 'center' },
  hintBox: { alignSelf: 'center', backgroundColor: '#FAF5EE', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 7 },
  hintText: { fontFamily: FONT_FAMILY.medium, fontSize: 14.5, color: '#78716C', textAlign: 'center' },
  feedbackBox: { alignSelf: 'stretch', borderRadius: 18, padding: 14, gap: 8, marginTop: 4, alignItems: 'center' },
  revealPass: { backgroundColor: '#DCFCE7' },
  revealFail: { backgroundColor: '#FEE2E2' },
  outcomeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  outcomeTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15 },
  leitnerTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#FECACA', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999,
  },
  leitnerTagText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#DC2626' },
  reminderText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#991B1B', textAlign: 'center' },
  spokenSentence: {
    fontFamily: FONT_FAMILY.bold, fontSize: 20, lineHeight: 30,
    textAlign: 'center', writingDirection: 'ltr',
  },
  continueBtn: { paddingHorizontal: 24, paddingVertical: 8, borderRadius: 999, backgroundColor: '#DC2626' },
  continueBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#FFFFFF' },
  bottomSpacer: { height: 6 },
});
