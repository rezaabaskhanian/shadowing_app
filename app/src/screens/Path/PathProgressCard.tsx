import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FONT_FAMILY } from '../../theme/typography';
import { formatNum } from './pathHelpers';

interface PathProgressCardProps {
  pathTitle: string;
  totalWeeks: number;
  activeWeekPos: number;
  percent: number;
  rtl: boolean;
}

export const PathProgressCard: React.FC<PathProgressCardProps> = ({
  pathTitle,
  totalWeeks,
  activeWeekPos,
  percent,
  rtl,
}) => {
  const headline =
    totalWeeks > 0
      ? rtl
        ? `مسیر ${formatNum(totalWeeks, true)} هفته‌ای`
        : `${totalWeeks}-week path`
      : pathTitle;
  const subLabel =
    totalWeeks > 0
      ? rtl
        ? `هفته ${formatNum(activeWeekPos, true)} از ${formatNum(totalWeeks, true)}`
        : `Week ${activeWeekPos} of ${totalWeeks}`
      : '';

  return (
    <View style={styles.card}>
      <View style={[styles.topRow, rtl && styles.rowReverse]}>
        <Text style={styles.headline} numberOfLines={1}>
          {headline}
        </Text>
        {!!subLabel && <Text style={styles.subLabel}>{subLabel}</Text>}
      </View>
      <View style={[styles.track, rtl && styles.rowReverse]}>
        <View style={[styles.fill, { width: `${Math.min(100, Math.max(0, percent))}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    marginBottom: 14,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  headline: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
  },
  subLabel: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#78716C',
  },
  track: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 999,
    backgroundColor: '#EFECE6',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#F24E1E',
  },
});

