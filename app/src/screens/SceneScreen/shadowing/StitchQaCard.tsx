import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookmarkPlus, Check, Mic, RotateCcw, Volume2, XCircle } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { StageThreeQuestion } from './extractGrammarQuestions';
import type { SpeakingTier } from './b1ExtendedQa';
import { StitchQaB1Cue, StitchQaUpgradeBox } from './StitchQaB1Cue';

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
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const speedLabel = `${Number(playbackRate.toFixed(2))}x`;

  return (
    <View style={styles.wrap}>
      <View style={[styles.topRow, rr]}>
        <View style={[styles.statusPill, rr]}>
          <Mic size={13} color="#B8320A" strokeWidth={2.2} />
          <Text style={styles.statusText}>{rtl ? 'به سوال پاسخ بده' : 'Answer the question'}</Text>
        </View>
        <TouchableOpacity style={styles.speedPill} onPress={onToggleSpeed} activeOpacity={0.8}>
          <Text style={styles.speedText}>{speedLabel}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, qaPassed === true && styles.cardPass, qaPassed === false && styles.cardFail]}>
        <Text style={styles.questionEn}>{question.questionEn}</Text>
        <Text style={[styles.questionFa, ta]}>{question.questionFa}</Text>

        {!!question.structureBadge && (
          <View style={[styles.patternBar, rr]}>
            <Text style={styles.patternLabel}>{rtl ? 'با ساختار:' : 'Use:'}</Text>
            <Text style={styles.patternText}>{question.structureBadge}</Text>
          </View>
        )}

        {tier !== 'basic' && qaPassed === null && <StitchQaB1Cue rtl={rtl} tier={tier} />}

        {showHint && !!question.hintFa && qaPassed === null && (
          <View style={styles.hintBox}>
            <Text style={[styles.hintText, ta]}>{rtl ? `راهنما: ${question.hintFa}` : `Hint: ${question.hintFa}`}</Text>
          </View>
        )}

        {checking && (
          <View style={styles.scoringPill}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.statusText}>{rtl ? 'در حال بررسی پاسخ...' : 'Checking answer...'}</Text>
          </View>
        )}

        {qaPassed === true && (
          <View style={[styles.feedbackBox, styles.revealPass]}>
            <View style={[styles.outcomeRow, rr]}>
              <Check size={16} color="#0E7C5B" strokeWidth={2.8} />
              <Text style={styles.passText}>{rtl ? 'عالی! منظورت رو کامل رسوندی' : 'Great! Meaning conveyed'}</Text>
            </View>
            {!!transcript && <Text style={[styles.spokenSentence, styles.passText]}>{transcript}</Text>}
            {!!nativeUpgrade && <StitchQaUpgradeBox rtl={rtl} nativeUpgrade={nativeUpgrade} tier={tier} onContinue={onContinue} />}
          </View>
        )}

        {qaPassed === false && (
          <View style={[styles.feedbackBox, styles.revealFail]}>
            <View style={[styles.outcomeRow, rr]}>
              <XCircle size={16} color="#DC2626" />
              <Text style={styles.failText}>{rtl ? 'نیاز به مرور دارد' : 'Needs review'}</Text>
              <View style={[styles.leitnerTag, rr]}>
                <BookmarkPlus size={12} color="#DC2626" />
                <Text style={styles.leitnerText}>{rtl ? 'رفت به لایتنر' : 'To Leitner'}</Text>
              </View>
            </View>
            {!!feedbackFa ? (
              <Text style={styles.reminderText}>{feedbackFa}</Text>
            ) : !!question.structureBadge ? (
              <Text style={styles.reminderText}>
                {rtl ? `سعی کن از «${question.structureBadge}» در جوابت استفاده کنی.` : `Try using "${question.structureBadge}".`}
              </Text>
            ) : null}
            {!!question.fallbackSentence && <Text style={[styles.spokenSentence, styles.failText]}>{question.fallbackSentence}</Text>}
            <View style={[styles.retryRow, rr]}>
              <TouchableOpacity style={[styles.retryBtn, rr]} onPress={onRetry} activeOpacity={0.85}>
                <RotateCcw size={14} color="#B8320A" />
                <Text style={styles.statusText}>{rtl ? 'تلاش دوباره' : 'Retry'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.continueBtn} onPress={onContinue} activeOpacity={0.85}>
                <Text style={styles.continueText}>{rtl ? 'ادامه' : 'Continue'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={[styles.cardFooter, rr]}>
          <TouchableOpacity style={[styles.playPill, rr]} onPress={onReplayQuestion} activeOpacity={0.8}>
            <Volume2 size={15} color="#181615" strokeWidth={2.2} />
            <Text style={styles.playPillText}>{rtl ? 'پخش سوال' : 'Play question'}</Text>
          </TouchableOpacity>
          <Text style={styles.hintFooter}>{rtl ? 'پاسخ آزاد' : 'Open answer'}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { gap: 12, width: '100%' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  statusText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  speedPill: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  speedText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#181615' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 20, gap: 14,
    shadowColor: '#181615', shadowOpacity: 0.03, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  cardPass: { borderColor: '#BBF7D0' },
  cardFail: { borderColor: '#FECACA' },
  questionEn: { fontFamily: FONT_FAMILY.bold, fontSize: 23, lineHeight: 33, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  questionFa: { fontFamily: FONT_FAMILY.medium, fontSize: 15, lineHeight: 24, color: '#57534E' },
  patternBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F4F1EC', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  patternLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#57534E' },
  patternText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#B8320A', writingDirection: 'ltr' },
  hintBox: { backgroundColor: '#FAF5EE', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  hintText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560' },
  scoringPill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  feedbackBox: { borderRadius: 16, padding: 14, gap: 8, alignItems: 'center' },
  revealPass: { backgroundColor: '#E7F0EE' },
  revealFail: { backgroundColor: '#FEE2E2' },
  outcomeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  passText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#0E7C5B' },
  failText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#DC2626' },
  leitnerTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FECACA', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  leitnerText: { fontFamily: FONT_FAMILY.bold, fontSize: 11, color: '#DC2626' },
  reminderText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#991B1B', textAlign: 'center' },
  spokenSentence: { fontSize: 18, lineHeight: 27, textAlign: 'center', writingDirection: 'ltr' },
  retryRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  retryBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  continueBtn: { paddingHorizontal: 20, paddingVertical: 7, borderRadius: 999, backgroundColor: '#DC2626' },
  continueText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#FFFFFF' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#EFECE6', paddingTop: 12, marginTop: 2 },
  playPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  playPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#181615' },
  hintFooter: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
});
