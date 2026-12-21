import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing, FadeIn, interpolate, runOnJS, useAnimatedStyle,
  useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';
import { Volume2 } from 'lucide-react-native';

import { MAX_LEVEL, type BoxWord } from '../../data/VocabContext';
import { FONT_FAMILY } from '../../theme/typography';
import { ttsStopThenSpeak } from '../SceneScreen/sceneTts';

const SWIPE_THRESHOLD = 120;
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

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

  useEffect(() => {
    flipProgress.value = withTiming(flipped ? 1 : 0, { duration: 460, easing: Easing.inOut(Easing.cubic) });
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
    return { transform: [{ perspective: 1100 }, { scale }, { rotateY: `${interpolate(flipProgress.value, [0, 1], [0, 180])}deg` }] };
  });

  const backStyle = useAnimatedStyle(() => {
    const scale = interpolate(flipProgress.value, [0, 0.5, 1], [1, 0.96, 1]);
    return { transform: [{ perspective: 1100 }, { scale }, { rotateY: `${interpolate(flipProgress.value, [0, 1], [180, 360])}deg` }] };
  });

  const knowLabelStyle = useAnimatedStyle(() => ({ opacity: interpolate(translateX.value, [10, SWIPE_THRESHOLD], [0, 1]) }));
  const forgotLabelStyle = useAnimatedStyle(() => ({ opacity: interpolate(translateX.value, [-SWIPE_THRESHOLD, -10], [1, 0]) }));
  const levelLabel = rtl ? `${labels.level} ${toFa(item.level)} از ${toFa(MAX_LEVEL)}` : `${labels.level} ${item.level}/${MAX_LEVEL}`;

  const renderTopRow = () => (
    <View style={[styles.cardTopRow, rtl && styles.rowReverse]}>
      <Text style={styles.levelText}>{levelLabel}</Text>
      <TouchableOpacity style={styles.speakBtn} hitSlop={8} activeOpacity={0.8} onPress={() => ttsStopThenSpeak(item.word)}>
        <Volume2 size={18} color="#181615" />
      </TouchableOpacity>
    </View>
  );

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View entering={FadeIn.duration(340).easing(Easing.out(Easing.cubic))} style={[styles.cardWrap, cardStyle]}>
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
          </View>
          <View style={styles.footer}>
            <Text style={styles.footerHint}>{labels.tapToReveal}</Text>
          </View>
        </Animated.View>

        <Animated.View style={[styles.face, styles.card, backStyle]} pointerEvents={flipped ? 'auto' : 'none'}>
          {renderTopRow()}
          <View style={styles.center}>
            <Text style={styles.backWord}>{item.word}</Text>
            <Text style={styles.meaning}>{item.meaning}</Text>
          </View>
          <View style={styles.footer}>
            {!!item.example ? (
              <Text style={styles.example} numberOfLines={2}>“{item.example}”</Text>
            ) : (
              <Text style={styles.footerHint}>{rtl ? 'برای مرور بعدی انتخاب کن' : 'Choose below to continue'}</Text>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  cardWrap: { width: '100%', height: 390, position: 'relative' },
  face: { ...StyleSheet.absoluteFill, backfaceVisibility: 'hidden', justifyContent: 'space-between' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 28, borderWidth: 1, borderColor: '#EFECE6', padding: 22,
    shadowColor: '#181615', shadowOpacity: 0.04, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  levelText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#9A4320' },
  speakBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, gap: 10 },
  word: { fontFamily: FONT_FAMILY.bold, fontSize: 34, color: '#181615', textAlign: 'center', writingDirection: 'ltr' },
  backWord: { fontFamily: FONT_FAMILY.medium, fontSize: 17, color: '#6B6560', textAlign: 'center', writingDirection: 'ltr' },
  meaning: { fontFamily: FONT_FAMILY.bold, fontSize: 28, lineHeight: 38, color: '#181615', textAlign: 'center' },
  footer: { borderTopWidth: 1, borderTopColor: '#EFECE6', paddingTop: 16, alignItems: 'center' },
  footerHint: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#78716C', textAlign: 'center' },
  example: { fontFamily: FONT_FAMILY.medium, fontSize: 14, lineHeight: 21, color: '#181615', textAlign: 'center', writingDirection: 'ltr' },
  swipeLabel: { position: 'absolute', top: 22, zIndex: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  knowLabel: { left: 20, backgroundColor: '#0E7C5B' },
  forgotLabel: { right: 20, backgroundColor: '#A5364A' },
  swipeText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#FFFFFF' },
});
