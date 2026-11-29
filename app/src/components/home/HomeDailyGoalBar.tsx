import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, Flame, Play } from 'lucide-react-native';

import { COLORS, SPACING } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';

const DAILY_MINI_GOAL = 3;

interface HomeDailyGoalBarProps {
  todayCount: number;
  onStartPractice: () => void;
  rtl: boolean;
}

/**
 * نوار هدف کوچک و قابل‌لمس امروز («۳ جمله بگو»):
 * جلوگیری از خستگی وسط درس‌های طولانی و ایجاد حس موفقیت سریع در روز اول و دوم.
 */
export const HomeDailyGoalBar: React.FC<HomeDailyGoalBarProps> = ({
  todayCount,
  onStartPractice,
  rtl,
}) => {
  const done = Math.min(todayCount, DAILY_MINI_GOAL);
  const completed = done >= DAILY_MINI_GOAL;
  const pct = Math.round((done / DAILY_MINI_GOAL) * 100);
  const row = rtl ? styles.rowReverse : undefined;
  const tr = rtl ? styles.textRight : undefined;

  const toDigits = (n: number) =>
    rtl ? String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]) : String(n);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.card, completed && styles.cardDone]}
        activeOpacity={0.88}
        onPress={onStartPractice}
      >
        <View style={[styles.topRow, row]}>
          <View style={[styles.titleRow, row]}>
            {completed ? (
              <CheckCircle2 size={18} color="#059669" />
            ) : (
              <Flame size={18} color={COLORS.primary} />
            )}
            <Text style={[styles.title, completed && styles.titleDone, tr]}>
              {completed
                ? (rtl ? 'هدف ۳ دقیقه‌ای امروز کامل شد! 🎉' : 'Today’s 3-Sentence Goal Complete! 🎉')
                : (rtl ? 'مأموریت ۳ دقیقه‌ای امروز' : 'Today’s 3-Minute Mission')}
            </Text>
          </View>

          <View style={[styles.countPill, completed && styles.countPillDone]}>
            <Text style={[styles.countText, completed && styles.countTextDone]}>
              {rtl ? `${toDigits(done)} از ${toDigits(DAILY_MINI_GOAL)} جمله` : `${done}/${DAILY_MINI_GOAL}`}
            </Text>
          </View>
        </View>

        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              completed && styles.fillDone,
              { width: `${Math.max(done > 0 ? 15 : 4, pct)}%` },
            ]}
          />
        </View>

        {!completed && (
          <View style={[styles.bottomRow, row]}>
            <Text style={[styles.hint, tr]}>
              {rtl
                ? `فقط ${toDigits(DAILY_MINI_GOAL - done)} جمله تا تکمیل مأموریت امروز`
                : `${DAILY_MINI_GOAL - done} more sentences to finish today`}
            </Text>
            <View style={[styles.goPill, row]}>
              <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.goText}>{rtl ? 'شروع' : 'Go'}</Text>
            </View>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.l,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F0EBE3',
    padding: 13,
    gap: 8,
    ...SHADOWS.level1,
  },
  cardDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: COLORS.text,
  },
  titleDone: {
    color: '#166534',
  },
  countPill: {
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  countPillDone: {
    backgroundColor: '#DCFCE7',
  },
  countText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: COLORS.primary,
  },
  countTextDone: {
    color: '#15803D',
  },
  track: {
    height: 7,
    backgroundColor: '#F3EFE6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  fillDone: {
    backgroundColor: '#16A34A',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  hint: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  goPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  goText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
});
