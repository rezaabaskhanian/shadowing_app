import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BarChart3, ChevronLeft, ChevronRight, Flame, TrendingUp } from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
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
  minutes,
  sessions,
  activeDays,
  fluency,
  growthPct,
  onPress,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.88}>
      <View style={[styles.headerRow, rr]}>
        <View style={[styles.titleWrap, rr]}>
          <View style={styles.iconWrap}>
            <BarChart3 size={17} color={COLORS.primary} />
          </View>
          <View style={rtl ? styles.alignEnd : styles.alignStart}>
            <Text style={styles.title}>{rtl ? 'کارنامه پیشرفت این هفته' : 'Weekly Progress Report'}</Text>
            <Text style={styles.subtitle}>
              {rtl
                ? `${minutes} دقیقه تمرین · ${sessions} جلسه در ${activeDays} روز`
                : `${minutes} min practiced · ${sessions} sessions across ${activeDays} days`}
            </Text>
          </View>
        </View>
        <Chevron size={18} color={COLORS.muted} />
      </View>

      <View style={[styles.statsRow, rr]}>
        <View style={styles.statPill}>
          <Flame size={13} color="#EA580C" />
          <Text style={styles.statText}>
            {rtl ? `روان‌گویی ${fluency}%` : `Fluency ${fluency}%`}
          </Text>
        </View>
        {growthPct !== 0 && (
          <View
            style={[
              styles.statPill,
              { backgroundColor: growthPct > 0 ? '#ECFDF5' : '#FEF2F2', borderColor: growthPct > 0 ? '#A7F3D0' : '#FECACA' },
            ]}
          >
            <TrendingUp size={13} color={growthPct > 0 ? '#059669' : '#DC2626'} />
            <Text style={[styles.statText, { color: growthPct > 0 ? '#059669' : '#DC2626' }]}>
              {growthPct > 0
                ? rtl
                  ? `+${growthPct}% بهتر از هفته قبل`
                  : `+${growthPct}% vs last week`
                : rtl
                ? `${growthPct}% نسبت به هفته قبل`
                : `${growthPct}% vs last week`}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 15,
    marginHorizontal: 16,
    marginBottom: 14,
    gap: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFF0EB',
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
    color: '#66605B',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#FFF0EB',
    borderWidth: 1,
    borderColor: '#FFCCBC',
  },
  statText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11.5,
    color: '#C23306',
  },
});

