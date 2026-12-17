import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BookmarkPlus, Check, XCircle } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import { type ClozeStage, getClozeStageLabel } from './clozeMask';
import { stitchStyles } from './StitchShadowingStyles';

interface StitchClozeCardProps {
  rtl: boolean;
  clozeStage: ClozeStage;
  wordCount: number;
  maskedText: string;
  fullText: string;
  translation?: string;
  showMeaning: boolean;
  evalState: 'idle' | 'scoring' | 'done' | 'error';
  scoreVal: number | null;
  resultFeedback: 'none' | 'pass' | 'fail';
}

export const StitchClozeCard: React.FC<StitchClozeCardProps> = ({
  rtl,
  clozeStage,
  wordCount,
  maskedText,
  fullText,
  translation,
  showMeaning,
  evalState,
  scoreVal,
  resultFeedback,
}) => {
  const stages: ClozeStage[] = wordCount >= 4 ? [0, 1, 2] : wordCount > 1 ? [0, 2] : [0];

  return (
    <View
      style={[
        stitchStyles.card,
        resultFeedback === 'pass' && stitchStyles.cardPass,
        resultFeedback === 'fail' && stitchStyles.cardFail,
      ]}
    >
      <View style={[styles.stageRow, rtl && stitchStyles.rowReverse]}>
        {stages.map((st) => {
          const active = clozeStage === st;
          const done = clozeStage > st;
          return (
            <View
              key={st}
              style={[
                styles.stageChip,
                active && styles.stageChipActive,
                done && styles.stageChipDone,
              ]}
            >
              <Text
                style={[
                  styles.stageChipText,
                  active && styles.stageChipTextActive,
                  done && stitchStyles.textPass,
                ]}
              >
                {getClozeStageLabel(st, rtl)}
              </Text>
            </View>
          );
        })}
      </View>

      {evalState === 'scoring' ? (
        <View style={stitchStyles.scoringPill}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={stitchStyles.scoringText}>
            {rtl ? 'در حال بررسی...' : 'Checking...'}
          </Text>
        </View>
      ) : resultFeedback === 'pass' ? (
        <View style={[styles.feedbackPill, styles.pillPass]}>
          <Check size={13} color="#0E7C5B" strokeWidth={2.8} />
          <Text style={[styles.feedbackText, stitchStyles.textPass]}>
            {rtl
              ? `درست گفتی${scoreVal !== null ? ` (${scoreVal}%)` : ''}`
              : `Correct${scoreVal !== null ? ` (${scoreVal}%)` : ''}`}
          </Text>
        </View>
      ) : resultFeedback === 'fail' ? (
        <View style={[styles.feedbackPill, styles.pillFail]}>
          <XCircle size={13} color="#DC2626" />
          <Text style={[styles.feedbackText, stitchStyles.textFail]}>
            {rtl ? 'اشتباه بود' : 'Incorrect'}
          </Text>
          <BookmarkPlus size={13} color="#DC2626" />
          <Text style={[styles.leitnerNote, stitchStyles.textFail]}>
            {rtl ? 'رفت به لایتنر' : 'Added to Leitner'}
          </Text>
        </View>
      ) : null}

      <View style={styles.sentenceStage}>
        {clozeStage === 2 && resultFeedback === 'none' && (
          <Text style={styles.fullRecallHint}>
            {rtl ? 'جمله را کامل از حفظ بگو:' : 'Say the complete sentence:'}
          </Text>
        )}

        <Text
          style={[
            styles.sentenceText,
            resultFeedback === 'pass' && stitchStyles.textPass,
            resultFeedback === 'fail' && stitchStyles.textFail,
          ]}
        >
          {resultFeedback !== 'none' ? fullText : maskedText}
        </Text>

        {showMeaning && !!translation && (
          <Text style={[styles.meaningText, rtl && stitchStyles.textRight]}>{translation}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stageRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' },
  stageChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F3EFEA' },
  stageChipActive: { backgroundColor: '#FFF0EB', borderWidth: 1, borderColor: COLORS.primary },
  stageChipDone: { backgroundColor: '#ECFDF5' },
  stageChipText: { fontFamily: FONT_FAMILY.medium, fontSize: 11, color: '#6B7280' },
  stageChipTextActive: { fontFamily: FONT_FAMILY.bold, color: COLORS.primary },
  feedbackPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillPass: { backgroundColor: '#DCFCE7' },
  pillFail: { backgroundColor: '#FEE2E2' },
  feedbackText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5 },
  leitnerNote: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5 },
  sentenceStage: { alignItems: 'center', paddingVertical: 8, gap: 12 },
  fullRecallHint: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#EA580C' },
  sentenceText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 21,
    lineHeight: 33,
    color: '#181615',
    textAlign: 'center',
  },
  meaningText: { fontFamily: FONT_FAMILY.regular, fontSize: 14, lineHeight: 22, color: '#6B7280', textAlign: 'center' },
});
