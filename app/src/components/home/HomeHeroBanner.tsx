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

  const rr = rtl ? styles.rowReverse : undefined;
  const durationText = rtl ? `${toFa(remainingMinutes)} دقیقه` : `${remainingMinutes} min`;
  const eyebrowText = pathBadge || (rtl ? 'صحنه پیشنهادی' : 'Up next');
  const buttonText = ctaText || (rtl ? 'شروع این صحنه' : 'Start this scene');
  const hasRealProgress = progressPercent > 0;
  const clampedPct = Math.min(100, Math.max(0, Math.round(progressPercent)));
  const isFaTitle = /[\u0600-\u06FF]/.test(sceneTitle || '');

  return (
    <TouchableOpacity style={styles.card} onPress={onContinue} activeOpacity={0.92}>
      <Image source={heroSource} style={styles.image} resizeMode="cover" />

      <View style={[styles.metaRow, rr]}>
        <Text style={[styles.eyebrow, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
          {eyebrowText}
        </Text>
        <Text style={styles.duration}>{durationText}</Text>
      </View>

      <Text
        style={[
          styles.sceneTitle,
          isFaTitle ? styles.textRight : styles.textLeft,
          { writingDirection: isFaTitle ? 'rtl' : 'ltr' },
        ]}
        numberOfLines={2}
      >
        {sceneTitle || (rtl ? 'شروع مکالمه واقعی' : 'Real Conversation')}
      </Text>

      {!!sceneDescription && (
        <Text style={[styles.description, rtl ? styles.textRight : styles.textLeft]} numberOfLines={2}>
          {sceneDescription}
        </Text>
      )}

      {hasRealProgress && (
        <View style={[styles.progressRow, rr]}>
          <View style={[styles.progressTrack, rr]}>
            <View style={[styles.progressFill, { width: `${clampedPct}%` }]} />
          </View>
          <Text style={styles.progressLabel}>
            {rtl ? `${toFa(clampedPct)}٪` : `${clampedPct}%`}
          </Text>
        </View>
      )}

      <TouchableOpacity style={[styles.ctaBtn, rr]} onPress={onContinue} activeOpacity={0.88}>
        <Mic size={16} color="#181615" strokeWidth={2.3} />
        <Text style={styles.ctaText}>{buttonText}</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    marginHorizontal: 18,
    marginBottom: 16,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  image: {
    width: '100%',
    height: 174,
    borderRadius: 16,
    backgroundColor: '#EFECE6',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 12,
  },
  eyebrow: {
    flex: 1,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: '#C2410C',
  },
  duration: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#78716C',
  },
  sceneTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 21,
    lineHeight: 28,
    color: '#181615',
    marginTop: 5,
  },
  description: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: '#6B6560',
    marginTop: 4,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  progressTrack: {
    flex: 1,
    flexDirection: 'row',
    height: 5,
    borderRadius: 999,
    backgroundColor: '#EFECE6',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#F24E1E',
  },
  progressLabel: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11.5,
    color: '#78716C',
  },
  ctaBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#F24E1E',
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#F24E1E',
    shadowOpacity: 0.22,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  ctaText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
  },
});
