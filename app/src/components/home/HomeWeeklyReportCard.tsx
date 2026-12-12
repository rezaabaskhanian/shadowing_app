import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

interface HomeWeeklyReportCardProps {
  minutes: number;
  sessions: number;
  activeDays: number;
  fluency: number;
  growthPct: number;
  onPress: () => void;
  rtl: boolean;
}

export const HomeWeeklyReportCard: React.FC<HomeWeeklyReportCardProps> = ({
  sessions,
  activeDays,
  fluency,
  growthPct,
  onPress,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const isPositive = growthPct > 0;
  const pillBg = isPositive ? '#E9F7F1' : '#FFF0EB';
  const pillColor = isPositive ? '#0E7C5B' : '#FF4D15';

  return (
    <TouchableOpacity style={[styles.card, rr]} onPress={onPress} activeOpacity={0.88}>
      <View style={[styles.titleWrap, rr]}>
        <View style={styles.iconWrap}>
          <TrendingUp size={17} color="#0E7C5B" strokeWidth={2.2} />
        </View>
        <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={styles.title} numberOfLines={1}>
            {rtl ? 'کارنامه این هفته' : 'Weekly Report'}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {rtl
              ? `${sessions} جلسه در ${activeDays} روز • روان‌گویی ${fluency}٪`
              : `${sessions} sessions in ${activeDays} days • Fluency ${fluency}%`}
          </Text>
        </View>
      </View>

      {growthPct !== 0 ? (
        <View style={[styles.growthPill, rr, { backgroundColor: pillBg }]}>
          <Text style={[styles.growthText, { color: pillColor }]}>
            {isPositive ? `+${growthPct}%` : `${growthPct}%`}
          </Text>
          <Chevron size={12} color={pillColor} strokeWidth={2.4} />
        </View>
      ) : (
        <Chevron size={16} color="#A39D96" />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginHorizontal: 16,
    marginBottom: 14,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  textCol: {
    flex: 1,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: '#E9F7F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: '#6B6560',
    marginTop: 2,
  },
  growthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  growthText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
  },
});
