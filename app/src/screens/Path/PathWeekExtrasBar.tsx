import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, Headphones, Layers, Lock, Mic } from 'lucide-react-native';

import type { PathItem, PathWeek } from '../../api/path';
import { FONT_FAMILY } from '../../theme/typography';
import { formatNum, getWeekBonusItems } from './pathHelpers';

interface PathWeekExtrasBarProps {
  week: PathWeek;
  numPos: string;
  isSubscribed: boolean;
  rtl: boolean;
  onOpenItem: (week: PathWeek, item: PathItem) => void;
  onOpenLeitner: (week: PathWeek) => void;
  onOpenPaywall: () => void;
}

export const PathWeekExtrasBar: React.FC<PathWeekExtrasBarProps> = ({
  week,
  numPos,
  isSubscribed,
  rtl,
  onOpenItem,
  onOpenLeitner,
  onOpenPaywall,
}) => {
  const { podcast, speaking } = getWeekBonusItems(week);
  const hasBonus = Boolean(podcast || speaking);
  const locked = !isSubscribed && !week.is_free;

  const leitnerTitle = rtl
    ? `مرور لایتنر هفته ${numPos} (اختیاری)`
    : `Week ${week.position} Leitner review (optional)`;
  const leitnerTime = rtl ? `${formatNum(10, true)} دقیقه` : '10 min';

  const renderPill = (
    item: PathItem,
    label: string,
    IconComponent: typeof Headphones
  ) => {
    const iconColor = item.done ? '#059669' : '#C2410C';
    return (
      <TouchableOpacity
        style={[styles.bonusPill, rtl && styles.rowReverse]}
        onPress={() => (locked ? onOpenPaywall() : onOpenItem(week, item))}
        activeOpacity={0.82}
      >
        <View style={[styles.bonusMain, rtl && styles.rowReverse]}>
          <IconComponent size={15} color={iconColor} />
          <Text style={styles.bonusText} numberOfLines={1}>
            {label}
          </Text>
        </View>
        {item.done ? (
          <Check size={14} color="#059669" strokeWidth={2.5} />
        ) : locked ? (
          <Lock size={13} color="#78716C" />
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <>
      {hasBonus && (
        <View style={[styles.bonusRow, rtl && styles.rowReverse]}>
          {podcast &&
            renderPill(
              podcast,
              rtl ? 'پادکست هفته' : 'Weekly podcast',
              Headphones
            )}
          {speaking &&
            renderPill(speaking, rtl ? 'صحبت آزاد' : 'Free speaking', Mic)}
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.leitnerBar,
          hasBonus && styles.leitnerBarTight,
          rtl && styles.rowReverse,
        ]}
        onPress={() => onOpenLeitner(week)}
        activeOpacity={0.82}
      >
        <View style={[styles.leitnerGroup, rtl && styles.rowReverse]}>
          <Layers size={16} color="#57534E" />
          <Text style={styles.leitnerText} numberOfLines={1}>
            {leitnerTitle}
          </Text>
        </View>
        <Text style={styles.leitnerTime}>{leitnerTime}</Text>
      </TouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  bonusRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 8,
  },
  bonusPill: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EAE5DC',
    backgroundColor: '#FCFBF9',
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  bonusMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  bonusText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12.5,
    color: '#181615',
    flexShrink: 1,
  },
  leitnerBar: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EAE5DC',
    backgroundColor: '#FCFBF9',
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  leitnerBarTight: { marginTop: 8 },
  leitnerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  leitnerText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    color: '#181615',
    flexShrink: 1,
  },
  leitnerTime: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#78716C',
  },
});
