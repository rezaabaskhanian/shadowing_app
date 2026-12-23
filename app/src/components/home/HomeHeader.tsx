import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Menu } from 'lucide-react-native';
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

const getTimeGreeting = (rtl: boolean): string => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return rtl ? 'صبح بخیر' : 'Good morning';
  if (hour >= 12 && hour < 17) return rtl ? 'ظهر بخیر' : 'Good afternoon';
  if (hour >= 17 && hour < 21) return rtl ? 'عصر بخیر' : 'Good evening';
  return rtl ? 'شب بخیر' : 'Good evening';
};

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  onOpenDrawer,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const greetingText = getTimeGreeting(rtl);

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
      </View>

      {onOpenDrawer && (
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={onOpenDrawer}
          activeOpacity={0.78}
          accessibilityLabel="Menu"
        >
          <Menu size={18} color="#181615" strokeWidth={2.2} />
        </TouchableOpacity>
      )}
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
    paddingBottom: 12,
    gap: 10,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  titleCol: { flex: 1, minWidth: 0 },
  greeting: {
    alignSelf: 'stretch',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 22,
    lineHeight: 30,
    color: '#181615',
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
