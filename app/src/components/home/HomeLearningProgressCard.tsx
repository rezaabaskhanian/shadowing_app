import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { FONT_FAMILY } from '../../theme/typography';

interface HomeLearningProgressCardProps {
  pathLabel?: string;
  progressPercent: number;
  onPress?: () => void;
  rtl: boolean;
}

const toFa = (v: number | string): string =>
  String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const HomeLearningProgressCard: React.FC<HomeLearningProgressCardProps> = ({
  pathLabel,
  progressPercent,
  onPress,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const pct = Math.max(8, Math.min(100, Math.round(progressPercent || 12)));
  const totalWeeks = 12;
  const currentWeek = Math.max(1, Math.min(totalWeeks, Math.ceil((pct / 100) * totalWeeks)));
  const completedWeeks = Math.max(0, currentWeek - 1);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.86}
    >
      <View style={[styles.topRow, rr]}>
        <View style={[styles.labelGroup, rr]}>
          <Text style={styles.pathTitle} numberOfLines={1}>
            {pathLabel || (rtl ? 'مسیر فعلی: A1 → A2' : 'Current path: A1 → A2')}
          </Text>
        </View>
        <View style={[styles.weekRow, rr]}>
          <Text style={styles.weekText}>
            {rtl
              ? `هفته ${toFa(currentWeek)} از ${toFa(totalWeeks)}`
              : `Week ${currentWeek} of ${totalWeeks}`}
          </Text>
          {onPress && <Chevron size={15} color="#78716C" />}
        </View>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }, rtl && styles.fillRtl]} />
      </View>

      <View style={[styles.bottomRow, rr]}>
        <Text style={styles.subText}>
          {rtl
            ? `${toFa(completedWeeks)} هفته تکمیل‌شده`
            : `${completedWeeks} weeks completed`}
        </Text>
        <Text style={styles.pctText}>{rtl ? `${toFa(pct)}٪` : `${pct}%`}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginHorizontal: 18,
    marginBottom: 14,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  labelGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  pathTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  weekText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: '#57534E',
  },
  track: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#EFECE6',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#F0440A',
  },
  fillRtl: {
    alignSelf: 'flex-end',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: '#78716C',
  },
  pctText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#F0440A',
  },
});

