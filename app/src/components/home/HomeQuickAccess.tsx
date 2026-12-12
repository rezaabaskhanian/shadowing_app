import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Compass,
  Target,
} from 'lucide-react-native';
import { SPACING } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';

interface HomeQuickAccessProps {
  onOpenShadowing: () => void;
  onOpenVocabulary: () => void;
  onOpenPractice: () => void;
  onOpenProgress: () => void;
  onOpenFourThousandWords?: () => void;
  rtl: boolean;
}

/**
 * بخش میانبر واژگان و دسترسی‌های کاربردی
 * شامل: کارت پرچمدار ۴۰۰۰ واژه ضروری، کارت لایتنر هوشمند و دکمه‌های نقشه، عادت و آمار
 */
export const HomeQuickAccess: React.FC<HomeQuickAccessProps> = ({
  onOpenShadowing,
  onOpenVocabulary,
  onOpenPractice,
  onOpenProgress: _onOpenProgress,
  onOpenFourThousandWords: _onOpenFourThousandWords,
  rtl,
}) => {
  const ChevronIcon = rtl ? ChevronLeft : ChevronRight;

  return (
    <View style={styles.container}>
      <View style={[styles.sectionHeadRow, rtl && styles.rowReverse]}>
        <Text style={styles.sectionHeadTitle}>
          {rtl ? 'ابزارهای هوشمند یادگیری' : 'Smart Learning Tools'}
        </Text>
        <Text style={styles.sectionHeadSub}>{rtl ? 'مرور و تمرین' : 'Review & Practice'}</Text>
      </View>

      {/* Main Clear Vocabulary / Leitner Entry Card */}
      <TouchableOpacity
        style={styles.vocabHeroCard}
        onPress={onOpenVocabulary}
        activeOpacity={0.88}
      >
        <View style={[styles.vocabRow, rtl && styles.rowReverse]}>
          <View style={styles.vocabIconCircle}>
            <BookMarked size={19} color="#0E7C5B" strokeWidth={2.2} />
          </View>

          <View style={[styles.vocabTextCol, { alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
            <View style={[styles.vocabTitleRow, rtl && styles.rowReverse]}>
              <Text style={styles.vocabTitle}>
                {rtl ? 'جعبه لایتنر هوشمند' : 'Smart Leitner Box'}
              </Text>
              <View style={styles.reviewBadge}>
                <Text style={styles.reviewBadgeText}>
                  {rtl ? 'مرور واژگان' : 'Review'}
                </Text>
              </View>
            </View>

            <Text style={[styles.vocabSubtext, { textAlign: rtl ? 'right' : 'left' }]}>
              {rtl
                ? 'تثبیت لغات ذخیره‌شده از سناریوها با فواصل هوشمند'
                : 'Consolidate words saved from conversations with spaced repetition'}
            </Text>
          </View>

          <View style={styles.arrowWrap}>
            <ChevronIcon size={15} color="#181615" strokeWidth={2.4} />
          </View>
        </View>
      </TouchableOpacity>

      {/* 2-Column Tool Cards: نقشه مکالمات + عادت روزانه */}
      <View style={[styles.subActionsRow, rtl && styles.rowReverse]}>
        <TouchableOpacity
          style={styles.toolTileCard}
          onPress={onOpenShadowing}
          activeOpacity={0.85}
        >
          <View style={[styles.toolTileIcon, { backgroundColor: '#FFF0EB' }]}>
            <Compass size={17} color="#FF4D15" strokeWidth={2.2} />
          </View>
          <Text style={[styles.toolTileTitle, { textAlign: rtl ? 'right' : 'left' }]}>
            {rtl ? 'نقشه مسیر صحنه‌ها' : 'Scene Roadmap'}
          </Text>
          <Text style={[styles.toolTileSub, { textAlign: rtl ? 'right' : 'left' }]}>
            {rtl ? 'مسیر مرحله‌به‌مرحله صحنه‌ها' : 'Step-by-step scene roadmap'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.toolTileCard}
          onPress={onOpenPractice}
          activeOpacity={0.85}
        >
          <View style={[styles.toolTileIcon, { backgroundColor: '#E9F7F1' }]}>
            <Target size={17} color="#0E7C5B" strokeWidth={2.2} />
          </View>
          <Text style={[styles.toolTileTitle, { textAlign: rtl ? 'right' : 'left' }]}>
            {rtl ? 'عادت روزانه' : 'Daily Habit'}
          </Text>
          <Text style={[styles.toolTileSub, { textAlign: rtl ? 'right' : 'left' }]}>
            {rtl ? 'هدف ۱۵ دقیقه در روز' : '15 min daily goal'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.l,
    marginVertical: 6,
    gap: 8,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  wordsHeroCard: {
    backgroundColor: '#FFFDF9',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: '#FDE68A',
    paddingVertical: 10,
    paddingHorizontal: 13,
    ...SHADOWS.level1,
    shadowColor: '#D97706',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  wordsIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordsTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#92400E',
  },
  hotBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: '#FDE68A',
  },
  hotBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10,
    color: '#B45309',
  },
  wordsArrowWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  sectionHeadTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
  },
  sectionHeadSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#6B6560',
  },
  vocabHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  vocabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  vocabIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E9F7F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vocabTextCol: {
    flex: 1,
    gap: 3,
  },
  vocabTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vocabTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: '#181615',
  },
  reviewBadge: {
    backgroundColor: '#E9F7F1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  reviewBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10,
    color: '#0E7C5B',
  },
  vocabSubtext: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: '#6B6560',
    lineHeight: 17,
  },
  arrowWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F2EFE9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subActionsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  toolTileCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    gap: 6,
  },
  toolTileIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 2,
  },
  toolTileTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  toolTileSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#6B6560',
    lineHeight: 16,
  },
});
