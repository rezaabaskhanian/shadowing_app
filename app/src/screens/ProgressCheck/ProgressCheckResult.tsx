import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, Home, RotateCcw, TrendingUp } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

export interface SpeakingCheckResult {
  sentence: string;
  sceneTitle: string;
  score: number;
}

interface ProgressCheckResultProps {
  rtl: boolean;
  knownVocab: number;
  totalVocab: number;
  completedScenesCount: number;
  speakingResults: SpeakingCheckResult[];
  previousAvg: number | null;
  bottomInset: number;
  onRetry: () => void;
  onDone: () => void;
}

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const ProgressCheckResult: React.FC<ProgressCheckResultProps> = ({
  rtl, knownVocab, totalVocab, completedScenesCount, speakingResults, previousAvg, bottomInset, onRetry, onDone,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const avgPron = speakingResults.length
    ? Math.round(speakingResults.reduce((a, r) => a + r.score, 0) / speakingResults.length)
    : 0;
  const delta = previousAvg !== null && speakingResults.length > 0 ? avgPron - previousAvg : null;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.head, rtl ? styles.alignEnd : styles.alignStart]}>
          <View style={styles.checkBadge}>
            <Check size={24} color="#FFFFFF" strokeWidth={3} />
          </View>
          <Text style={[styles.title, ta]}>
            {rtl ? 'گزارش پیشرفت ماهانه' : 'Monthly progress check'}
          </Text>
          {completedScenesCount > 0 && (
            <Text style={[styles.sceneCountSub, ta]}>
              {rtl
                ? `بر اساس ${toFa(completedScenesCount)} صحنه‌ی کامل‌شده`
                : `Based on ${completedScenesCount} completed scenes`}
            </Text>
          )}
          {delta !== null && (
            <View style={[styles.deltaPill, delta < 0 && styles.deltaWarn, rr]}>
              <TrendingUp size={13} color={delta >= 0 ? '#0E7C5B' : '#B8320A'} />
              <Text style={[styles.deltaText, delta < 0 && styles.warnText]}>
                {delta >= 0
                  ? rtl ? `${toFa(delta)}٪ رشد نسبت به آزمون قبل` : `+${delta}% vs last check`
                  : rtl ? `${toFa(Math.abs(delta))}٪ کمتر از آزمون قبل` : `${delta}% vs last check`}
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.statsCard, rr]}>
          <View style={styles.statCol}>
            <Text style={[styles.statLabel, ta]}>{rtl ? 'میانگین تلفظ' : 'Pronunciation'}</Text>
            <Text style={[styles.statVal, ta]}>
              {speakingResults.length ? (rtl ? `${toFa(avgPron)}٪` : `${avgPron}%`) : '-'}
            </Text>
          </View>
          <View style={styles.vDivider} />
          <View style={styles.statCol}>
            <Text style={[styles.statLabel, ta]}>{rtl ? 'واژگان مسلط' : 'Words recalled'}</Text>
            <Text style={[styles.statVal, styles.goodText, ta]}>
              {totalVocab > 0
                ? rtl ? `${toFa(knownVocab)} از ${toFa(totalVocab)}` : `${knownVocab}/${totalVocab}`
                : '-'}
            </Text>
          </View>
        </View>

        {speakingResults.length > 0 && (
          <View style={styles.listBlock}>
            <Text style={[styles.sectionLabel, ta]}>
              {rtl ? 'نتیجه‌ی جمله‌های تمرین‌شده' : 'Practiced sentences'}
            </Text>
            {speakingResults.map((item, idx) => {
              const good = item.score >= 75;
              return (
                <View key={`${idx}-${item.sentence}`} style={[styles.row, idx > 0 && styles.hairline, rr]}>
                  <Text style={styles.sentence} numberOfLines={2}>{item.sentence}</Text>
                  <View style={[styles.scorePill, good ? styles.pillGood : styles.pillWarn]}>
                    <Text style={[styles.scoreText, good ? styles.goodText : styles.warnText]}>
                      {rtl ? `${toFa(item.score)}٪` : `${item.score}%`}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(bottomInset, 14) + 8 }]}>
        <TouchableOpacity style={[styles.primaryBtn, rr]} onPress={onDone} activeOpacity={0.86}>
          <Home size={16} color="#181615" strokeWidth={2.2} />
          <Text style={styles.primaryText}>{rtl ? 'بازگشت به خانه' : 'Back to Home'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.secondaryBtn, rr]} onPress={onRetry} activeOpacity={0.82}>
          <RotateCcw size={15} color="#181615" strokeWidth={2.1} />
          <Text style={styles.secondaryText}>{rtl ? 'تست دوباره' : 'Retake'}</Text>
        </TouchableOpacity>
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
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, gap: 22 },
  head: { gap: 12 },
  checkBadge: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#0E7C5B', alignItems: 'center', justifyContent: 'center', borderWidth: 8, borderColor: '#E7F0EE' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 24, color: '#181615' },
  sceneCountSub: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560', marginTop: -4 },
  deltaPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E7F0EE', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  deltaWarn: { backgroundColor: '#FCEEE8' },
  deltaText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#0E7C5B' },
  statsCard: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingVertical: 16, paddingHorizontal: 14 },
  statCol: { flex: 1, gap: 4, paddingHorizontal: 8 },
  vDivider: { width: 1, backgroundColor: '#ECE7DF', marginVertical: 2 },
  statLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  statVal: { fontFamily: FONT_FAMILY.bold, fontSize: 20, color: '#181615' },
  goodText: { color: '#0E7C5B' },
  warnText: { color: '#B8320A' },
  listBlock: { gap: 4 },
  sectionLabel: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#6B6560', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  hairline: { borderTopWidth: 1, borderTopColor: '#ECE7DF' },
  sentence: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 15, lineHeight: 22, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  scorePill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, minWidth: 46, alignItems: 'center' },
  pillGood: { backgroundColor: '#E7F0EE' },
  pillWarn: { backgroundColor: '#FCEEE8' },
  scoreText: { fontFamily: FONT_FAMILY.bold, fontSize: 12 },
  footer: { backgroundColor: '#FAF8F5', paddingHorizontal: 18, paddingTop: 10, gap: 10, borderTopWidth: 1, borderTopColor: '#EFECE6' },
  primaryBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  secondaryBtn: { height: 46, borderRadius: 999, backgroundColor: '#EFECE6', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  secondaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
});

