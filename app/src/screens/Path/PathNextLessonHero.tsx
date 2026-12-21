import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Play } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';
import { formatNum } from './pathHelpers';

interface PathNextLessonHeroProps {
  lessonNo: number;
  title: string;
  subtitle?: string;
  minutes: number;
  started: boolean;
  rtl: boolean;
  onPress: () => void;
}

export const PathNextLessonHero: React.FC<PathNextLessonHeroProps> = ({
  lessonNo,
  title,
  subtitle,
  minutes,
  started,
  rtl,
  onPress,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const badge = rtl
    ? `درس ${formatNum(lessonNo, true)} · بعدی`
    : `Lesson ${lessonNo} · Next`;
  const duration = rtl
    ? `${formatNum(minutes, true)} دقیقه`
    : `${minutes} min`;
  const ctaLabel = started
    ? rtl ? 'ادامه درس' : 'Continue lesson'
    : rtl ? 'شروع درس' : 'Start lesson';

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.92} onPress={onPress}>
      <View style={[styles.topRow, rr]}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
        <Text style={styles.duration}>{duration}</Text>
      </View>

      <Text style={[styles.title, { writingDirection: 'ltr', textAlign: 'left' }]} numberOfLines={2}>
        {title}
      </Text>

      {!!subtitle && (
        <Text style={[styles.subtitle, ta]} numberOfLines={2}>
          {subtitle}
        </Text>
      )}

      <TouchableOpacity style={[styles.ctaBtn, rr]} activeOpacity={0.88} onPress={onPress}>
        <Play size={14} color="#181615" fill="#181615" />
        <Text style={styles.ctaText}>{ctaLabel}</Text>
      </TouchableOpacity>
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
    padding: 20,
    marginBottom: 14,
    gap: 8,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  badge: {
    backgroundColor: '#FFF0EB',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  badgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#C2410C',
  },
  duration: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#78716C',
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 28,
    lineHeight: 36,
    color: '#181615',
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 21,
    color: '#6B6560',
  },
  ctaBtn: {
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FF440A',
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
  },
});

