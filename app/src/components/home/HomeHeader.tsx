import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Flame, Menu } from 'lucide-react-native';
import { FONT_FAMILY } from '../../theme/typography';

interface HomeHeaderProps {
  language: string;
  onToggleLanguage: () => void;
  streak: number;
  onOpenStreakInfo: () => void;
  onOpenDrawer: () => void;
  rtl: boolean;
}

const getTimeGreeting = (rtl: boolean): string => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return rtl ? 'صبح بخیر' : 'Good morning';
  if (hour >= 12 && hour < 17) return rtl ? 'ظهر بخیر' : 'Good afternoon';
  if (hour >= 17 && hour < 21) return rtl ? 'عصر بخیر' : 'Good evening';
  return rtl ? 'شب بخیر' : 'Good evening';
};

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  language,
  onToggleLanguage,
  streak,
  onOpenStreakInfo,
  onOpenDrawer,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const greetingText = getTimeGreeting(rtl);

  return (
    <View style={[styles.container, rr]}>
      {/* Brand / Drawer Trigger + Greeting */}
      <TouchableOpacity
        style={[styles.brandTrigger, rr]}
        onPress={onOpenDrawer}
        activeOpacity={0.78}
        accessibilityLabel="Menu"
      >
        <View style={styles.logoCircle}>
          <Menu size={19} color="#181615" strokeWidth={2.2} />
        </View>
        <View style={rtl ? styles.alignEnd : styles.alignStart}>
          <Text style={styles.brandSub}>LingoFlow</Text>
          <Text style={styles.greeting}>
            {greetingText}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Single Combined Language + Streak Pill */}
      <View style={[styles.combinedPill, rr]}>
        <TouchableOpacity
          style={styles.pillHalf}
          onPress={onToggleLanguage}
          activeOpacity={0.75}
          accessibilityLabel="Toggle language"
        >
          <Text style={styles.langText}>{language.toUpperCase()}</Text>
        </TouchableOpacity>

        <View style={styles.pillDivider} />

        <TouchableOpacity
          style={[styles.pillHalf, rr]}
          onPress={onOpenStreakInfo}
          activeOpacity={0.75}
          accessibilityLabel="Streak information"
        >
          <Text style={styles.streakText}>{streak}</Text>
          <Flame size={14} color="#FF4D15" fill="#FF4D15" />
        </TouchableOpacity>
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
  brandTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  brandSub: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#66605B',
    lineHeight: 14,
  },
  greeting: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 18,
    color: '#181615',
    lineHeight: 24,
  },
  combinedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 8,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  pillHalf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 2,
  },
  pillDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#E8E3DC',
  },
  langText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#181615',
  },
  streakText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#181615',
  },
});
