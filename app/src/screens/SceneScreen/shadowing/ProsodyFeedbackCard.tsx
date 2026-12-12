import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, BarChart2, Repeat, RotateCcw, Volume2 } from 'lucide-react-native';
import { FONT_FAMILY } from '../../../theme/typography';
import { SHADOWS } from '../../../theme/elevation';
import { evaluateShadowingProsody } from '../../../utils/prosody';
import type { WordScore } from '../../../api/shadowing';

const toFa = (n: number) => String(Math.round(n)).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface ProsodyFeedbackCardProps {
  targetText: string;
  words?: WordScore[];
  fluencyScore?: number;
  overallScore?: number;
  onPlayOriginal?: () => void;
  onPlayMyRecording?: () => void;
  hasRecordingForCurrentLine?: boolean;
  onNextLine?: () => void;
  hasNextLine?: boolean;
  rtl?: boolean;
}

export const ProsodyFeedbackCard: React.FC<ProsodyFeedbackCardProps> = ({
  targetText,
  words,
  fluencyScore = 75,
  overallScore = 75,
  onPlayOriginal,
  onPlayMyRecording,
  hasRecordingForCurrentLine = false,
  onNextLine,
  hasNextLine = false,
  rtl = true,
}) => {
  const compareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (compareTimerRef.current) clearTimeout(compareTimerRef.current);
    };
  }, []);

  if (!targetText) return null;

  const prosody = evaluateShadowingProsody(targetText, words, fluencyScore, overallScore);

  const handleCompareAB = () => {
    if (!onPlayOriginal || !onPlayMyRecording) return;
    if (compareTimerRef.current) clearTimeout(compareTimerRef.current);
    onPlayOriginal();
    const wordCount = Math.max(1, targetText.trim().split(/\s+/).length);
    const delayMs = Math.min(4200, Math.max(1800, wordCount * 360 + 500));
    compareTimerRef.current = setTimeout(() => {
      onPlayMyRecording();
    }, delayMs);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#0E7C5B';
    if (score >= 50) return '#FF4D15';
    return '#DC2626';
  };

  return (
    <View style={styles.cardContainer}>
      <View style={[styles.headerRow, rtl && styles.rowReverse]}>
        <View style={[styles.headerTitleWrap, rtl && styles.rowReverse]}>
          <View style={styles.headerIconPill}>
            <BarChart2 size={15} color="#FF4D15" />
          </View>
          <Text style={styles.headerTitle}>
            {rtl ? 'ارزیابی سه‌گانه شادوئینگ' : '3-Axis Shadowing Score'}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* ۱. مکث و پیوستگی */}
        <View style={styles.factorItem}>
          <View style={[styles.factorHeader, rtl && styles.rowReverse]}>
            <Text style={styles.factorTitle}>
              {rtl ? 'مکث و پیوستگی گفتار' : 'Pauses & Linking'}
            </Text>
            <Text style={styles.factorScore}>
              {rtl ? `${toFa(prosody.pauseAndLinkingScore)}٪` : `${prosody.pauseAndLinkingScore}%`}
            </Text>
          </View>
          <View style={[styles.progressBarTrack, rtl && styles.rowReverse]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${prosody.pauseAndLinkingScore}%`,
                  backgroundColor: getScoreColor(prosody.pauseAndLinkingScore),
                },
              ]}
            />
          </View>
        </View>

        {/* ۲. تکیه روی کلمات کلیدی */}
        <View style={styles.factorItem}>
          <View style={[styles.factorHeader, rtl && styles.rowReverse]}>
            <Text style={styles.factorTitle}>
              {rtl ? 'تکیه روی کلمات کلیدی' : 'Sentence Stress'}
            </Text>
            <Text style={styles.factorScore}>
              {rtl ? `${toFa(prosody.stressScore)}٪` : `${prosody.stressScore}%`}
            </Text>
          </View>
          <View style={[styles.progressBarTrack, rtl && styles.rowReverse]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${prosody.stressScore}%`,
                  backgroundColor: getScoreColor(prosody.stressScore),
                },
              ]}
            />
          </View>
        </View>

        {/* ۳. لحن و فراز و فرود صدا */}
        <View style={styles.factorItem}>
          <View style={[styles.factorHeader, rtl && styles.rowReverse]}>
            <Text style={styles.factorTitle}>
              {rtl ? 'لحن و فراز و فرود صدا' : 'Intonation'}
            </Text>
            <Text style={styles.factorScore}>
              {rtl ? `${toFa(prosody.intonationScore)}٪` : `${prosody.intonationScore}%`}
            </Text>
          </View>
          <View style={[styles.progressBarTrack, rtl && styles.rowReverse]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${prosody.intonationScore}%`,
                  backgroundColor: '#0E7C5B',
                },
              ]}
            />
          </View>
        </View>
      </View>

      {/* دکمه‌های مقایسه سریع پایین کارت */}
      {(onPlayOriginal || onPlayMyRecording || (onNextLine && hasNextLine)) && (
        <View style={styles.footerWrap}>
          {onPlayOriginal && onPlayMyRecording && hasRecordingForCurrentLine && (
            <TouchableOpacity
              activeOpacity={0.84}
              style={[styles.abComparePill, rtl && styles.rowReverse]}
              onPress={handleCompareAB}
            >
              <Repeat size={13} color="#FF4D15" strokeWidth={2.3} />
              <Text style={styles.abCompareText}>
                {rtl ? 'مقایسه صوتی: نیتیو ← صدای من' : 'Compare: Native → My Voice'}
              </Text>
            </TouchableOpacity>
          )}
          <View style={[styles.actionsFooter, rtl && styles.rowReverse]}>
          {onPlayOriginal && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.softActionPill, rtl && styles.rowReverse]}
              onPress={onPlayOriginal}
            >
              <RotateCcw size={13} color="#181615" />
              <Text style={styles.softActionText}>{rtl ? 'تکرار جمله' : 'Replay'}</Text>
            </TouchableOpacity>
          )}
          {onPlayMyRecording && (
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={!hasRecordingForCurrentLine}
              style={[
                styles.softActionPill,
                rtl && styles.rowReverse,
                !hasRecordingForCurrentLine && { opacity: 0.45 },
              ]}
              onPress={onPlayMyRecording}
            >
              <Volume2 size={13} color="#181615" />
              <Text style={styles.softActionText}>{rtl ? 'صدای من' : 'My Voice'}</Text>
            </TouchableOpacity>
          )}
          {onNextLine && hasNextLine && (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.darkNextPill, rtl && styles.rowReverse]}
              onPress={onNextLine}
            >
              <Text style={styles.darkNextText}>{rtl ? 'جمله بعدی' : 'Next Line'}</Text>
              {rtl ? <ArrowLeft size={13} color="#FFFFFF" /> : <ArrowRight size={13} color="#FFFFFF" />}
            </TouchableOpacity>
          )}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    marginTop: 0,
    overflow: 'hidden',
    ...SHADOWS.level1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F0EA',
    backgroundColor: '#FFFFFF',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconPill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#181615',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgePill: {
    backgroundColor: '#E9F7F1',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#0E7C5B',
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 12,
  },
  factorItem: {
    gap: 6,
  },
  factorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  factorTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#181615',
  },
  factorScore: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#6B6560',
  },
  progressBarTrack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F2EDE4',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  footerWrap: {
    borderTopWidth: 1,
    borderTopColor: '#F4F0EA',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  abComparePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFF0EB',
    borderRadius: 999,
    paddingVertical: 9,
  },
  abCompareText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
  actionsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  softActionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#F5F2EC',
    borderRadius: 999,
    paddingVertical: 9,
  },
  softActionText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#181615',
  },
  darkNextPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#181615',
    borderRadius: 999,
    paddingVertical: 9,
  },
  darkNextText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
});
