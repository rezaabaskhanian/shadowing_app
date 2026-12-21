import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Mic } from 'lucide-react-native';
import { FONT_FAMILY } from '../../theme/typography';

const DEFAULT_HERO_IMAGE = require('../../assets/hero/slide_1.jpg');

const toFa = (v: number | string): string =>
  String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface HomeHeroBannerProps {
  onContinue: () => void;
  ctaText?: string;
  heroImageUri?: any;
  sceneTitle?: string;
  sceneDescription?: string;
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
  sceneDescription,
  pathBadge,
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

  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const durationText = rtl ? `${toFa(remainingMinutes)} دقیقه` : `${remainingMinutes} min`;
  const eyebrowText = pathBadge || (rtl ? 'صحنه پیشنهادی' : 'Up next');
  const buttonText = ctaText || (rtl ? 'ادامه تمرین' : 'Continue');
  const isFaTitle = /[\u0600-\u06FF]/.test(sceneTitle || '');

  return (
    <TouchableOpacity style={styles.card} onPress={onContinue} activeOpacity={0.92}>
      <View style={[styles.topRow, rr]}>
        <Image source={heroSource} style={styles.thumb} resizeMode="cover" />

        <View style={[styles.metaCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <View style={[styles.badgeRow, rr]}>
            <View style={styles.badge}>
              <Text style={styles.badgeText} numberOfLines={1}>
                {eyebrowText}
              </Text>
            </View>
            <Text style={styles.duration}>{durationText}</Text>
          </View>

          <Text
            style={[
              styles.sceneTitle,
              isFaTitle ? styles.textRight : styles.textLeft,
              { writingDirection: isFaTitle ? 'rtl' : 'ltr' },
            ]}
            numberOfLines={1}
          >
            {sceneTitle || (rtl ? 'شروع مکالمه واقعی' : 'Real Conversation')}
          </Text>

          <Text style={[styles.description, ta]} numberOfLines={1}>
            {sceneDescription || (rtl ? 'تمرین مکالمه و تلفظ روزمره' : 'Daily speaking & pronunciation')}
          </Text>
        </View>
      </View>

      <TouchableOpacity style={[styles.ctaBtn, rr]} onPress={onContinue} activeOpacity={0.88}>
        <Mic size={16} color="#181615" strokeWidth={2.3} />
        <Text style={styles.ctaText}>{buttonText}</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 15,
    marginHorizontal: 18,
    marginBottom: 18,
    gap: 14,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: 16,
    backgroundColor: '#EFECE6',
  },
  metaCol: {
    flex: 1,
    gap: 5,
    minWidth: 0,
  },
  badgeRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    backgroundColor: '#FCEEE8',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#B8320A',
  },
  duration: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#6B6560',
  },
  sceneTitle: {
    alignSelf: 'stretch',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 19,
    lineHeight: 26,
    color: '#181615',
  },
  description: {
    alignSelf: 'stretch',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    color: '#6B6560',
  },
  ctaBtn: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#F24E1E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#F24E1E',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  ctaText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14.5,
    color: '#181615',
  },
});
