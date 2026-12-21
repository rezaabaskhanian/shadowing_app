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
  activeWeekTitle?: string;
  activeWeekFree?: boolean;
  doneLessons?: number;
  totalLessons?: number;
}

export const PathProgressCard: React.FC<PathProgressCardProps> = ({
  pathTitle,
  totalWeeks,
  activeWeekPos,
  percent,
  rtl,
  activeWeekTitle,
  activeWeekFree,
  doneLessons,
  totalLessons,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const pathMeta = totalWeeks > 0
    ? rtl
      ? `مسیر ${formatNum(totalWeeks, true)} هفته‌ای`
      : `${totalWeeks}-week path`
    : pathTitle;
  const weekTag = rtl
    ? `هفته ${formatNum(activeWeekPos, true)}${activeWeekFree ? ' رایگان' : ''}`
    : `Week ${activeWeekPos}${activeWeekFree ? ' free' : ''}`;
  const countLabel = typeof doneLessons === 'number' && typeof totalLessons === 'number' && totalLessons > 0
    ? rtl
      ? `${formatNum(doneLessons, true)} از ${formatNum(totalLessons, true)} درس`
      : `${doneLessons} of ${totalLessons} lessons`
    : '';
  const pct = totalLessons && totalLessons > 0 && typeof doneLessons === 'number'
    ? (doneLessons / totalLessons) * 100
    : percent;

  return (
    <View style={styles.wrap}>
      <View style={[styles.topRow, rr]}>
        <Text style={styles.eyebrow} numberOfLines={1}>{`${pathMeta} · ${weekTag}`}</Text>
        {!!countLabel && <Text style={styles.count}>{countLabel}</Text>}
      </View>
      {!!activeWeekTitle && (
        <Text style={[styles.title, ta]} numberOfLines={2}>{activeWeekTitle}</Text>
      )}
      <View style={[styles.track, rr]}>
        <View style={[styles.fill, { width: `${Math.min(100, Math.max(4, pct))}%` }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { paddingTop: 4, paddingBottom: 18, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  eyebrow: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#C2410C' },
  count: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#78716C' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 21, lineHeight: 30, color: '#181615' },
  track: { flexDirection: 'row', height: 4, borderRadius: 999, backgroundColor: '#EFECE6', overflow: 'hidden', marginTop: 2 },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#FF440A' },
});
