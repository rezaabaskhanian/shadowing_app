import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Headphones,
  Music,
} from 'lucide-react-native';
import { SPACING } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';

interface HomeExploreCardProps {
  onOpenPodcasts: () => void;
  onOpenStories: () => void;
  onOpenVideos: () => void;
  onOpenSongs: () => void;
  onOpenFourThousandWords?: () => void;
  onOpenAll: () => void;
  rtl: boolean;
}

const EXPLORE_COVER_IMAGE = require('../../assets/home/explore_cover.jpg');

/**
 * کارت ادیتوریال و تصویری کاوش در کتابخانه محتوا
 * جایگزین گرید ۴ رنگ تکراری: دارای یک ورودی بصری قوی، تصویر باکیفیت و دسترسی سریع به پادکست‌ها، داستان‌ها، کلیپ‌ها و ترانه‌ها
 */
export const HomeExploreCard: React.FC<HomeExploreCardProps> = ({
  onOpenPodcasts,
  onOpenStories,
  onOpenVideos,
  onOpenSongs,
  onOpenFourThousandWords,
  onOpenAll,
  rtl,
}) => {
  const ChevronIcon = rtl ? ChevronLeft : ChevronRight;

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={[styles.sectionHeadRow, rtl && styles.rowReverse]}>
        <Text style={styles.sectionHeadTitle}>
          {rtl ? 'کتابخانه جامع انگلیسی' : 'English Content Library'}
        </Text>
        <TouchableOpacity
          style={[styles.allLinkTop, rtl && styles.rowReverse]}
          onPress={onOpenAll}
          activeOpacity={0.8}
        >
          <Text style={styles.allLinkTopText}>{rtl ? 'مشاهده همه' : 'Explore All'}</Text>
          <ChevronIcon size={13} color="#FF4D15" strokeWidth={2.4} />
        </TouchableOpacity>
      </View>

      {/* Editorial Image Banner Card */}
      <TouchableOpacity
        style={styles.bannerCard}
        onPress={onOpenAll}
        activeOpacity={0.9}
      >
        <Image
          source={EXPLORE_COVER_IMAGE}
          style={styles.bannerImage}
          resizeMode="cover"
        />
        <View style={styles.bannerOverlay} />
        <View style={styles.bannerContent}>
          <View style={[styles.tagRow, rtl && styles.rowReverse]}>
            <View style={styles.tagPill}>
              <View style={styles.tagDot} />
              <Text style={styles.tagText}>
                {rtl ? 'کتابخانه جامع' : 'Content Library'}
              </Text>
            </View>
          </View>

          <View style={[styles.textGroup, { alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.bannerTitle, { textAlign: rtl ? 'right' : 'left' }]}>
              {rtl ? 'کاوش در دنیای محتوای انگلیسی' : 'Explore English Media Library'}
            </Text>
            <Text style={[styles.bannerSub, { textAlign: rtl ? 'right' : 'left' }]}>
              {rtl
                ? 'پادکست‌های تعاملی، داستان‌های مرحله‌ای، ویدیوکلیپ‌ها و ترانه‌ها'
                : 'Interactive podcasts, graded stories, movie clips, and songs'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* 2x2 Category Cards */}
      <View style={styles.gridWrap}>
        <View style={[styles.gridRow, rtl && styles.rowReverse]}>
          {!!onOpenFourThousandWords && (
            <TouchableOpacity style={[styles.gridCard, rtl && styles.rowReverse]} onPress={onOpenFourThousandWords} activeOpacity={0.85}>
              <View style={[styles.gridIconBox, { backgroundColor: '#FFF0EB' }]}>
                <BookOpen size={17} color="#FF4D15" strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
                <Text style={styles.gridTitle}>{rtl ? '۴۰۰۰ واژه' : '4000 Words'}</Text>
                <Text style={styles.gridSub}>{rtl ? '۶ سطح ضروری' : '6 essential books'}</Text>
              </View>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.gridCard, rtl && styles.rowReverse]} onPress={onOpenPodcasts} activeOpacity={0.85}>
            <View style={[styles.gridIconBox, { backgroundColor: '#FFF0EB' }]}>
              <Headphones size={17} color="#FF4D15" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
              <Text style={styles.gridTitle}>{rtl ? 'پادکست‌ها' : 'Podcasts'}</Text>
              <Text style={styles.gridSub}>{rtl ? '۱۲ سری تعاملی' : 'Interactive series'}</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={[styles.gridRow, rtl && styles.rowReverse]}>
          <TouchableOpacity style={[styles.gridCard, rtl && styles.rowReverse]} onPress={onOpenStories} activeOpacity={0.85}>
            <View style={[styles.gridIconBox, { backgroundColor: '#E9F7F1' }]}>
              <BookOpen size={17} color="#0E7C5B" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
              <Text style={styles.gridTitle}>{rtl ? 'داستان‌ها' : 'Stories'}</Text>
              <Text style={styles.gridSub}>{rtl ? '۱۸ داستان سطح‌بندی' : 'Graded stories'}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.gridCard, rtl && styles.rowReverse]} onPress={onOpenVideos} activeOpacity={0.85}>
            <View style={[styles.gridIconBox, { backgroundColor: '#E9F7F1' }]}>
              <Clapperboard size={17} color="#0E7C5B" strokeWidth={2.2} />
            </View>
            <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
              <Text style={styles.gridTitle}>{rtl ? 'کلیپ‌ها' : 'Clips'}</Text>
              <Text style={styles.gridSub}>{rtl ? '۲۴ صحنه واقعی' : 'Real scenes'}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bottom Full-Width Songs Card */}
      <TouchableOpacity
        style={[styles.songsWideCard, rtl && styles.rowReverse]}
        onPress={onOpenSongs}
        activeOpacity={0.85}
      >
        <View style={[styles.gridIconBox, { backgroundColor: '#FFF0EB' }]}>
          <Music size={17} color="#FF4D15" strokeWidth={2.2} />
        </View>
        <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
          <Text style={styles.gridTitle}>{rtl ? 'آهنگ‌ها و ترانه‌های آموزشی' : 'Educational Songs'}</Text>
          <Text style={styles.gridSub}>{rtl ? 'تمرین ریتم گفتار و تلفظ با متن همزمان' : 'Practice rhythm & lyrics'}</Text>
        </View>
        <ChevronIcon size={16} color="#6B6560" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: SPACING.l,
    marginVertical: 12,
    gap: 10,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  bannerCard: {
    height: 140,
    borderRadius: 22,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
    padding: 16,
    ...SHADOWS.level2,
    shadowColor: '#2C2014',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  bannerImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(18, 22, 32, 0.55)',
  },
  bannerContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  allLinkTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  allLinkTopText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(24, 22, 21, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF4D15',
  },
  tagText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5,
    color: '#FFFFFF',
  },
  textGroup: {
    gap: 3,
  },
  bannerTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15.5,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  bannerSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: '#E0E3EA',
    lineHeight: 16,
  },
  gridWrap: {
    gap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  gridCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 12,
  },
  gridIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#181615',
  },
  gridSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#6B6560',
    marginTop: 1,
  },
  songsWideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 13,
  },
});
