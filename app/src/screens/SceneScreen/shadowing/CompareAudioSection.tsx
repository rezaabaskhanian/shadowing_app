import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Play, Sparkles } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { EvaluationResult } from '../../../api/shadowing';
import { WaveBars } from './WaveBars';
import { PronunciationFeedback } from './PronunciationFeedback';

/**
 * محتوای مرحله‌ی مقایسه: دو صدا (مرجع/خودت) هرکدام جدا قابل پخش، دکمه‌ی
 * نمره‌دهی دستی، و کارت نتیجه.
 *
 * نمره‌دهی دستی است — تا کاربر دکمه را نزند، صدایش جایی نمی‌رود. شرط نمایش
 * دکمه از روی خودِ نتیجه‌ی همین جمله است نه یک وضعیت سراسری، وگرنه
 * نمره‌گرفتنِ جمله‌ی قبلی دکمه‌ی این یکی را پنهان می‌کرد.
 */
export const CompareAudioSection: React.FC<{
  hasRecordingForCurrentLine: boolean;
  onPlayOriginal: () => void;
  onPlayMyRecording: () => void;
  onNextLine?: () => void;
  hasNextLine?: boolean;
  evaluation?: EvaluationResult;
  evalState: 'idle' | 'scoring' | 'done' | 'error';
  evalError: string | null;
  onScoreCurrentLine: () => void;
  /** موقعیتِ زنده‌ی پخشِ ضبطِ کاربر (ثانیه)، برای هایلایتِ کلمه‌به‌کلمه. */
  recordingPositionSeconds?: number;
  /** true وقتی همین حالا ضبطِ کاربر در حال پخش است. */
  isPlayingRecording?: boolean;
  rtl?: boolean;
  t: (key: string) => string;
}> = ({
  hasRecordingForCurrentLine,
  onPlayOriginal,
  onPlayMyRecording,
  onNextLine,
  hasNextLine,
  evaluation,
  evalState,
  evalError,
  onScoreCurrentLine,
  recordingPositionSeconds,
  isPlayingRecording,
  rtl = false,
  t,
}) => (
  <>
    {hasRecordingForCurrentLine && !evaluation && evalState !== 'scoring' && (
      <TouchableOpacity style={styles.scoreBtn} onPress={onScoreCurrentLine}>
        <Sparkles size={14} color={COLORS.white} />
        <Text style={styles.scoreBtnText}>{t('checkPronunciation')}</Text>
      </TouchableOpacity>
    )}

    {(evaluation || evalState === 'scoring' || evalState === 'error') && (
      <PronunciationFeedback
        evaluation={evaluation}
        evalState={evalState}
        evalError={evalError}
        onRetry={onScoreCurrentLine}
        onPlayOriginal={onPlayOriginal}
        onPlayMyRecording={onPlayMyRecording}
        hasRecordingForCurrentLine={hasRecordingForCurrentLine}
        onNextLine={onNextLine}
        hasNextLine={hasNextLine}
        recordingPositionSeconds={recordingPositionSeconds}
        isPlayingRecording={isPlayingRecording}
        rtl={rtl}
        t={t}
      />
    )}
  </>
);

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  abCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    elevation: 2,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  abRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  abRowDisabled: {
    opacity: 0.5,
  },
  abRowBody: {
    flex: 1,
  },
  abPlayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#181615',
  },
  abPlayCircleMine: {
    backgroundColor: '#FF4D15',
  },
  abEmptyHint: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
  },
  compareLabel: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
  },
  scoreBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#0E7C5B',
  },
  scoreBtnText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
  },
});
