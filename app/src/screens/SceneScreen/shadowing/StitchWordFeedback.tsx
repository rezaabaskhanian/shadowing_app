import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import type { WordScore } from '../../../api/shadowing';
import { FONT_FAMILY } from '../../../theme/typography';
import { ttsStopThenSpeak } from '../sceneTts';

interface StitchWordFeedbackProps {
  words: WordScore[];
  rtl: boolean;
  fluencyScore?: number;
  onInspectWord?: () => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const cleanCmp = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');

function buildTip(w: WordScore, rtl: boolean): string {
  const score = Math.round(w.score ?? 0);
  if (w.status === 'missing' && w.heard && cleanCmp(w.heard) !== cleanCmp(w.word)) {
    return rtl
      ? `به‌جای «${w.word}»، «${w.heard}» شنیده شد — به تلفظ و پایان کلمه دقت کن.`
      : `Heard "${w.heard}" instead of "${w.word}" — check vowel & ending.`;
  }
  if (w.status === 'missing') {
    return rtl
      ? `کلمه «${w.word}» شنیده نشد — واضح‌تر و کامل‌تر بگو.`
      : `"${w.word}" was missed — articulate it clearly.`;
  }
  return rtl
    ? `تلفظ «${w.word}» کمی مبهم بود (${toFa(score)}٪) — واضح‌تر تکرار کن.`
    : `"${w.word}" sounded unclear (${score}%) — enunciate clearly.`;
}

function buildFluencyNote(score: number, rtl: boolean) {
  const s = Math.round(score);
  if (s >= 82) {
    return { tone: 'good' as const, text: rtl ? `ریتم و روانی عالی بود (${toFa(s)}٪)` : `Great rhythm & flow (${s}%)` };
  }
  if (s >= 62) {
    return { tone: 'mid' as const, text: rtl ? `ریتم خوب بود — پیوسته‌تر بگو (${toFa(s)}٪)` : `Good rhythm — keep it smoother (${s}%)` };
  }
  return { tone: 'low' as const, text: rtl ? `مکث وسط جمله داشتی — با صدای اصلی مقایسه کن (${toFa(s)}٪)` : `Try fewer pauses — compare with original (${s}%)` };
}

export const StitchWordFeedback: React.FC<StitchWordFeedbackProps> = ({
  words,
  rtl,
  fluencyScore,
  onInspectWord,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  useEffect(() => { setSelectedIndex(null); }, [words]);

  const hasIssues = words.some((w) => w.status === 'weak' || w.status === 'missing');
  const selectedWord =
    selectedIndex !== null ? words.find((w, idx) => (w.index ?? idx) === selectedIndex) : undefined;
  const fluency = typeof fluencyScore === 'number' ? buildFluencyNote(fluencyScore, rtl) : null;

  const handlePressWord = (w: WordScore, keyIdx: number) => {
    onInspectWord?.();
    if (selectedIndex === keyIdx) { setSelectedIndex(null); return; }
    setSelectedIndex(keyIdx);
    ttsStopThenSpeak(w.word);
  };

  return (
    <View style={styles.container}>
      <View style={styles.wordsRow}>
        {words.map((w, idx) => {
          const keyIdx = w.index ?? idx;
          const isOk = w.status === 'ok';
          const isWeak = w.status === 'weak';
          const isMissing = w.status === 'missing';
          const tappable = isWeak || isMissing;
          const isSelected = selectedIndex === keyIdx;
          const showHeard = isMissing && !!w.heard && cleanCmp(w.heard) !== cleanCmp(w.word);

          const chipContent = (
            <View
              style={[
                styles.chip,
                isOk && styles.chipOk,
                isWeak && styles.chipWeak,
                isMissing && styles.chipMissing,
                isSelected && styles.chipSelected,
              ]}
            >
              <Text
                style={[
                  styles.wordText,
                  isOk && styles.textOk,
                  isWeak && styles.textWeak,
                  isMissing && styles.textMissing,
                  isMissing && !w.heard && styles.textStrike,
                ]}
              >
                {w.word}
              </Text>
            </View>
          );

          return (
            <Animated.View
              key={`${keyIdx}-${w.status}-${w.word}`}
              entering={FadeInUp.delay(Math.min(idx * 55, 420)).duration(220)}
              style={styles.wordCol}
            >
              {tappable ? (
                <TouchableOpacity activeOpacity={0.78} onPress={() => handlePressWord(w, keyIdx)}>
                  {chipContent}
                </TouchableOpacity>
              ) : chipContent}
              {showHeard && <Text style={styles.heardLabel} numberOfLines={1}>{w.heard}</Text>}
            </Animated.View>
          );
        })}
      </View>

      {fluency && (
        <Animated.View
          entering={FadeIn.delay(Math.min(words.length * 45, 360)).duration(240)}
          style={[
            styles.fluencyPill,
            fluency.tone === 'good' && styles.fluencyGood,
            fluency.tone === 'mid' && styles.fluencyMid,
            fluency.tone === 'low' && styles.fluencyLow,
          ]}
        >
          <Text
            style={[
              styles.fluencyText,
              fluency.tone === 'good' && styles.textOk,
              fluency.tone === 'mid' && styles.textWeak,
              fluency.tone === 'low' && styles.textMissing,
            ]}
          >
            {fluency.text}
          </Text>
        </Animated.View>
      )}

      {selectedWord ? (
        <View style={styles.tipBox}>
          <Text style={[styles.tipText, rtl && styles.tipTextRtl]}>{buildTip(selectedWord, rtl)}</Text>
        </View>
      ) : hasIssues ? (
        <Text style={styles.hintText}>
          {rtl
            ? 'روی کلمات زرد یا قرمز بزن تا تلفظ درست رو بشنوی'
            : 'Tap yellow or red words to hear pronunciation'}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignSelf: 'stretch', alignItems: 'center', gap: 10 },
  wordsRow: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    alignItems: 'flex-start', columnGap: 7, rowGap: 10, direction: 'ltr',
  },
  wordCol: { alignItems: 'center', gap: 2 },
  chip: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, borderWidth: 1.5, borderColor: 'transparent' },
  chipOk: { backgroundColor: 'rgba(16, 185, 129, 0.12)' },
  chipWeak: { backgroundColor: '#FEF3C7', borderColor: '#FCD34D' },
  chipMissing: { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
  chipSelected: { borderColor: '#181615' },
  wordText: { fontFamily: FONT_FAMILY.bold, fontSize: 24, lineHeight: 34 },
  textOk: { color: '#0E7C5B' },
  textWeak: { color: '#B45309' },
  textMissing: { color: '#DC2626' },
  textStrike: { textDecorationLine: 'line-through' },
  heardLabel: { fontFamily: FONT_FAMILY.regular, fontSize: 11, fontStyle: 'italic', color: '#991B1B' },
  fluencyPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  fluencyGood: { backgroundColor: 'rgba(16, 185, 129, 0.12)' },
  fluencyMid: { backgroundColor: '#FEF3C7' },
  fluencyLow: { backgroundColor: '#FEE2E2' },
  fluencyText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, textAlign: 'center' },
  tipBox: {
    alignSelf: 'stretch', backgroundColor: '#FFF7ED', borderRadius: 14,
    borderWidth: 1, borderColor: '#FED7AA', paddingHorizontal: 14, paddingVertical: 9,
  },
  tipText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, lineHeight: 21, color: '#9A3412', textAlign: 'left' },
  tipTextRtl: { textAlign: 'right' },
  hintText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, lineHeight: 19, color: '#78716C', textAlign: 'center' },
});
