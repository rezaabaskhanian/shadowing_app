import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, AudioLines, Volume2 } from 'lucide-react-native';

import type { WordTimingEntry } from '../../../data/scenarios';
import { FONT_FAMILY } from '../../../theme/typography';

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
  rtl, fullText, wordTimings, currentTimeSeconds, playing,
  playbackRate, translation, showMeaning, onToggleSpeed, onReplay, onNext,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const words = useMemo(() => fullText.trim().split(/\s+/).filter(Boolean), [fullText]);
  const speedLabel = `${Number(playbackRate.toFixed(2))}x`;

  const activeWordIdx = useMemo(() => {
    if (!playing || words.length === 0) return -1;
    if (wordTimings && wordTimings.length === words.length) return findActiveTimingIndex(wordTimings, currentTimeSeconds);
    if (currentTimeSeconds <= 0) return -1;
    const estTotal = Math.max(1.4, words.length * 0.38) / Math.max(0.5, playbackRate);
    return Math.min(words.length - 1, Math.floor((currentTimeSeconds / estTotal) * words.length));
  }, [playing, words.length, wordTimings, currentTimeSeconds, playbackRate]);

  return (
    <View style={styles.wrap}>
      <View style={[styles.topRow, rr]}>
        <View style={[styles.statusPill, rr]}>
          <AudioLines size={13} color="#B8320A" strokeWidth={2.2} />
          <Text style={styles.statusText}>
            {rtl ? 'هم‌زمان با گوینده تکرار کن' : 'Speak along with audio'}
          </Text>
        </View>
        <TouchableOpacity style={styles.speedPill} onPress={onToggleSpeed} activeOpacity={0.8}>
          <Text style={styles.speedText}>{speedLabel}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.wordsRow}>
          {words.map((word, i) => {
            const isActive = i === activeWordIdx;
            const isUpcoming = activeWordIdx >= 0 && i > activeWordIdx;
            return (
              <View key={`${i}-${word}`} style={[styles.wordChip, isActive && styles.wordChipActive]}>
                <Text style={[styles.wordText, isActive && styles.wordTextActive, isUpcoming && styles.wordTextUpcoming]}>
                  {word}
                </Text>
              </View>
            );
          })}
        </View>

        {showMeaning && !!translation && (
          <Text style={[styles.meaningText, rtl && styles.textRight]}>{translation}</Text>
        )}

        <View style={[styles.cardFooter, rr]}>
          <TouchableOpacity style={[styles.playPill, rr]} onPress={onReplay} activeOpacity={0.8}>
            <Volume2 size={15} color="#181615" strokeWidth={2.2} />
            <Text style={styles.playPillText}>{rtl ? 'پخش صوت' : 'Play'}</Text>
          </TouchableOpacity>

          <Text style={styles.hintText}>{rtl ? 'تلفظ شمرده' : 'Clear pace'}</Text>
        </View>
      </View>

      {!playing && (
        <TouchableOpacity style={[styles.readyBtn, rr]} onPress={onNext} activeOpacity={0.82}>
          <Text style={styles.readyBtnText}>{rtl ? 'آماده‌ام، بعدی' : 'Ready, next'}</Text>
          {rtl ? <ArrowLeft size={15} color="#181615" /> : <ArrowRight size={15} color="#181615" />}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  wrap: { gap: 12, width: '100%' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  statusText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  speedPill: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  speedText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#181615' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6',
    padding: 20, gap: 16,
    shadowColor: '#181615', shadowOpacity: 0.03, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  wordsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4, rowGap: 6, direction: 'ltr' },
  wordChip: { paddingHorizontal: 4, paddingVertical: 2, borderRadius: 8 },
  wordChipActive: { backgroundColor: '#FCEEE8' },
  wordText: { fontFamily: FONT_FAMILY.bold, fontSize: 23, lineHeight: 35, color: '#181615' },
  wordTextActive: { color: '#B8320A' },
  wordTextUpcoming: { color: '#78716C' },
  meaningText: { fontFamily: FONT_FAMILY.regular, fontSize: 14, lineHeight: 22, color: '#57534E' },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 },
  playPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  playPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#181615' },
  hintText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  readyBtn: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#EFECE6', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9, marginTop: 4 },
  readyBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#181615' },
});
