import React, { useEffect } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedProgressFillProps {
  percent: number;
  style?: StyleProp<ViewStyle>;
  duration?: number;
}

export const AnimatedProgressFill: React.FC<AnimatedProgressFillProps> = ({
  percent,
  style,
  duration = 360,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const widthPct = useSharedValue(clamped);

  useEffect(() => {
    widthPct.value = withTiming(clamped, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [clamped, duration, widthPct]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  return <Animated.View style={[style, animStyle]} />;
};

