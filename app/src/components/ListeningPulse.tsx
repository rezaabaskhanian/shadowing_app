import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const BAR_TARGETS = [16, 26, 18, 28, 14];
const BAR_DURATIONS = [320, 420, 360, 460, 340];

const WaveBar: React.FC<{ active: boolean; maxH: number; duration: number; delay: number }> = ({
  active,
  maxH,
  duration,
  delay,
}) => {
  const height = useSharedValue(6);

  useEffect(() => {
    if (active) {
      height.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(maxH, { duration, easing: Easing.inOut(Easing.ease) }),
            withTiming(7, { duration: duration * 0.9, easing: Easing.inOut(Easing.ease) }),
          ),
          -1,
          true,
        ),
      );
    } else {
      height.value = withTiming(6, { duration: 180 });
    }
  }, [active, delay, duration, height, maxH]);

  const animStyle = useAnimatedStyle(() => ({ height: height.value }));
  return <Animated.View style={[styles.bar, animStyle]} />;
};

export const MicPulseRing: React.FC<{ active: boolean; size: number; color?: string }> = ({
  active,
  size,
  color = '#DC2626',
}) => {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (active) {
      progress.value = 0;
      progress.value = withRepeat(
        withTiming(1, { duration: 1150, easing: Easing.out(Easing.ease) }),
        -1,
        false,
      );
    } else {
      progress.value = withTiming(0, { duration: 180 });
    }
  }, [active, progress]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: active ? (1 - progress.value) * 0.45 : 0,
    transform: [{ scale: 1 + progress.value * 0.48 }],
  }));

  if (!active) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        ringStyle,
      ]}
    />
  );
};

export const ListeningWaveStrip: React.FC<{ active: boolean }> = ({ active }) => {
  if (!active) return null;
  return (
    <View style={styles.waveRow} pointerEvents="none">
      {BAR_TARGETS.map((maxH, idx) => (
        <WaveBar
          key={idx}
          active={active}
          maxH={maxH}
          duration={BAR_DURATIONS[idx]}
          delay={idx * 65}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
  },
  waveRow: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginBottom: 8,
  },
  bar: {
    width: 4,
    borderRadius: 999,
    backgroundColor: '#DC2626',
  },
});

