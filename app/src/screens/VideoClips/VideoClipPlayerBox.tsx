import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import Video, { type VideoRef } from 'react-native-video';
import { Play } from 'lucide-react-native';

import { absUrl } from '../../api/config';

interface VideoClipPlayerBoxProps {
  videoRef: React.RefObject<VideoRef | null>;
  videoUrl: string;
  height: number;
  visible: boolean;
  isWatch: boolean;
  paused: boolean;
  muted: boolean;
  positionMs: number;
  durationSec: number;
  onTogglePlay: () => void;
  onProgress: (e: { currentTime: number }) => void;
  onEnd: () => void;
  onError: () => void;
}

export const VideoClipPlayerBox: React.FC<VideoClipPlayerBoxProps> = ({
  videoRef,
  videoUrl,
  height,
  visible,
  isWatch,
  paused,
  muted,
  positionMs,
  durationSec,
  onTogglePlay,
  onProgress,
  onEnd,
  onError,
}) => {
  const pct = durationSec > 0 ? Math.min(100, (positionMs / (durationSec * 1000)) * 100) : 0;

  return (
    <View style={[styles.wrap, { height }, !visible && styles.hidden]}>
      <Video
        ref={videoRef}
        source={{ uri: absUrl(videoUrl) }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        paused={paused || !visible}
        muted={muted}
        progressUpdateInterval={100}
        onProgress={onProgress}
        onEnd={onEnd}
        onError={onError}
      />

      {isWatch && (
        <TouchableOpacity style={styles.overlay} onPress={onTogglePlay} activeOpacity={0.9}>
          {paused && (
            <View style={styles.playCircle}>
              <Play size={28} color="#181615" fill="#181615" style={styles.playOffset} />
            </View>
          )}
        </TouchableOpacity>
      )}

      {visible && durationSec > 0 && (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${pct}%` }]} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#181615',
    marginBottom: 8,
  },
  hidden: { height: 0, marginBottom: 0, overflow: 'hidden' },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  playCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOffset: { marginLeft: 3 },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  fill: { height: '100%', backgroundColor: '#E84C22' },
});

