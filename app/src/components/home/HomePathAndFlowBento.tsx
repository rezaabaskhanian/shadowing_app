import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, Compass } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';
import type { DailyFlowState } from '../../data/dailyFlow';
import type { PathSummary } from '../../api/path';

const CORAL = '#FF4D15';
const CORAL_SOFT = '#FFF0EB';
const INK = '#181615';
const MUTED = '#6B6560';
const BORDER = '#EFECE6';

interface HomePathAndFlowBentoProps {
  path?: PathSummary;
  onPressPath: () => void;
  flow?: DailyFlowState;
  onStartShadowing?: () => void;
  onStartLab?: () => void;
  onStartRecall?: () => void;
  rtl: boolean;
}

/**
 * کارت فشرده‌ی «شروع مسیر ۸ هفته‌ای» زیر بنر اصلی خانه
 * با آیکون قطب‌نما، وضعیت هفته و جلسه، لینک شروع/ادامه و نوار پیشرفت
 */
export const HomePathAndFlowBento: React.FC<HomePathAndFlowBentoProps> = ({
  path,
  onPressPath,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  const started = !!path?.started;
  const percent =
    started && path?.weeks_total
      ? Math.round((path.weeks_done / path.weeks_total) * 100)
      : 0;

  const title = started
    ? path?.title_fa || (rtl ? 'مسیر ۸ هفته‌ای من' : 'My 8-Week Path')
    : rtl
    ? 'شروع مسیر ۸ هفته‌ای'
    : 'Start 8-Week Path';

  const subtitle = path?.next
    ? rtl
      ? `هفته ${path.next.week_position} · جلسه ${path.next.session_no}`
      : `Week ${path.next.week_position} · Session ${path.next.session_no}`
    : rtl
    ? 'هفته ۱ · جلسه ۱'
    : 'Week 1 · Session 1';

  const actionLabel = started
    ? rtl
      ? 'ادامه'
      : 'Continue'
    : rtl
    ? 'شروع'
    : 'Start';

  return (
    <TouchableOpacity style={styles.card} onPress={onPressPath} activeOpacity={0.88}>
      <View style={[styles.topRow, rr]}>
        <View style={[styles.leftCluster, rr]}>
          <View style={styles.iconWrap}>
            <Compass size={18} color={CORAL} strokeWidth={2.2} />
          </View>
          <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.title, ta]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.subtitle, ta]} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        </View>

        <View style={[styles.actionWrap, rr]}>
          <Text style={styles.actionText}>{actionLabel}</Text>
          <Chevron size={14} color={CORAL} strokeWidth={2.4} />
        </View>
      </View>

      <View style={[styles.progressRow, rr]}>
        <View style={[styles.track, rr]}>
          <View style={[styles.fill, { width: `${Math.max(percent, 3)}%` }]} />
        </View>
        <Text style={styles.percentText}>{percent}%</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDER,
    marginHorizontal: 16,
    marginBottom: 14,
    paddingHorizontal: 15,
    paddingVertical: 14,
    gap: 12,
    shadowColor: INK,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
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
  textRight: {
    textAlign: 'right',
  },
  textLeft: {
    textAlign: 'left',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: CORAL_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14.5,
    color: INK,
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: MUTED,
  },
  actionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  actionText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: CORAL,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    height: 4.5,
    borderRadius: 999,
    backgroundColor: BORDER,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: CORAL,
  },
  percentText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: MUTED,
  },
});
