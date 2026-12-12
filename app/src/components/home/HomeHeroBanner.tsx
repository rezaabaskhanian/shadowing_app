import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Mic } from 'lucide-react-native';
import { ProgressRing } from '../ProgressRing';
import { FONT_FAMILY } from '../../theme/typography';

const DEFAULT_HERO_IMAGE = require('../../assets/hero/slide_1.jpg');

interface HomeHeroBannerProps {
  onContinue: () => void;
  ctaText?: string;
  heroImageUri?: any;
  sceneTitle?: string;
  pathBadge?: string;
  progressPercent?: number;
  remainingMinutes?: number;
  rtl?: boolean;
}

export const HomeHeroBanner: React.FC<HomeHeroBannerProps> = ({
  onContinue,
  ctaText,
  heroImageUri,
  sceneTitle,
  pathBadge,
  progressPercent = 0,
  remainingMinutes = 10,
  rtl = false,
}) => {
  let heroSource: any = DEFAULT_HERO_IMAGE;
  if (typeof heroImageUri === 'number') {
    heroSource = heroImageUri;
  } else if (typeof heroImageUri === 'string' && heroImageUri.startsWith('http')) {
    heroSource = { uri: heroImageUri };
  } else if (typeof heroImageUri === 'object' && heroImageUri?.uri) {
    heroSource = heroImageUri;
  }

  const buttonText = ctaText || (rtl ? 'ادامه مکالمه' : 'Continue Session');
  const rr = rtl ? styles.rowReverse : undefined;

  return (
    <TouchableOpacity style={styles.card} onPress={onContinue} activeOpacity={0.92}>
      <Image source={heroSource} style={StyleSheet.absoluteFill} resizeMode="cover" />

      {/* Dark editorial bottom gradient overlay */}
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="editorialHeroFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#181615" stopOpacity="0.12" />
            <Stop offset="0.45" stopColor="#181615" stopOpacity="0.45" />
            <Stop offset="1" stopColor="#181615" stopOpacity="0.92" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#editorialHeroFade)" />
      </Svg>

      {/* Top Badges: Path/Scene Badge + Minutes */}
      <View style={[styles.topRow, rr]}>
        <View style={[styles.badgePill, rr]}>
          <View style={styles.coralDot} />
          <Text style={styles.badgeText} numberOfLines={1}>
            {pathBadge ||
              (rtl
                ? `صحنه امروز • ${remainingMinutes} دقیقه`
                : `Today's Scene • ${remainingMinutes} min`)}
          </Text>
        </View>

        <View style={styles.minPill}>
          <Text style={styles.minText}>{remainingMinutes} min</Text>
        </View>
      </View>

      {/* Bottom Title + Progress Ring + Full-Width Coral CTA */}
      <View style={styles.bottomWrap}>
        <View style={[styles.titleProgressRow, rr]}>
          <View style={[styles.titleCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={styles.kicker}>
              {rtl ? 'گوش بده ← سایه‌گویی کن ← بساز' : 'Listen → Shadow → Build'}
            </Text>
            <Text
              style={[styles.sceneTitle, { textAlign: rtl ? 'right' : 'left' }]}
              numberOfLines={1}
            >
              {sceneTitle || (rtl ? 'شروع مکالمه واقعی' : 'Real Conversation')}
            </Text>
          </View>

          <View style={styles.ringBadge}>
            <ProgressRing
              percent={progressPercent}
              size={48}
              strokeWidth={4.5}
              color="#FF4D15"
              trackColor="rgba(255,255,255,0.25)"
            >
              <Text style={styles.ringText}>{progressPercent}%</Text>
            </ProgressRing>
          </View>
        </View>

        <TouchableOpacity style={[styles.ctaBtn, rr]} onPress={onContinue} activeOpacity={0.88}>
          <Mic size={15} color="#FFFFFF" strokeWidth={2.3} />
          <Text style={styles.ctaText}>{buttonText}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    height: 256,
    marginHorizontal: 16,
    marginBottom: 18,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#181615',
    justifyContent: 'space-between',
    padding: 16,
    shadowColor: '#181615',
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(24, 22, 21, 0.62)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    flexShrink: 1,
  },
  minPill: {
    backgroundColor: 'rgba(24, 22, 21, 0.62)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  minText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#FFFFFF',
  },
  coralDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF4D15',
  },
  badgeText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#FFFFFF',
  },
  bottomWrap: {
    gap: 12,
  },
  titleProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  kicker: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.82)',
  },
  sceneTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 20,
    color: '#FFFFFF',
  },
  ringBadge: {
    backgroundColor: 'rgba(24,22,21,0.45)',
    borderRadius: 26,
    padding: 2,
  },
  ringText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  ctaBtn: {
    height: 46,
    borderRadius: 999,
    backgroundColor: '#FF4D15',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#FF4D15',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});
