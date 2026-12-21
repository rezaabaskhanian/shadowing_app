import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Pause, Play, Repeat, RotateCcw, RotateCw } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

const RATES = [0.5, 0.75, 1, 1.25];

const formatClock = (ms: number) => {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
};

interface PodcastPlayerBarProps {
  ready: boolean;
  playing: boolean;
  positionMs: number;
  durationMs: number;
  rate: number;
  repeatLine: boolean;
  canRepeat: boolean;
  bottomInset: number;
  rtl: boolean;
  onTogglePlay: () => void;
  onSeekBy: (deltaSec: number) => void;
  onChangeRate: (nextRate: number) => void;
  onToggleRepeat: () => void;
}

export const PodcastPlayerBar: React.FC<PodcastPlayerBarProps> = ({
  ready,
  playing,
  positionMs,
  durationMs,
  rate,
  repeatLine,
  canRepeat,
  bottomInset,
  rtl,
  onTogglePlay,
  onSeekBy,
  onChangeRate,
  onToggleRepeat,
}) => {
  const safeDur = Math.max(1, durationMs);
  const pct = Math.min(100, Math.max(0, (positionMs / safeDur) * 100));

  const cycleRate = () => {
    const idx = RATES.indexOf(rate);
    const next = RATES[(idx + 1) % RATES.length];
    onChangeRate(next);
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottomInset, 12) + 8 }]}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>

      <View style={styles.timesRow}>
        <Text style={styles.timeText}>{formatClock(positionMs)}</Text>
        <Text style={styles.timeText}>{formatClock(safeDur)}</Text>
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity style={styles.pillBtn} onPress={cycleRate} activeOpacity={0.8}>
          <Text style={styles.rateText}>{`${rate.toFixed(rate % 1 === 0 ? 1 : 2)}x`}</Text>
        </TouchableOpacity>

        <View style={styles.centerControls}>
          <TouchableOpacity style={styles.seekBtn} onPress={() => onSeekBy(-10)} disabled={!ready} activeOpacity={0.75}>
            <RotateCcw size={21} color="#181615" strokeWidth={2} />
            <Text style={styles.seekNum}>10</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.playBtn} onPress={onTogglePlay} disabled={!ready} activeOpacity={0.86}>
            {!ready ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : playing ? (
              <Pause size={26} color="#FFFFFF" fill="#FFFFFF" />
            ) : (
              <Play size={26} color="#FFFFFF" fill="#FFFFFF" style={styles.playOffset} />
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.seekBtn} onPress={() => onSeekBy(10)} disabled={!ready} activeOpacity={0.75}>
            <RotateCw size={21} color="#181615" strokeWidth={2} />
            <Text style={styles.seekNum}>10</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.pillBtn, styles.repeatPill, repeatLine && styles.repeatPillActive]}
          onPress={onToggleRepeat}
          disabled={!ready || (!canRepeat && !repeatLine)}
          activeOpacity={0.8}
        >
          <Repeat size={13} color={repeatLine ? '#C2410C' : '#3F3B37'} strokeWidth={2.2} />
          <Text style={[styles.repeatText, repeatLine && styles.repeatTextActive]}>
            {rtl ? 'تکرار' : 'Loop'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FAF8F5',
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 8,
  },
  track: { height: 4, borderRadius: 999, backgroundColor: '#EAE5DC', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#E84C22' },
  timesRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timeText: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#6B6560' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  centerControls: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  seekBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  seekNum: { position: 'absolute', fontFamily: FONT_FAMILY.bold, fontSize: 8, color: '#181615', top: 16 },
  playBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E84C22',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E84C22',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  playOffset: { marginLeft: 3 },
  pillBtn: {
    minWidth: 68,
    height: 36,
    borderRadius: 999,
    backgroundColor: '#F2EFEA',
    borderWidth: 1,
    borderColor: '#E8E3DC',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  rateText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#181615' },
  repeatPill: { backgroundColor: '#FFFFFF' },
  repeatPillActive: { backgroundColor: '#FFF0EB', borderColor: '#FFD6C4' },
  repeatText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#3F3B37' },
  repeatTextActive: { color: '#C2410C' },
});

