import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Download, Mic, Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward, Square } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';
import { formatSongDuration } from './SongListCards';

interface SongListenBarProps {
  playing: boolean;
  positionMs: number;
  durationSec: number;
  bottomInset: number;
  onTrackLayout: (w: number) => void;
  onSeekFraction: (x: number) => void;
  onPrev: () => void;
  onBack10: () => void;
  onTogglePlay: () => void;
  onFwd10: () => void;
  onNext: () => void;
}

export const SongListenBar: React.FC<SongListenBarProps> = ({
  playing, positionMs, durationSec, bottomInset,
  onTrackLayout, onSeekFraction, onPrev, onBack10, onTogglePlay, onFwd10, onNext,
}) => {
  const durMs = Math.max(1, durationSec * 1000);
  const pct = Math.min(100, Math.max(0, (positionMs / durMs) * 100));

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottomInset, 12) + 8 }]}>
      <TouchableOpacity
        activeOpacity={1}
        onLayout={(e) => onTrackLayout(e.nativeEvent.layout.width || 1)}
        onPress={(e) => onSeekFraction(e.nativeEvent.locationX)}
        style={styles.hit}
      >
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${pct}%` }]} />
        </View>
      </TouchableOpacity>
      <View style={styles.timesRow}>
        <Text style={styles.time}>{formatSongDuration(positionMs / 1000)}</Text>
        <Text style={styles.time}>{formatSongDuration(durationSec)}</Text>
      </View>
      <View style={styles.controls}>
        <TouchableOpacity onPress={onPrev} hitSlop={8}><SkipBack size={21} color="#181615" /></TouchableOpacity>
        <TouchableOpacity onPress={onBack10} hitSlop={8} style={styles.seekBtn}>
          <RotateCcw size={21} color="#181615" />
          <Text style={styles.seekNum}>10</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.playBtn} onPress={onTogglePlay} activeOpacity={0.86}>
          {playing ? <Pause size={24} color="#FFFFFF" fill="#FFFFFF" /> : <Play size={24} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 2 }} />}
        </TouchableOpacity>
        <TouchableOpacity onPress={onFwd10} hitSlop={8} style={styles.seekBtn}>
          <RotateCw size={21} color="#181615" />
          <Text style={styles.seekNum}>10</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onNext} hitSlop={8}><SkipForward size={21} color="#181615" /></TouchableOpacity>
      </View>
    </View>
  );
};

interface SongSingBarProps {
  singStep: 'idle' | 'recording' | 'recorded' | 'replaying';
  hasInstrumental: boolean;
  starting: boolean;
  positionMs: number;
  durationSec: number;
  exporting: boolean;
  exportedTo: string | null;
  bottomInset: number;
  rtl: boolean;
  onStart: () => void;
  onStop: () => void;
  onReplay: () => void;
  onStopReplay: () => void;
  onExport: () => void;
}

export const SongSingBar: React.FC<SongSingBarProps> = ({
  singStep, hasInstrumental, starting, positionMs, durationSec, exporting, exportedTo, bottomInset, rtl,
  onStart, onStop, onReplay, onStopReplay, onExport,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const durMs = Math.max(1, durationSec * 1000);
  const pct = Math.min(100, Math.max(0, (positionMs / durMs) * 100));

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottomInset, 12) + 8 }]}>
      {singStep === 'recording' && (
        <>
          <View style={[styles.recTop, rr]}>
            <View style={[styles.recStatus, rr]}>
              <View style={styles.recDot} />
              <Text style={styles.recLabel}>{rtl ? 'در حال ضبط صدای شما' : 'Recording your voice'}</Text>
            </View>
            <Text style={styles.time}>{`${formatSongDuration(positionMs / 1000)} / ${formatSongDuration(durationSec)}`}</Text>
          </View>
          <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
        </>
      )}

      {starting ? (
        <View style={[styles.wideBtn, styles.disabled]}>
          <ActivityIndicator color="#FFFFFF" />
          <Text style={styles.wideText}>{rtl ? 'در حال آماده‌سازی...' : 'Getting ready...'}</Text>
        </View>
      ) : singStep === 'idle' ? (
        <TouchableOpacity style={[styles.wideBtn, !hasInstrumental && styles.disabled, rr]} onPress={onStart} disabled={!hasInstrumental} activeOpacity={0.86}>
          <Mic size={18} color="#FFFFFF" />
          <Text style={styles.wideText}>{rtl ? 'شروع خواندن و ضبط' : 'Start singing'}</Text>
        </TouchableOpacity>
      ) : singStep === 'recording' ? (
        <TouchableOpacity style={[styles.wideBtn, rr]} onPress={onStop} activeOpacity={0.86}>
          <Square size={15} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={styles.wideText}>{rtl ? 'پایان ضبط' : 'Stop recording'}</Text>
        </TouchableOpacity>
      ) : (
        <View style={[styles.recordedRow, rr]}>
          <TouchableOpacity style={[styles.wideBtn, styles.flex1, rr]} onPress={singStep === 'replaying' ? onStopReplay : onReplay} activeOpacity={0.86}>
            {singStep === 'replaying' ? <Pause size={17} color="#FFFFFF" /> : <Play size={17} color="#FFFFFF" fill="#FFFFFF" />}
            <Text style={styles.wideText}>{singStep === 'replaying' ? (rtl ? 'توقف' : 'Stop') : (rtl ? 'پخش صدای خودم' : 'Play mine')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconPill} onPress={onStart} activeOpacity={0.82}><Mic size={18} color="#181615" /></TouchableOpacity>
          <TouchableOpacity style={styles.iconPill} onPress={onExport} disabled={exporting} activeOpacity={0.82}>
            {exporting ? <ActivityIndicator size="small" color="#181615" /> : <Download size={18} color={exportedTo ? '#0E7C5B' : '#181615'} />}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  flex1: { flex: 1 },
  bar: { backgroundColor: '#FAF8F5', borderTopWidth: 1, borderTopColor: '#EFECE6', paddingHorizontal: 18, paddingTop: 10, gap: 10 },
  hit: { paddingVertical: 6 },
  track: { height: 4, borderRadius: 999, backgroundColor: '#EAE5DC', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#E84C22' },
  timesRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  time: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#6B6560' },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', marginTop: 2 },
  seekBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  seekNum: { position: 'absolute', fontFamily: FONT_FAMILY.bold, fontSize: 8, color: '#181615', top: 14 },
  playBtn: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#E84C22', alignItems: 'center', justifyContent: 'center' },
  recTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recStatus: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E84C22' },
  recLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#B8320A' },
  wideBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  wideText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  disabled: { opacity: 0.5 },
  recordedRow: { flexDirection: 'row', gap: 10 },
  iconPill: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
});

