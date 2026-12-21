import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AudioLines, Mic } from 'lucide-react-native';
import type { SharedValue } from 'react-native-reanimated';

import type { Song } from '../../api/songs';
import { KaraokeText } from '../../components/KaraokeText';
import {
  HiddenLineBar,
  MaskedLine,
  hiddenWordIndexes,
  type MemorizeLevel,
} from '../../components/SongMemorize';
import { FONT_FAMILY } from '../../theme/typography';
import type { SongMode } from './SongHeader';
import { formatSongDuration } from './SongListCards';

interface SongLyricsListProps {
  songId: string;
  lines: NonNullable<Song['lines']>;
  mode: SongMode;
  activeIdx: number;
  upcomingIdx: number;
  longestLine: number;
  memorize: MemorizeLevel;
  showAllFa: boolean;
  shownFa: Set<number>;
  positionSV: SharedValue<number>;
  rtl: boolean;
  onPlayFrom: (startMs: number) => void;
  onToggleFa: (idx: number) => void;
  onLineLayout: (idx: number, y: number) => void;
  onContainerLayout: (y: number) => void;
}

export const SongLyricsList: React.FC<SongLyricsListProps> = ({
  songId,
  lines,
  mode,
  activeIdx,
  upcomingIdx,
  longestLine,
  memorize,
  showAllFa,
  shownFa,
  positionSV,
  rtl,
  onPlayFrom,
  onToggleFa,
  onLineLayout,
  onContainerLayout,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const isSing = mode === 'sing';

  return (
    <View style={styles.list} onLayout={(e) => onContainerLayout(e.nativeEvent.layout.y)}>
      {lines.map((l, i) => {
        const isActive = i === activeIdx;
        const showFa = showAllFa || shownFa.has(i);
        const words = l.text.split(/\s+/).filter(Boolean);

        return (
          <View key={i} onLayout={(e) => onLineLayout(i, e.nativeEvent.layout.y)}>
            <TouchableOpacity
              style={isActive ? styles.activeCard : styles.lineRow}
              onPress={() => onPlayFrom(l.start_ms)}
              onLongPress={() => onToggleFa(i)}
              disabled={isSing}
              activeOpacity={0.78}
            >
              {isActive && (
                <View style={[styles.badgeRow, rr]}>
                  <View style={[styles.statusPill, rr]}>
                    {isSing ? (
                      <Mic size={12} color="#B8320A" strokeWidth={2.3} />
                    ) : (
                      <AudioLines size={12} color="#B8320A" strokeWidth={2.3} />
                    )}
                    <Text style={styles.statusText}>
                      {isSing
                        ? rtl
                          ? 'نوبت خواندن شما'
                          : 'Your turn'
                        : rtl
                          ? 'در حال پخش'
                          : 'Playing'}
                    </Text>
                  </View>
                  <Text style={styles.timeHint}>
                    {isSing
                      ? rtl
                        ? 'برای راهنمایی ضربه بزنید'
                        : 'Tap for hint'
                      : formatSongDuration(l.start_ms / 1000)}
                  </Text>
                </View>
              )}

              {memorize === 100 ? (
                <HiddenLineBar
                  startMs={l.start_ms}
                  endMs={l.end_ms}
                  positionMs={positionSV}
                  active={isActive}
                  upcoming={i === upcomingIdx}
                  accent="#E84C22"
                  lengthRatio={0.25 + 0.75 * (l.text.length / longestLine)}
                  rtl={rtl}
                />
              ) : memorize > 0 ? (
                <MaskedLine
                  text={l.text}
                  hidden={hiddenWordIndexes(words, memorize, `${songId}:${i}`)}
                  textStyle={StyleSheet.flatten([
                    isActive ? styles.activeText : styles.lineText,
                  ])}
                  accent="#E84C22"
                />
              ) : isActive ? (
                <KaraokeText
                  text={l.text}
                  startMs={l.start_ms}
                  endMs={l.end_ms}
                  positionMs={positionSV}
                  textStyle={styles.activeText}
                />
              ) : (
                <Text style={styles.lineText}>{l.text}</Text>
              )}

              {showFa && !!l.translation_fa && (
                <Text style={[styles.translation, ta]}>{l.translation_fa}</Text>
              )}
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  list: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 24, gap: 6 },
  activeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 18,
    gap: 10,
    marginVertical: 6,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  lineRow: { paddingVertical: 10, paddingHorizontal: 4, gap: 5 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FCEEE8',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#B8320A' },
  timeHint: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#6B6560' },
  activeText: { fontFamily: FONT_FAMILY.bold, fontSize: 19, lineHeight: 30, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  lineText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 15.5, lineHeight: 24, color: '#6B6560', writingDirection: 'ltr', textAlign: 'left' },
  translation: { fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 20, color: '#6B6560', marginTop: 2 },
});
