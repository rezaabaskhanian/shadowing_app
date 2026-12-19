import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookmarkPlus, Check, Ear, Gauge, Headphones, RotateCcw, Volume2, XCircle } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { WordScore } from '../../../api/shadowing';
import type { MaskedToken } from './clozeMask';
import { stitchStyles } from './StitchShadowingStyles';
import { StitchWordFeedback } from './StitchWordFeedback';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface StitchClozeCardProps {
  rtl: boolean; tokens: MaskedToken[]; fullText: string; translation?: string;
  showMeaning: boolean; recording?: boolean;
  evalState: 'idle' | 'scoring' | 'done' | 'error'; evalError?: string | null; resultFeedback: 'none' | 'pass' | 'fail';
  words?: WordScore[]; isEstimated?: boolean; pronunciationScore?: number; fluencyScore?: number;
  playbackRate: number; hasRecording: boolean;
  onInspectWord?: () => void; onToggleSpeed: () => void; onPlayMyRecording: () => void;
  onListenAgain: () => void; onRetry: () => void; onNext: () => void;
}

export const StitchClozeCard: React.FC<StitchClozeCardProps> = ({
  rtl, tokens, fullText, translation, showMeaning, recording = false,
  evalState, resultFeedback, words, isEstimated, pronunciationScore,
  fluencyScore, playbackRate, hasRecording,
  onInspectWord, onToggleSpeed, onPlayMyRecording, onListenAgain, onRetry, onNext,
}) => {
  const hasWordFeedback =
    resultFeedback !== 'none' && !isEstimated && Array.isArray(words) && words.length > 0;
  const scoreTag =
    !isEstimated && typeof pronunciationScore === 'number'
      ? rtl ? `${toFa(Math.round(pronunciationScore))}٪` : `${Math.round(pronunciationScore)}%`
      : '';
  const speedLabel = `${Number(playbackRate.toFixed(2))}x`;

  return (
    <View
      style={[
        stitchStyles.card,
        resultFeedback === 'pass' && stitchStyles.cardPass,
        resultFeedback === 'fail' && stitchStyles.cardFail,
      ]}
    >
      <View style={stitchStyles.cardTopRow}>
        {recording ? (
          <View style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}>
            <Ear size={14} color="#DC2626" />
            <Text style={[stitchStyles.softPillText, stitchStyles.textFail]}>
              {rtl ? 'در حال ضبط...' : 'Recording...'}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}
            onPress={() => { onInspectWord?.(); onToggleSpeed(); }}
            activeOpacity={0.8}
          >
            <Gauge size={14} color="#3F3B37" />
            <Text style={stitchStyles.softPillText}>{speedLabel}</Text>
          </TouchableOpacity>
        )}

        <View style={[styles.rightPills, rtl && stitchStyles.rowReverse]}>
          {hasRecording && resultFeedback !== 'none' && (
            <TouchableOpacity
              style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}
              onPress={() => { onInspectWord?.(); onPlayMyRecording(); }}
              activeOpacity={0.8}
            >
              <Headphones size={14} color="#181615" />
              <Text style={stitchStyles.softPillText}>{rtl ? 'صدای من' : 'My voice'}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}
            onPress={onListenAgain}
            activeOpacity={0.8}
          >
            <Volume2 size={15} color="#181615" />
            <Text style={stitchStyles.softPillText}>{rtl ? 'پخش صوت' : 'Play'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={stitchStyles.cardCenter}>
        {evalState === 'scoring' ? (
          <View style={stitchStyles.scoringPill}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={stitchStyles.scoringText}>
              {rtl ? 'در حال بررسی...' : 'Checking...'}
            </Text>
          </View>
        ) : evalState === 'error' && resultFeedback === 'none' ? (
          <View style={[styles.feedbackPill, styles.pillFail]}>
            <XCircle size={15} color="#DC2626" />
            <Text style={[styles.feedbackText, stitchStyles.textFail]}>
              {rtl ? 'خطا در بررسی صدا — دوباره ضبط کن' : 'Could not score audio — try again'}
            </Text>
          </View>
        ) : resultFeedback === 'pass' ? (
          <View style={[styles.feedbackPill, styles.pillPass]}>
            <Check size={15} color="#0E7C5B" strokeWidth={2.8} />
            <Text style={[styles.feedbackText, stitchStyles.textPass]}>
              {rtl ? (scoreTag ? `عالی! · ${scoreTag}` : 'عالی!') : (scoreTag ? `Great! · ${scoreTag}` : 'Great!')}
            </Text>
          </View>
        ) : resultFeedback === 'fail' ? (
          <View style={[styles.feedbackPill, styles.pillFail]}>
            <XCircle size={15} color="#DC2626" />
            <BookmarkPlus size={14} color="#DC2626" />
            <Text style={[styles.feedbackText, stitchStyles.textFail]}>
              {rtl ? (scoreTag ? `${scoreTag} · رفت به لایتنر` : 'رفت به لایتنر') : (scoreTag ? `${scoreTag} · Added to Leitner` : 'Added to Leitner')}
            </Text>
          </View>
        ) : null}

        {resultFeedback !== 'none' ? (
          hasWordFeedback ? (
            <StitchWordFeedback
              words={words}
              rtl={rtl}
              fluencyScore={fluencyScore}
              onInspectWord={onInspectWord}
            />
          ) : (
            <Text
              style={[
                styles.fullSentenceText,
                resultFeedback === 'pass' ? stitchStyles.textPass : stitchStyles.textFail,
              ]}
            >
              {fullText}
            </Text>
          )
        ) : (
          <View style={styles.wordsFlow}>
            {tokens.map((tok, i) =>
              tok.hidden ? (
                <View key={i} style={styles.blankWrap}>
                  <View style={[styles.blankSlot, { width: Math.min(130, Math.max(54, tok.cleanLen * 16)) }]} />
                  {!!tok.punct && <Text style={styles.wordText}>{tok.punct}</Text>}
                </View>
              ) : (
                <Text key={i} style={styles.wordText}>{tok.word}{tok.punct}</Text>
              )
            )}
          </View>
        )}

        {showMeaning && !!translation && (
          <Text style={[styles.meaningText, rtl && stitchStyles.textRight]}>{translation}</Text>
        )}

        {resultFeedback === 'fail' && (
          <View style={[stitchStyles.retryActionsRow, rtl && stitchStyles.rowReverse]}>
            <TouchableOpacity style={stitchStyles.retryBtn} onPress={onRetry} activeOpacity={0.85}>
              <RotateCcw size={14} color="#DC2626" />
              <Text style={stitchStyles.retryBtnText}>{rtl ? 'تکرار دوباره' : 'Retry'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={stitchStyles.nextQuietBtn} onPress={onNext} activeOpacity={0.85}>
              <Text style={stitchStyles.nextQuietBtnText}>{rtl ? 'بعدی' : 'Next'}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.bottomSpacer} />
    </View>
  );
};

const styles = StyleSheet.create({
  rightPills: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  feedbackPill: {
    alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999,
  },
  pillPass: { backgroundColor: '#DCFCE7' },
  pillFail: { backgroundColor: '#FEE2E2' },
  feedbackText: { fontFamily: FONT_FAMILY.bold, fontSize: 14 },
  wordsFlow: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    alignItems: 'center', columnGap: 10, rowGap: 14, direction: 'ltr',
  },
  wordText: { fontFamily: FONT_FAMILY.bold, fontSize: 27, lineHeight: 44, color: '#181615' },
  blankWrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  blankSlot: {
    height: 42, borderRadius: 12, backgroundColor: '#F1EFEA',
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#BDB7AE',
  },
  fullSentenceText: { fontFamily: FONT_FAMILY.bold, fontSize: 27, lineHeight: 42, color: '#181615', textAlign: 'center', writingDirection: 'ltr' },
  meaningText: { fontFamily: FONT_FAMILY.medium, fontSize: 17, lineHeight: 27, color: '#6B7280', textAlign: 'center' },
  bottomSpacer: { height: 6 },
});
