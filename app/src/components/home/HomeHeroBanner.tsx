import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Clock, Play } from 'lucide-react-native';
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
  heroImageUri,
  sceneTitle,
  sceneDescription,
  remainingMinutes = 4,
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
  const mins = Math.max(3, Math.min(12, remainingMinutes || 4));
  const durationText = rtl ? `${toFa(mins)} دقیقه` : `${mins} min`;
  const isFaTitle = /[\u0600-\u06FF]/.test(sceneTitle || '');

  return (
    <TouchableOpacity style={styles.card} onPress={onContinue} activeOpacity={0.93}>
      <Image source={heroSource} style={styles.cover} resizeMode="cover" />

      <View style={styles.body}>
        <View style={[styles.metaRow, rr]}>
          <View style={styles.labelPill}>
            <Text style={styles.labelText}>{rtl ? 'درس بعدی تو' : 'Your next lesson'}</Text>
          </View>
          <View style={[styles.durationRow, rr]}>
            <Clock size={12.5} color="#78716C" />
            <Text style={styles.duration}>{durationText}</Text>
          </View>
        </View>

        <Text
          style={[
            styles.sceneTitle,
            isFaTitle ? styles.textRight : styles.textLeft,
            { writingDirection: isFaTitle ? 'rtl' : 'ltr' },
          ]}
          numberOfLines={1}
        >
          {sceneTitle || 'Introducing Yourself'}
        </Text>

        <Text style={[styles.description, ta]} numberOfLines={2}>
          {sceneDescription ||
            (rtl ? 'خودت را در یک مکالمه واقعی معرفی کن.' : 'Introduce yourself in a real conversation.')}
        </Text>

        <TouchableOpacity style={[styles.ctaBtn, rr]} onPress={onContinue} activeOpacity={0.88}>
          <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={styles.ctaText}>{rtl ? 'شروع درس' : 'Start lesson'}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    marginHorizontal: 18,
    marginBottom: 18,
    gap: 14,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cover: {
    width: '100%',
    height: 164,
    borderRadius: 18,
    backgroundColor: '#EFECE6',
  },
  body: {
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  labelPill: {
    backgroundColor: '#FCEEE8',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  labelText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#F0440A',
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  duration: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#6B6560',
  },
  sceneTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 21,
    lineHeight: 28,
    color: '#181615',
  },
  description: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: '#57534E',
  },
  ctaBtn: {
    marginTop: 4,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#F0440A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#F0440A',
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  ctaText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
});
