import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookMarked, Check, ChevronLeft, ChevronRight, Mic, Zap } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

const CORAL = '#FF4D15';
const CORAL_SOFT = '#FFF0EB';
const EMERALD = '#0E7C5B';
const EMERALD_SOFT = '#E9F7F1';
const INK = '#181615';
const MUTED = '#6B6560';
const BORDER = '#EFECE6';

interface HomeTodayPlanCardProps {
  sceneTitle?: string;
  sceneProgress?: number;
  shadowingDone: boolean;
  recallDone: boolean;
  onPressPath: () => void;
  onStartShadowing: () => void;
  onStartRecall: () => void;
  onOpenLeitner: () => void;
  rtl: boolean;
}

/**
 * کارت یکپارچه‌ی «برنامه امروز» مطابق طرح Editorial Luxury:
 * ۱) سایه‌گویی صحنه روز
 * ۲) یادآوری فعال ۵ ثانیه‌ای
 * ۳) مرور سریع لایتنر
 */
export const HomeTodayPlanCard: React.FC<HomeTodayPlanCardProps> = ({
  sceneTitle,
  sceneProgress = 0,
  shadowingDone,
  recallDone,
  onPressPath,
  onStartShadowing,
  onStartRecall,
  onOpenLeitner,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <View style={styles.section}>
      {/* هدر: برنامه امروز ۱۵ دقیقه + نقشه ۸ هفته‌ای */}
      <View style={[styles.headerRow, rr]}>
        <View style={[styles.headerTitleGroup, rr]}>
          <Text style={styles.headerTitle}>
            {rtl ? 'برنامه امروز' : "Today's Plan"}
          </Text>
          <Text style={styles.headerDuration}>
            {rtl ? '۱۵ دقیقه' : '15 min'}
          </Text>
        </View>

        <TouchableOpacity style={[styles.pathLink, rr]} onPress={onPressPath} activeOpacity={0.8}>
          <Text style={styles.pathLinkText}>
            {rtl ? 'نقشه ۸ هفته‌ای' : '8-Week Map'}
          </Text>
          <Chevron size={13} color={CORAL} strokeWidth={2.4} />
        </TouchableOpacity>
      </View>

      {/* کارت ۳ ردیفی */}
      <View style={styles.card}>
        {/* ردیف ۱: سایه‌گویی صحنه روز */}
        <TouchableOpacity style={[styles.row, rr]} onPress={onStartShadowing} activeOpacity={0.8}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: shadowingDone ? EMERALD_SOFT : CORAL_SOFT },
            ]}
          >
            {shadowingDone ? (
              <View style={styles.checkCircle}>
                <Check size={12} color="#FFFFFF" strokeWidth={3} />
              </View>
            ) : (
              <Mic size={17} color={CORAL} strokeWidth={2.2} />
            )}
          </View>

          <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.rowTitle, ta]} numberOfLines={1}>
              {rtl ? 'سایه‌گویی صحنه روز' : "Today's Scene Shadowing"}
            </Text>
            <Text style={[styles.rowSub, ta]} numberOfLines={1}>
              {shadowingDone
                ? rtl
                  ? `${sceneProgress}٪ • ${sceneTitle || 'صحنه امروز'} انجام شده`
                  : `${sceneProgress}% • ${sceneTitle || 'Today'} completed`
                : sceneTitle || (rtl ? 'شروع تمرین مکالمه' : 'Start shadowing practice')}
            </Text>
          </View>

          <Chevron size={16} color="#A39D96" />
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* ردیف ۲: یادآوری فعال ۵ ثانیه‌ای */}
        <TouchableOpacity style={[styles.row, rr]} onPress={onStartRecall} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: recallDone ? EMERALD_SOFT : CORAL_SOFT }]}>
            {recallDone ? (
              <View style={styles.checkCircle}>
                <Check size={12} color="#FFFFFF" strokeWidth={3} />
              </View>
            ) : (
              <Zap size={17} color={CORAL} fill={CORAL} />
            )}
          </View>

          <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.rowTitle, ta]} numberOfLines={1}>
              {rtl ? 'یادآوری فعال ۵ ثانیه‌ای' : '5-Second Active Recall'}
            </Text>
            <Text style={[styles.rowSub, ta]} numberOfLines={1}>
              {rtl ? '۵ جمله از صحنه امروز • ۵ دقیقه' : '5 lines from today • 5 min'}
            </Text>
          </View>

          {recallDone ? (
            <Chevron size={16} color="#A39D96" />
          ) : (
            <View style={styles.startPill}>
              <Text style={styles.startPillText}>{rtl ? 'شروع' : 'Start'}</Text>
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* ردیف ۳: مرور سریع لایتنر */}
        <TouchableOpacity style={[styles.row, rr]} onPress={onOpenLeitner} activeOpacity={0.8}>
          <View style={[styles.iconBox, { backgroundColor: INK }]}>
            <BookMarked size={16} color={CORAL} strokeWidth={2.2} />
          </View>

          <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.rowTitle, ta]} numberOfLines={1}>
              {rtl ? 'مرور سریع لایتنر' : 'Quick Leitner Review'}
            </Text>
            <Text style={[styles.rowSub, ta]} numberOfLines={1}>
              {rtl ? 'لغات و اصطلاحات آماده مرور • ۴ دقیقه' : 'Saved words & idioms ready • 4 min'}
            </Text>
          </View>

          <Chevron size={16} color="#A39D96" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 10,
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: INK,
  },
  headerDuration: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: MUTED,
  },
  pathLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  pathLinkText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: CORAL,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    paddingVertical: 6,
    shadowColor: INK,
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  divider: {
    height: 1,
    backgroundColor: BORDER,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: EMERALD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: INK,
  },
  rowSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: MUTED,
  },
  startPill: {
    backgroundColor: CORAL_SOFT,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  startPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: CORAL,
  },
});

