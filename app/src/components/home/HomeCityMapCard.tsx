import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

const CITY_MAP_COVER = require('../../assets/home/city_map_cover.jpg');

interface HomeCityMapCardProps {
  onPress: () => void;
  rtl: boolean;
}

/**
 * کارت «نقشه شهر و موقعیت‌ها» در صفحه‌ی خانه
 * ورودی تصویری به موقعیت‌های تعاملی کافه، هتل و فرودگاه (RoleplayList)
 */
export const HomeCityMapCard: React.FC<HomeCityMapCardProps> = ({ onPress, rtl }) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <View style={styles.section}>
      {/* هدر بخش */}
      <View style={[styles.headerRow, rr]}>
        <Text style={styles.sectionTitle}>
          {rtl ? 'نقشه شهر و موقعیت‌ها' : 'City Map & Situations'}
        </Text>
        <TouchableOpacity style={[styles.entryLink, rr]} onPress={onPress} activeOpacity={0.8}>
          <Text style={styles.entryLinkText}>
            {rtl ? 'ورود به شهر' : 'Enter City'}
          </Text>
          <Chevron size={13} color="#FF4D15" strokeWidth={2.5} />
        </TouchableOpacity>
      </View>

      {/* کارت تصویری */}
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
        <Image source={CITY_MAP_COVER} style={StyleSheet.absoluteFill} resizeMode="cover" />

        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="cityMapOverlay" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#181615" stopOpacity={rtl ? '0.35' : '0.82'} />
              <Stop offset="0.55" stopColor="#181615" stopOpacity="0.62" />
              <Stop offset="1" stopColor="#181615" stopOpacity={rtl ? '0.82' : '0.35'} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#cityMapOverlay)" />
        </Svg>

        <View style={[styles.contentRow, rr]}>
          <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <View style={[styles.badgePill, rr]}>
              <View style={styles.coralDot} />
              <Text style={styles.badgeText}>
                {rtl ? 'مکالمه در دنیای واقعی' : 'Real-World Conversation'}
              </Text>
            </View>

            <Text style={[styles.cardTitle, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={1}>
              {rtl ? 'آماده‌شدن در کافه، هتل و فرودگاه' : 'Practice in Café, Hotel & Airport'}
            </Text>
            <Text style={[styles.cardSub, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={1}>
              {rtl ? '۱۲ موقعیت تعاملی با مربی هوشمند' : '12 interactive AI coach situations'}
            </Text>
          </View>

          <View style={styles.arrowCircle}>
            <Chevron size={18} color="#FFFFFF" strokeWidth={2.4} />
          </View>
        </View>
      </TouchableOpacity>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: '#181615',
  },
  entryLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  entryLinkText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#FF4D15',
  },
  card: {
    height: 144,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#181615',
    justifyContent: 'center',
    paddingHorizontal: 16,
    shadowColor: '#181615',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  textCol: {
    flex: 1,
    gap: 6,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(24, 22, 21, 0.82)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  coralDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF4D15',
  },
  badgeText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  cardTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
  },
  cardSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.84)',
  },
  arrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

