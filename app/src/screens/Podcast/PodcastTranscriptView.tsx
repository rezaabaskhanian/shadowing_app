import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Play, Repeat } from 'lucide-react-native';
import type { SharedValue } from 'react-native-reanimated';

import { absUrl } from '../../api/config';
import type { PodcastLine } from '../../api/podcasts';
import { KaraokeText } from '../../components/KaraokeText';
import { FONT_FAMILY } from '../../theme/typography';

interface PodcastTranscriptViewProps {
  lines: PodcastLine[];
  activeIdx: number;
  coverUrl?: string;
  description?: string;
  showTranslation: boolean;
  repeatLine: boolean;
  repeatStartMs: number;
  positionSV: SharedValue<number>;
  rtl: boolean;
  onToggleTranslation: () => void;
  onSeekToLine: (startMs: number) => void;
  onLoopLine: (line: PodcastLine) => void;
  onLineLayout: (idx: number, y: number) => void;
}

export const PodcastTranscriptView: React.FC<PodcastTranscriptViewProps> = ({
  lines,
  activeIdx,
  coverUrl,
  description,
  showTranslation,
  repeatLine,
  repeatStartMs,
  positionSV,
  rtl,
  onToggleTranslation,
  onSeekToLine,
  onLoopLine,
  onLineLayout,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  return (
    <View style={styles.wrap}>
      <View style={[styles.metaStrip, rr]}>
        <View style={[styles.metaInfo, rr]}>
          {!!coverUrl && <Image source={{ uri: absUrl(coverUrl) }} style={styles.miniCover} resizeMode="cover" />}
          {!!description && (
            <Text style={[styles.metaDesc, ta]} numberOfLines={2}>
              {description}
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={[styles.trPill, showTranslation && styles.trPillActive]}
          onPress={onToggleTranslation}
          activeOpacity={0.8}
        >
          <Text style={[styles.trText, showTranslation && styles.trTextActive]}>
            {rtl ? 'ترجمه' : 'Translate'}
          </Text>
        </TouchableOpacity>
      </View>

      {lines.map((line, i) => {
        const isActive = i === activeIdx;
        const isLooping = repeatLine && repeatStartMs === line.start_ms;

        return (
          <TouchableOpacity
            key={line.id ?? i}
            onLayout={(e) => onLineLayout(i, e.nativeEvent.layout.y)}
            style={isActive ? styles.activeCard : [styles.lineRow, i > 0 && i !== activeIdx + 1 && styles.hairline]}
            onPress={() => onSeekToLine(line.start_ms)}
            activeOpacity={0.82}
          >
            <View style={[styles.lineTop, rr]}>
              <Text style={isActive ? styles.activeSpeaker : styles.speaker}>{line.speaker}</Text>
              {isActive ? (
                <TouchableOpacity
                  style={[styles.loopBtn, isLooping && styles.loopBtnActive, rr]}
                  onPress={() => onLoopLine(line)}
                  activeOpacity={0.78}
                >
                  <Repeat size={12} color={isLooping ? '#FFFFFF' : '#B8320A'} strokeWidth={2.2} />
                  <Text style={[styles.loopText, isLooping && styles.loopTextActive]}>
                    {rtl ? 'تکرار' : 'Loop'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.playHint, rr]}>
                  <Play size={12} color="#6B6560" />
                  <Text style={styles.playHintText}>{rtl ? 'پخش' : 'Play'}</Text>
                </View>
              )}
            </View>

            {isActive ? (
              <KaraokeText
                text={line.text}
                startMs={line.start_ms}
                endMs={line.end_ms}
                positionMs={positionSV}
                textStyle={styles.activeText}
              />
            ) : (
              <Text style={styles.lineText}>{line.text}</Text>
            )}

            {showTranslation && !!line.translation_fa && (
              <Text style={[styles.translation, ta]}>{line.translation_fa}</Text>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { paddingTop: 4 },
  metaStrip: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 12, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#EFECE6', marginBottom: 14,
  },
  metaInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniCover: { width: 42, height: 42, borderRadius: 10, backgroundColor: '#EFECE6' },
  metaDesc: { flex: 1, fontFamily: FONT_FAMILY.regular, fontSize: 12.5, lineHeight: 19, color: '#57534E' },
  trPill: { paddingHorizontal: 13, paddingVertical: 6, borderRadius: 999, backgroundColor: '#F2EFEA', borderWidth: 1, borderColor: '#E8E3DC' },
  trPillActive: { backgroundColor: '#FFF0EB', borderColor: '#FFD6C4' },
  trText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#3F3B37' },
  trTextActive: { color: '#C2410C' },
  activeCard: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6',
    padding: 18, marginBottom: 10, gap: 10,
    shadowColor: '#181615', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2,
  },
  lineRow: { paddingVertical: 15, paddingHorizontal: 4, gap: 8 },
  hairline: { borderTopWidth: 1, borderTopColor: '#EFECE6' },
  lineTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  activeSpeaker: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#A33E1A', writingDirection: 'ltr' },
  speaker: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#6B6560', writingDirection: 'ltr' },
  loopBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  loopBtnActive: { backgroundColor: '#E84C22' },
  loopText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#B8320A' },
  loopTextActive: { color: '#FFFFFF' },
  playHint: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  playHintText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  activeText: { fontFamily: FONT_FAMILY.bold, fontSize: 21, lineHeight: 31, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  lineText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 15.5, lineHeight: 23, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  translation: { fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 20, color: '#6B6560', marginTop: 2 },
});

