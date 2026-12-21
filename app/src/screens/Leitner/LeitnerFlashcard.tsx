import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Volume2 } from 'lucide-react-native';

import { MAX_LEVEL, type BoxWord } from '../../data/VocabContext';
import { FONT_FAMILY } from '../../theme/typography';
import { ttsStopThenSpeak } from '../SceneScreen/sceneTts';

const SWIPE_THRESHOLD = 120;
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const levelColors = (level: number) => {
  if (level >= MAX_LEVEL) return { fg: '#059669', bg: '#DCFCE7' };
  if (level >= Math.ceil(MAX_LEVEL / 2)) return { fg: '#2563EB', bg: '#EFF6FF' };
  return { fg: '#C2410C', bg: '#FFF1EC' };
};

interface LeitnerFlashcardProps {
  item: BoxWord;
  flipped: boolean;
  rtl: boolean;
  labels: { knewIt: string; forgotIt: string; level: string; tapToReveal: string };
  onFlip: () => void;
  onSwipeKnow: () => void;
  onSwipeForgot: () => void;
}

export const LeitnerFlashcard: React.FC<LeitnerFlashcardProps> = ({
  item, flipped, rtl, labels, onFlip, onSwipeKnow, onSwipeForgot,
}) => {
  const translateX = useSharedValue(0);
  const flipProgress = useSharedValue(flipped ? 1 : 0);
  const badgeTone = levelColors(item.level);

  useEffect(() => {
    flipProgress.value = withTiming(flipped ? 1 : 0, {
      duration: 460,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [flipped, flipProgress]);

  const pan = Gesture.Pan()
    .enabled(flipped)
    .activeOffsetX([-12, 12])
    .onUpdate((e) => { translateX.value = e.translationX; })
    .onEnd((e) => {
      if (e.translationX > SWIPE_THRESHOLD) {
        translateX.value = withTiming(600, { duration: 220 }, () => { runOnJS(onSwipeKnow)(); });
      } else if (e.translationX < -SWIPE_THRESHOLD) {
        translateX.value = withTiming(-600, { duration: 220 }, () => { runOnJS(onSwipeForgot)(); });
      } else {
        translateX.value = withSpring(0);
      }
    });

  const tap = Gesture.Tap().runOnJS(true).onEnd(() => { onFlip(); });
  const gesture = Gesture.Race(pan, tap);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { rotate: `${interpolate(translateX.value, [-300, 0, 300], [-10, 0, 10])}deg` },
    ],
  }));

  const frontStyle = useAnimatedStyle(() => {
    const scale = interpolate(flipProgress.value, [0, 0.5, 1], [1, 0.96, 1]);
    return {
      transform: [
        { perspective: 1100 },
        { scale },
        { rotateY: `${interpolate(flipProgress.value, [0, 1], [0, 180])}deg` },
      ],
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const scale = interpolate(flipProgress.value, [0, 0.5, 1], [1, 0.96, 1]);
    return {
      transform: [
        { perspective: 1100 },
        { scale },
        { rotateY: `${interpolate(flipProgress.value, [0, 1], [180, 360])}deg` },
      ],
    };
  });

  const knowLabelStyle = useAnimatedStyle(() => ({ opacity: interpolate(translateX.value, [10, SWIPE_THRESHOLD], [0, 1]) }));
  const forgotLabelStyle = useAnimatedStyle(() => ({ opacity: interpolate(translateX.value, [-SWIPE_THRESHOLD, -10], [1, 0]) }));

  const levelLabel = rtl ? `${labels.level} ${toFa(item.level)} از ${toFa(MAX_LEVEL)}` : `${labels.level} ${item.level}/${MAX_LEVEL}`;

  const renderTopRow = () => (
    <View style={[styles.cardTopRow, rtl && styles.rowReverse]}>
      <View style={[styles.levelPill, { backgroundColor: badgeTone.bg }]}>
        <Text style={[styles.levelText, { color: badgeTone.fg }]}>{levelLabel}</Text>
      </View>
      <TouchableOpacity style={styles.speakBtn} hitSlop={8} activeOpacity={0.8} onPress={() => ttsStopThenSpeak(item.word)} accessibilityLabel="Play pronunciation">
        <Volume2 size={17} color="#181615" />
      </TouchableOpacity>
    </View>
  );

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        entering={FadeIn.duration(340).easing(Easing.out(Easing.cubic))}
        style={[styles.cardWrap, cardStyle]}
      >
        <Animated.View style={[styles.swipeLabel, styles.knowLabel, knowLabelStyle]}>
          <Text style={styles.swipeText}>{labels.knewIt}</Text>
        </Animated.View>
        <Animated.View style={[styles.swipeLabel, styles.forgotLabel, forgotLabelStyle]}>
          <Text style={styles.swipeText}>{labels.forgotIt}</Text>
        </Animated.View>

        <Animated.View style={[styles.face, styles.card, frontStyle]} pointerEvents={flipped ? 'none' : 'auto'}>
          {renderTopRow()}
          <View style={styles.center}>
            <Text style={styles.word}>{item.word}</Text>
            <Text style={styles.tapHint}>{labels.tapToReveal}</Text>
          </View>
        </Animated.View>

        <Animated.View style={[styles.face, styles.card, styles.cardBack, backStyle]} pointerEvents={flipped ? 'auto' : 'none'}>
          {renderTopRow()}
          <View style={styles.center}>
            <Text style={styles.backWord}>{item.word}</Text>
            <Text style={styles.meaning}>{item.meaning}</Text>
            {!!item.example && (
              <Text style={styles.example} numberOfLines={2}>
                “{item.example}”
              </Text>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  cardWrap: { flex: 1, maxHeight: 340, minHeight: 250, position: 'relative' },
  face: { ...StyleSheet.absoluteFill, backfaceVisibility: 'hidden' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 18,
    shadowColor: '#181615', shadowOpacity: 0.04, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  cardBack: { backgroundColor: '#FCFBF9', borderColor: '#EAE4DC' },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  levelPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  levelText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5 },
  speakBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F4F1EC', alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, gap: 10 },
  word: { fontFamily: FONT_FAMILY.bold, fontSize: 28, color: '#181615', textAlign: 'center', writingDirection: 'ltr' },
  backWord: { fontFamily: FONT_FAMILY.semiBold, fontSize: 16, color: '#6B6560', textAlign: 'center', writingDirection: 'ltr' },
  meaning: { fontFamily: FONT_FAMILY.bold, fontSize: 24, lineHeight: 34, color: '#181615', textAlign: 'center' },
  example: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 20, color: '#6B6560', textAlign: 'center', writingDirection: 'ltr', marginTop: 6, paddingHorizontal: 6 },
  tapHint: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#78716C', marginTop: 12 },
  swipeLabel: { position: 'absolute', top: 18, zIndex: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  knowLabel: { left: 18, backgroundColor: '#0E7C5B' },
  forgotLabel: { right: 18, backgroundColor: '#DC2626' },
  swipeText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#FFFFFF' },
});
