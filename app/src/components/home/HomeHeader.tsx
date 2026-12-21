import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, Flame, Menu } from 'lucide-react-native';
import { FONT_FAMILY } from '../../theme/typography';

interface HomeHeaderProps {
  language?: string;
  onToggleLanguage?: () => void;
  streak: number;
  onOpenStreakInfo: () => void;
  onOpenDrawer?: () => void;
  pathLabel?: string;
  onOpenPath?: () => void;
  rtl: boolean;
}

const toFa = (v: number | string): string =>
  String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const getTimeGreeting = (rtl: boolean): string => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return rtl ? 'صبح بخیر' : 'Good morning';
  if (hour >= 12 && hour < 17) return rtl ? 'ظهر بخیر' : 'Good afternoon';
  if (hour >= 17 && hour < 21) return rtl ? 'عصر بخیر' : 'Good evening';
  return rtl ? 'شب بخیر' : 'Good evening';
};

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  streak,
  onOpenStreakInfo,
  onOpenDrawer,
  pathLabel,
  onOpenPath,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const greetingText = getTimeGreeting(rtl);
  const hasStreak = streak > 0;
  const streakLabel = hasStreak
    ? rtl
      ? `${toFa(streak)} روز`
      : `${streak}d`
    : rtl
      ? 'شروع امروز'
      : 'Start today';
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <View style={[styles.container, rr]}>
      <View style={[styles.titleCol, rtl ? styles.alignEnd : styles.alignStart]}>
        <Text
          style={[
            styles.greeting,
            rtl ? styles.textRight : styles.textLeft,
            { writingDirection: rtl ? 'rtl' : 'ltr' },
          ]}
          numberOfLines={1}
        >
          {greetingText}
        </Text>
        {pathLabel && onOpenPath ? (
          <TouchableOpacity
            style={[styles.pathLink, rr]}
            onPress={onOpenPath}
            activeOpacity={0.75}
            accessibilityLabel={pathLabel}
          >
            <Text style={styles.pathLinkText} numberOfLines={1}>
              {pathLabel}
            </Text>
            <Chevron size={13} color="#C2410C" strokeWidth={2.4} />
          </TouchableOpacity>
        ) : (
          <Text style={styles.brandFallback}>LingoFlow</Text>
        )}
      </View>

      <View style={[styles.actionsRow, rr]}>
        <TouchableOpacity
          style={[styles.streakPill, hasStreak ? styles.streakActive : styles.streakIdle, rr]}
          onPress={onOpenStreakInfo}
          activeOpacity={0.78}
          accessibilityLabel="Streak information"
        >
          {hasStreak && <Flame size={14} color="#B8320A" fill="#E84C22" />}
          <Text style={[styles.streakText, hasStreak && styles.streakTextActive]}>
            {streakLabel}
          </Text>
        </TouchableOpacity>

        {onOpenDrawer && (
          <TouchableOpacity
            style={styles.menuBtn}
            onPress={onOpenDrawer}
            activeOpacity={0.78}
            accessibilityLabel="Menu"
          >
            <Menu size={19} color="#181615" strokeWidth={2.2} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 14,
    gap: 12,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  titleCol: { flex: 1, gap: 2, minWidth: 0 },
  greeting: {
    alignSelf: 'stretch',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 21,
    lineHeight: 30,
    color: '#181615',
  },
  pathLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 2,
  },
  pathLinkText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: '#C2410C',
  },
  brandFallback: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#78716C',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  streakPill: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 12,
  },
  streakActive: {
    backgroundColor: '#FCEEE8',
  },
  streakIdle: {
    backgroundColor: '#EFECE6',
  },
  streakText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#57534E',
  },
  streakTextActive: {
    color: '#B8320A',
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
});
