import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, Gauge, Volume2 } from 'lucide-react-native';

import type { WordTimingEntry } from '../../../data/scenarios';
import { FONT_FAMILY } from '../../../theme/typography';
import { stitchStyles } from './StitchShadowingStyles';

interface StitchKaraokeCardProps {
  rtl: boolean;
  fullText: string;
  wordTimings?: WordTimingEntry[];
  currentTimeSeconds: number;
  playing: boolean;
  playbackRate: number;
  translation?: string;
  showMeaning: boolean;
  onToggleSpeed: () => void;
  onReplay: () => void;
  onNext: () => void;
}

function findActiveTimingIndex(timings: WordTimingEntry[], t: number): number {
  let idx = -1;
  for (let i = 0; i < timings.length; i++) {
    if (t >= timings[i].start) idx = i;
    else break;
  }
  return idx;
}

export const StitchKaraokeCard: React.FC<StitchKaraokeCardProps> = ({
  rtl,
  fullText,
  wordTimings,
  currentTimeSeconds,
  playing,
  playbackRate,
  translation,
  showMeaning,
  onToggleSpeed,
  onReplay,
  onNext,
}) => {
  const words = useMemo(() => fullText.trim().split(/\s+/).filter(Boolean), [fullText]);
  const speedLabel = `${Number(playbackRate.toFixed(2))}x`;

  const activeWordIdx = useMemo(() => {
    if (!playing || words.length === 0) return -1;
    if (wordTimings && wordTimings.length === words.length) {
      return findActiveTimingIndex(wordTimings, currentTimeSeconds);
    }
    if (currentTimeSeconds <= 0) return -1;
    const estTotal = Math.max(1.4, words.length * 0.38) / Math.max(0.5, playbackRate);
    return Math.min(words.length - 1, Math.floor((currentTimeSeconds / estTotal) * words.length));
  }, [playing, words.length, wordTimings, currentTimeSeconds, playbackRate]);

  return (
    <View style={stitchStyles.card}>
      <View style={stitchStyles.cardTopRow}>
        <TouchableOpacity
          style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}
          onPress={onToggleSpeed}
          activeOpacity={0.8}
        >
          <Gauge size={14} color="#3F3B37" />
          <Text style={stitchStyles.softPillText}>{speedLabel}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[stitchStyles.softPill, rtl && stitchStyles.rowReverse]}
          onPress={onReplay}
          activeOpacity={0.8}
        >
          <Volume2 size={15} color="#181615" />
          <Text style={stitchStyles.softPillText}>{rtl ? 'پخش صوت' : 'Play'}</Text>
        </TouchableOpacity>
      </View>

      <View style={stitchStyles.cardCenter}>
        <View style={stitchStyles.structurePill}>
          <Text style={stitchStyles.structurePillText}>
            {rtl ? 'هم‌زمان با صدای گوینده تکرار کن' : 'Speak along with the audio'}
          </Text>
        </View>

        <View style={styles.wordsRow}>
          {words.map((word, i) => {
            const isActive = i === activeWordIdx;
            const isUpcoming = activeWordIdx >= 0 && i > activeWordIdx;
            return (
              <View key={`${i}-${word}`} style={[styles.wordChip, isActive && styles.wordChipActive]}>
                <Text
                  style={[
                    styles.wordText,
                    isActive && styles.wordTextActive,
                    isUpcoming && styles.wordTextUpcoming,
                  ]}
                >
                  {word}
                </Text>
              </View>
            );
          })}
        </View>

        {showMeaning && !!translation && (
          <Text style={[styles.meaningText, rtl && stitchStyles.textRight]}>{translation}</Text>
        )}

        {!playing && (
          <TouchableOpacity
            style={[styles.readyBtn, rtl && stitchStyles.rowReverse]}
            onPress={onNext}
            activeOpacity={0.85}
          >
            <Text style={styles.readyBtnText}>{rtl ? 'آماده‌ام، بعدی' : 'Ready, next'}</Text>
            {rtl ? <ArrowLeft size={16} color="#181615" /> : <ArrowRight size={16} color="#181615" />}
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.bottomSpacer} />
    </View>
  );
};

const styles = StyleSheet.create({
  wordsRow: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    alignItems: 'center', columnGap: 6, rowGap: 8, direction: 'ltr',
  },
  wordChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10 },
  wordChipActive: { backgroundColor: '#FFF0EB' },
  wordText: { fontFamily: FONT_FAMILY.bold, fontSize: 26, lineHeight: 40, color: '#181615' },
  wordTextActive: { color: '#FF4512' },
  wordTextUpcoming: { color: '#A8A29E' },
  meaningText: {
    fontFamily: FONT_FAMILY.medium, fontSize: 16.5, lineHeight: 26,
    color: '#57534E', textAlign: 'center',
  },
  readyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4,
    paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999,
    backgroundColor: '#F4F1EC', borderWidth: 1, borderColor: '#E5DFD5',
  },
  readyBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
  bottomSpacer: { height: 6 },
});

