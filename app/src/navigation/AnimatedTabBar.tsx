import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { CircleUserRound, Compass, House, Layers } from 'lucide-react-native';

import { useLanguage } from '../data/i18n';
import { FONT_FAMILY } from '../theme/typography';

const VISIBLE_TAB_ROUTES = ['Home', 'PathHome', 'ReviewHub', 'Profile'] as const;
const INDICATOR_WIDTH = 24;
const HORIZONTAL_PADDING = 8;

const TAB_ICONS: Record<string, any> = {
  Home: House,
  PathHome: Compass,
  ReviewHub: Layers,
  Profile: CircleUserRound,
};

interface TabItemProps {
  routeName: string;
  label: string;
  isFocused: boolean;
  onPress: () => void;
}

const TabItem: React.FC<TabItemProps> = ({ routeName, label, isFocused, onPress }) => {
  const Icon = TAB_ICONS[routeName] || House;
  const activeColor = '#FF4D15';
  const inactiveColor = '#6B6560';
  const scale = useSharedValue(1);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        scale.value = withTiming(0.92, { duration: 90, easing: Easing.out(Easing.quad) });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: 150, easing: Easing.out(Easing.cubic) });
      }}
      style={styles.tabItem}
    >
      <Animated.View style={[styles.iconWrap, iconAnimStyle]}>
        <Icon
          color={isFocused ? activeColor : inactiveColor}
          size={21}
          strokeWidth={isFocused ? 2.4 : 1.85}
        />
      </Animated.View>
      <Text
        style={[
          styles.tabLabel,
          { color: isFocused ? activeColor : inactiveColor },
          isFocused && styles.activeLabel,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
};

export const AnimatedTabBar: React.FC<BottomTabBarProps & { hiddenRoutes: string[] }> = ({
  state,
  navigation,
  hiddenRoutes,
}) => {
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const [barWidth, setBarWidth] = useState(0);

  const currentRouteName = state.routes[state.index]?.name;
  const activeSlot = Math.max(
    0,
    VISIBLE_TAB_ROUTES.indexOf(currentRouteName as (typeof VISIBLE_TAB_ROUTES)[number]),
  );
  const visualSlot = rtl ? VISIBLE_TAB_ROUTES.length - 1 - activeSlot : activeSlot;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (barWidth <= 0) return;
    const innerWidth = barWidth - HORIZONTAL_PADDING * 2;
    const slotWidth = innerWidth / VISIBLE_TAB_ROUTES.length;
    const targetX = HORIZONTAL_PADDING + slotWidth * visualSlot + (slotWidth - INDICATOR_WIDTH) / 2;
    indicatorX.value = withTiming(targetX, {
      duration: 180,
      easing: Easing.out(Easing.cubic),
    });
  }, [barWidth, visualSlot, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: barWidth > 0 ? 1 : 0,
    transform: [{ translateX: indicatorX.value }],
  }));

  if (hiddenRoutes.includes(currentRouteName)) return null;

  return (
    <View style={styles.wrapper}>
      <View
        style={[styles.container, rtl && styles.containerRtl]}
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      >
        {VISIBLE_TAB_ROUTES.map((routeName) => {
          const index = state.routes.findIndex((r) => r.name === routeName);
          if (index < 0) return null;
          const route = state.routes[index];
          const isFocused = state.index === index;

          const label =
            routeName === 'Home'
              ? rtl ? 'خانه' : 'Home'
              : routeName === 'PathHome'
                ? rtl ? 'مسیر' : 'Path'
                : routeName === 'ReviewHub'
                  ? rtl ? 'مرور و واژگان' : 'Review'
                  : rtl ? 'پروفایل' : 'Profile';

          return (
            <TabItem
              key={route.key}
              routeName={routeName}
              label={label}
              isFocused={isFocused}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
            />
          );
        })}

        <Animated.View style={[styles.indicator, indicatorStyle]} pointerEvents="none" />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', bottom: Platform.OS === 'ios' ? 24 : 16, left: 14, right: 14, alignItems: 'center' },
  container: {
    flexDirection: 'row', position: 'relative', backgroundColor: '#FFFFFF', borderRadius: 34,
    borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: HORIZONTAL_PADDING, paddingTop: 6, paddingBottom: 10,
    height: 66, alignItems: 'center', width: '100%',
    shadowColor: '#181615', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
  containerRtl: { flexDirection: 'row-reverse' },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  iconWrap: { width: 40, height: 26, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 10.5, marginTop: 2 },
  activeLabel: { fontFamily: FONT_FAMILY.bold },
  indicator: { position: 'absolute', bottom: 6, left: 0, width: INDICATOR_WIDTH, height: 2.5, borderRadius: 2, backgroundColor: '#FF4D15' },
});
