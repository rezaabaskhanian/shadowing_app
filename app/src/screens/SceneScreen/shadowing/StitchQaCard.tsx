import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookmarkPlus, Check, HelpCircle, XCircle } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { SentenceQuestion } from './buildSentenceQuestion';
import type { QaMatchOutcome } from './matchSemanticIntent';
import { stitchStyles } from './StitchShadowingStyles';

interface StitchQaCardProps {
  rtl: boolean;
  question: SentenceQuestion;
  targetSentence: string;
  transcript?: string;
  evalState: 'idle' | 'scoring' | 'done' | 'error';
  qaOutcome: QaMatchOutcome | null;
  onContinue: () => void;
}

export const StitchQaCard: React.FC<StitchQaCardProps> = ({
  rtl,
  question,
  targetSentence,
  transcript,
  evalState,
  qaOutcome,
  onContinue,
}) => {
  const isPass = qaOutcome === 'exact' || qaOutcome === 'intent_ok';
  const isFail = qaOutcome === 'wrong';

  return (
    <View
      style={[
        stitchStyles.card,
        isPass && stitchStyles.cardPass,
        isFail && stitchStyles.cardFail,
      ]}
    >
      <View style={[styles.headerBadge, rtl && stitchStyles.rowReverse]}>
        <HelpCircle size={14} color={COLORS.primary} />
        <Text style={styles.headerBadgeText}>
          {rtl ? 'سوال و جواب از جملات منتخب' : 'Q&A Recall'}
        </Text>
      </View>

      {!!question.partnerText && (
        <View style={styles.partnerBox}>
          <Text style={styles.partnerSpeaker}>{question.partnerSpeaker || 'Partner'}:</Text>
          <Text style={styles.partnerText}>"{question.partnerText}"</Text>
        </View>
      )}

      <Text style={styles.questionEn}>{question.questionEn}</Text>
      <Text style={[styles.promptFa, rtl && stitchStyles.textRight]}>{question.promptFa}</Text>

      {evalState === 'scoring' && (
        <View style={stitchStyles.scoringPill}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={stitchStyles.scoringText}>
            {rtl ? 'در حال تطبیق پاسخ...' : 'Checking answer...'}
          </Text>
        </View>
      )}

      {qaOutcome !== null && (
        <View style={[styles.answerRevealBox, isPass ? styles.revealPass : styles.revealFail]}>
          <View style={[styles.outcomeRow, rtl && stitchStyles.rowReverse]}>
            {isPass ? (
              <Check size={15} color="#0E7C5B" strokeWidth={2.8} />
            ) : (
              <XCircle size={15} color="#DC2626" />
            )}
            <Text style={[styles.outcomeTitle, isPass ? stitchStyles.textPass : stitchStyles.textFail]}>
              {qaOutcome === 'exact'
                ? rtl
                  ? 'عالی! دقیقاً همون جمله رو گفتی'
                  : 'Perfect! Exact match'
                : qaOutcome === 'intent_ok'
                ? rtl
                  ? 'آفرین! منظورت رو کاملاً رسوندی'
                  : 'Great! You conveyed the meaning'
                : rtl
                ? 'منظور کامل منتقل نشد'
                : 'Needs review'}
            </Text>
            {isFail && (
              <View style={[styles.leitnerTag, rtl && stitchStyles.rowReverse]}>
                <BookmarkPlus size={12} color="#DC2626" />
                <Text style={styles.leitnerTagText}>{rtl ? 'رفت به لایتنر' : 'To Leitner'}</Text>
              </View>
            )}
          </View>

          {qaOutcome === 'intent_ok' && !!transcript && (
            <Text style={styles.userTranscript}>
              {rtl ? `گفته‌ی تو: "${transcript}"` : `You said: "${transcript}"`}
            </Text>
          )}

          <Text style={[styles.modelLabel, rtl && stitchStyles.textRight]}>
            {qaOutcome === 'intent_ok'
              ? rtl
                ? 'جواب اصلی این میشه:'
                : 'The target sentence is:'
              : qaOutcome === 'wrong'
              ? rtl
                ? 'جواب درست این میشه:'
                : 'Correct answer:'
              : rtl
              ? 'جمله هدف:'
              : 'Target sentence:'}
          </Text>
          <Text style={[styles.modelSentence, isPass ? stitchStyles.textPass : stitchStyles.textFail]}>
            {targetSentence}
          </Text>

          {qaOutcome !== 'exact' && (
            <TouchableOpacity
              style={[styles.continueBtn, isPass ? styles.continuePass : styles.continueFail]}
              onPress={onContinue}
              activeOpacity={0.85}
            >
              <Text style={styles.continueBtnText}>{rtl ? 'ادامه' : 'Continue'}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerBadge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#FFF0EB',
  },
  headerBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: COLORS.primary },
  partnerBox: { backgroundColor: '#F8F5F0', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, gap: 2 },
  partnerSpeaker: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#6B6560' },
  partnerText: { fontFamily: FONT_FAMILY.medium, fontSize: 14.5, color: '#181615' },
  questionEn: { fontFamily: FONT_FAMILY.bold, fontSize: 17, lineHeight: 25, color: '#181615', textAlign: 'center' },
  promptFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, lineHeight: 22, color: '#4B5563', textAlign: 'center' },
  answerRevealBox: { borderRadius: 16, padding: 12, gap: 6, marginTop: 2 },
  revealPass: { backgroundColor: '#DCFCE7' },
  revealFail: { backgroundColor: '#FEE2E2' },
  outcomeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  outcomeTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13 },
  leitnerTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FECACA', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  leitnerTagText: { fontFamily: FONT_FAMILY.bold, fontSize: 10.5, color: '#DC2626' },
  userTranscript: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#374151' },
  modelLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#4B5563', marginTop: 2 },
  modelSentence: { fontFamily: FONT_FAMILY.bold, fontSize: 16.5, lineHeight: 24, textAlign: 'center' },
  continueBtn: { alignSelf: 'center', marginTop: 6, paddingHorizontal: 22, paddingVertical: 7, borderRadius: 999 },
  continuePass: { backgroundColor: '#0E7C5B' },
  continueFail: { backgroundColor: '#DC2626' },
  continueBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#FFFFFF' },
});
