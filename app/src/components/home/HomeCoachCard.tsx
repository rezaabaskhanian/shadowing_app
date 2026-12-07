import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AudioLines, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { FONT_FAMILY } from '../../theme/typography';
import type { CoachAction, CoachAdvice } from '../../api/coach';

interface HomeCoachCardProps {
  advice: CoachAdvice | null;
  onOpenCoach: () => void;
  onRunAction: (action: CoachAction) => void;
  rtl: boolean;
}

/**
 * کارت مشکی مینیمال مربی هوشمند مطابق طراحی Editorial Luxury در Google Stitch.
 */
export const HomeCoachCard: React.FC<HomeCoachCardProps> = ({
  advice,
  onOpenCoach,
  rtl,
}) => {
  const row = rtl ? styles.rowReverse : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  const summary =
    advice?.reply_fa ||
    (rtl
      ? 'روی تلفظ امروزت عالی بودی!'
      : 'Great progress on your pronunciation today!');

  return (
    <TouchableOpacity
      style={[styles.darkPill, row]}
      activeOpacity={0.88}
      onPress={onOpenCoach}
    >
      <View style={styles.glowIconWrap}>
        <AudioLines size={16} color="#FF4D15" strokeWidth={2.3} />
      </View>

      <Text
        style={[styles.messageText, { textAlign: rtl ? 'right' : 'left' }]}
        numberOfLines={1}
      >
        {summary}
      </Text>

      <View style={[styles.askWrap, row]}>
        <Text style={styles.askText}>{rtl ? 'مشورت' : 'Ask'}</Text>
        <Chevron size={14} color="#FF4D15" />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  darkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#181615',
    borderRadius: 999,
    marginHorizontal: 16,
    marginBottom: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  glowIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 77, 21, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  askWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
  },
  askText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
});
