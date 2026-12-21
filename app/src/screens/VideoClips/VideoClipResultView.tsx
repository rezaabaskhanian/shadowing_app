import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Mic, RotateCcw, Users, Volume2 } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

export interface VideoClipResultLine {
  index: number;
  text: string;
  translationFa?: string;
  score?: number;
  missing?: boolean;
  error?: boolean;
  weakWordIndexes?: number[];
  hasRecording: boolean;
}

interface VideoClipResultViewProps {
  speaker: string | null; overallScore: number; verdict: string; pronScore: number; fluencyScore: number;
  doneCount: number; totalCount: number; lines: VideoClipResultLine[]; rtl: boolean;
  onPlayOriginal: (lineIndex: number) => void; onPlayMine: (lineIndex: number) => void;
}

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const VideoClipResultView: React.FC<VideoClipResultViewProps> = ({
  speaker, overallScore, verdict, pronScore, fluencyScore, doneCount, totalCount, lines, rtl, onPlayOriginal, onPlayMine,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const goodOverall = overallScore >= 80;

  const renderWords = (line: VideoClipResultLine) => {
    const bad = new Set(line.weakWordIndexes ?? []);
    if (!bad.size) return <Text style={styles.lineText}>{line.text}</Text>;
    let wordIdx = 0;
    return (
      <Text style={styles.lineText}>
        {line.text.split(/(\s+)/).map((part, i) => {
          if (/^\s+$/.test(part) || !part) return part;
          return bad.has(wordIdx++) ? <Text key={i} style={styles.weakWord}>{` ${part} `}</Text> : part;
        })}
      </Text>
    );
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.summaryCard}>
        <View style={[styles.summaryTop, rr]}>
          <View style={styles.summaryMeta}>
            <Text style={[styles.verdict, ta, { color: goodOverall ? '#0E7C5B' : '#B8320A' }]}>
              {verdict}
            </Text>
            <Text style={[styles.scoreTitle, ta]}>
              {rtl ? `امتیاز تو به‌جای ${speaker || ''}` : `Your score as ${speaker || ''}`}
            </Text>
          </View>
          <View style={[styles.bigScoreWrap, rr]}>
            <Text style={styles.bigScore}>{toFa(overallScore)}</Text>
            <Text style={styles.of100}>{rtl ? 'از ۱۰۰' : '/ 100'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={[styles.metricsRow, rr]}>
          <View style={styles.metric}><Text style={styles.metricLabel}>{rtl ? 'تلفظ' : 'Pron.'}</Text><Text style={styles.metricVal}>{`${toFa(pronScore)}٪`}</Text></View>
          <View style={styles.metric}><Text style={styles.metricLabel}>{rtl ? 'روانی' : 'Fluency'}</Text><Text style={styles.metricVal}>{`${toFa(fluencyScore)}٪`}</Text></View>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}>{rtl ? 'تکمیل' : 'Done'}</Text>
            <Text style={[styles.metricVal, styles.metricGood]}>{rtl ? `${toFa(doneCount)} از ${toFa(totalCount)}` : `${doneCount}/${totalCount}`}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.sectionHead, rr]}>
        <Text style={styles.sectionTitle}>{rtl ? 'جمله‌به‌جمله و مقایسه‌ی صدا' : 'Line-by-line comparison'}</Text>
        <Text style={styles.sectionCount}>{rtl ? `${toFa(totalCount)} جمله` : `${totalCount} lines`}</Text>
      </View>

      <View>
        {lines.map((line, i) => {
          const isGood = typeof line.score === 'number' && line.score >= 80;
          const badgeLabel =
            typeof line.score === 'number'
              ? `${toFa(Math.round(line.score))}٪`
              : line.missing ? (rtl ? 'نخوانده' : 'Missed') : (rtl ? 'خطا' : 'Error');

          return (
            <View key={line.index} style={[styles.lineRow, i > 0 && styles.hairline]}>
              <View style={[styles.lineTop, rr]}>
                <View style={styles.lineTextWrap}>{renderWords(line)}</View>
                <View style={[styles.badge, isGood ? styles.badgeGood : styles.badgeWarn]}>
                  <Text style={[styles.badgeText, isGood ? styles.badgeTextGood : styles.badgeTextWarn]}>
                    {badgeLabel}
                  </Text>
                </View>
              </View>

              {!!line.translationFa && <Text style={[styles.translation, ta]}>{line.translationFa}</Text>}

              <View style={[styles.audioRow, rr]}>
                <TouchableOpacity style={[styles.audioBtn, rr]} onPress={() => onPlayOriginal(line.index)} activeOpacity={0.8}>
                  <Volume2 size={14} color="#181615" strokeWidth={2.2} />
                  <Text style={styles.audioBtnText}>{rtl ? 'صدای اصلی' : 'Original'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.audioBtn, styles.myAudioBtn, !line.hasRecording && styles.disabled, rr]}
                  onPress={() => onPlayMine(line.index)}
                  disabled={!line.hasRecording}
                  activeOpacity={0.8}
                >
                  <Mic size={14} color="#B8320A" strokeWidth={2.2} />
                  <Text style={[styles.audioBtnText, styles.myAudioText]}>{rtl ? 'صدای من' : 'My voice'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

interface VideoClipResultFooterProps { bottomInset: number; rtl: boolean; onRetry: () => void; onChangeSpeaker: () => void; }

export const VideoClipResultFooter: React.FC<VideoClipResultFooterProps> = ({
  bottomInset, rtl, onRetry, onChangeSpeaker,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  return (
    <View style={[styles.footer, { paddingBottom: Math.max(bottomInset, 14) + 8 }, rr]}>
      <TouchableOpacity style={[styles.primaryBtn, rr]} onPress={onRetry} activeOpacity={0.86}>
        <RotateCcw size={17} color="#FFFFFF" strokeWidth={2.3} />
        <Text style={styles.primaryText}>{rtl ? 'دوباره اجرا کن' : 'Perform again'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.secondaryBtn, rr]} onPress={onChangeSpeaker} activeOpacity={0.82}>
        <Users size={16} color="#181615" strokeWidth={2.1} />
        <Text style={styles.secondaryText}>{rtl ? 'شخصیت دیگر' : 'Other role'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { gap: 18, paddingTop: 6 },
  summaryCard: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 18, gap: 14,
    shadowColor: '#181615', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2,
  },
  summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  summaryMeta: { flex: 1, gap: 4 },
  verdict: { fontFamily: FONT_FAMILY.bold, fontSize: 13 },
  scoreTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: '#181615' },
  bigScoreWrap: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  bigScore: { fontFamily: FONT_FAMILY.bold, fontSize: 32, color: '#181615' },
  of100: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  divider: { height: 1, backgroundColor: '#EFECE6' },
  metricsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  metric: { alignItems: 'center', gap: 4 },
  metricLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  metricVal: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615' },
  metricGood: { color: '#0E7C5B' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16.5, color: '#181615' },
  sectionCount: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  lineRow: { paddingVertical: 16, gap: 10 },
  hairline: { borderTopWidth: 1, borderTopColor: '#ECE7DF' },
  lineTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  lineTextWrap: { flex: 1 },
  lineText: { fontFamily: FONT_FAMILY.bold, fontSize: 16.5, lineHeight: 26, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  weakWord: { backgroundColor: '#FCEEE8', color: '#B8320A' },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, minWidth: 46, alignItems: 'center' },
  badgeGood: { backgroundColor: '#E7F0EE' },
  badgeWarn: { backgroundColor: '#FCEEE8' },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 12 },
  badgeTextGood: { color: '#0E7C5B' },
  badgeTextWarn: { color: '#B8320A' },
  translation: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 20, color: '#57534E' },
  audioRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  audioBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 7 },
  myAudioBtn: { backgroundColor: '#FCEEE8' },
  audioBtnText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#181615' },
  myAudioText: { color: '#B8320A' },
  disabled: { opacity: 0.45 },
  footer: { flexDirection: 'row', gap: 10, backgroundColor: '#FAF8F5', paddingHorizontal: 18, paddingTop: 12 },
  primaryBtn: { flex: 1.5, height: 52, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  secondaryBtn: { flex: 1, height: 52, borderRadius: 999, backgroundColor: '#F2EFEA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  secondaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
});
