import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Mic, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react-native';

import { FONT_FAMILY } from '../../../theme/typography';

interface SceneListeningDockProps {
  insetsBottom: number;
  rtl: boolean;
  playing: boolean;
  playbackRate: number;
  onToggleSpeed: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onRestart: () => void;
  onStartShadowing: () => void;
}

export const SceneListeningDock: React.FC<SceneListeningDockProps> = ({
  insetsBottom,
  rtl,
  playing,
  playbackRate,
  onToggleSpeed,
  onPrev,
  onTogglePlay,
  onNext,
  onRestart,
  onStartShadowing,
}) => {
  const speedLabel = `${Number(playbackRate.toFixed(2))}x`;

  return (
    <View style={[styles.dock, { paddingBottom: Math.max(insetsBottom, 14) + 8 }]}>
      <View style={styles.controlsRow}>
        <TouchableOpacity style={styles.pillBtn} onPress={onToggleSpeed} activeOpacity={0.8}>
          <Text style={styles.speedText}>{speedLabel}</Text>
        </TouchableOpacity>

        <View style={styles.centerControls}>
          <TouchableOpacity onPress={onPrev} hitSlop={10} activeOpacity={0.7}>
            <SkipBack size={19} color="#181615" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.playCircle} onPress={onTogglePlay} activeOpacity={0.85}>
            {playing ? (
              <Pause size={21} color="#181615" fill="#181615" />
            ) : (
              <Play size={21} color="#181615" fill="#181615" />
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={onNext} hitSlop={10} activeOpacity={0.7}>
            <SkipForward size={19} color="#181615" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.restartBtn} onPress={onRestart} activeOpacity={0.8}>
          <RotateCcw size={14} color="#181615" />
          <Text style={styles.restartText}>{rtl ? 'از اول' : 'Restart'}</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.ctaBtn} onPress={onStartShadowing} activeOpacity={0.88}>
        <Text style={styles.ctaText}>{rtl ? 'شروع شدوینگ' : 'Start Shadowing'}</Text>
        <Mic size={19} color="#181615" strokeWidth={2.3} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  dock: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
    paddingHorizontal: 18,
    paddingTop: 14,
    gap: 14,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    direction: 'ltr',
  },
  pillBtn: {
    minWidth: 66,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#F4F1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  centerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  playCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F4F1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#F4F1EC',
  },
  restartText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#181615',
  },
  ctaBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#F24E1E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    shadowColor: '#F24E1E',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  ctaText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16.5,
    color: '#181615',
  },
});

