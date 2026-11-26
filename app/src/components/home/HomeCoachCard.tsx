import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bot, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react-native';

import { COLORS, SPACING } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';
import type { CoachAction, CoachAdvice } from '../../api/coach';

interface HomeCoachCardProps {
  advice: CoachAdvice | null;
  onOpenCoach: () => void;
  onRunAction: (action: CoachAction) => void;
  rtl: boolean;
}

/**
 * کارت فشرده مربی هوشمند در صفحه خانه:
 * پیشنهاد روزانه بر اساس وضعیت واقعی کاربر + دکمه‌های اقدام مستقیم بدون شلوغی.
 */
export const HomeCoachCard: React.FC<HomeCoachCardProps> = ({
  advice,
  onOpenCoach,
  onRunAction,
  rtl,
}) => {
  const row = rtl ? styles.rowReverse : undefined;
  const tr = rtl ? styles.textRight : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const primaryAction = advice?.actions?.[0];

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.9}
        onPress={onOpenCoach}
      >
        <View style={[styles.headerRow, row]}>
          <View style={[styles.titleGroup, row]}>
            <View style={styles.avatar}>
              <Bot size={18} color="#FFFFFF" />
            </View>
            <View>
              <Text style={[styles.title, tr]}>
                {rtl ? 'مربی شخصی مسیر شما' : 'Personal AI Coach'}
              </Text>
              <Text style={[styles.sub, tr]}>
                {rtl ? 'بر اساس سطح و تمرین‌های اخیر' : 'Based on your live progress'}
              </Text>
            </View>
          </View>
          <View style={[styles.askBadge, row]}>
            <Sparkles size={12} color={COLORS.primary} />
            <Text style={styles.askBadgeText}>{rtl ? 'مشورت' : 'Ask'}</Text>
            <Chevron size={13} color={COLORS.primary} />
          </View>
        </View>

        <Text style={[styles.replyText, tr]} numberOfLines={3}>
          {advice?.reply_fa ||
            (rtl
              ? 'سلام! روی «مشورت» بزن تا بر اساس سطح و نقاط ضعفت دقیقاً بگم امروز چه تمرینی برات بهتره.'
              : 'Tap to get a personalized study path based on your level and recent practice.')}
        </Text>

        {primaryAction && (
          <TouchableOpacity
            style={[styles.actionBtn, row]}
            activeOpacity={0.85}
            onPress={(e) => {
              e.stopPropagation();
              onRunAction(primaryAction);
            }}
          >
            <Text style={styles.actionBtnText}>{primaryAction.label}</Text>
            <Chevron size={15} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.l,
    marginBottom: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFE4D4',
    padding: 14,
    gap: 10,
    ...SHADOWS.level1,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  sub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  askBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF5F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  askBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: COLORS.primary,
  },
  replyText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#374151',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  actionBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
});

