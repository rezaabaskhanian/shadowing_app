import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, BookOpen, Clapperboard, Film, Headphones } from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import type { ClipLevel } from '../../api/videoClips';

const LEVEL_FA: Record<ClipLevel, string> = {
  beginner: 'مبتدی',
  intermediate: 'متوسط',
  advanced: 'پیشرفته',
  proficient: 'تسلط کامل',
};

export const VideoComingSoon: React.FC<{ t: (k: string) => string; onGo: (route: string) => void }> = ({ t, onGo }) => (
  <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
    <View style={styles.iconBox}>
      <Clapperboard size={30} color={COLORS.primary} />
    </View>
    <Text style={styles.title}>{t('videoSoonTitle')}</Text>
    <Text style={styles.desc}>{t('videoSoonDesc')}</Text>
    <View style={styles.cards}>
      {[
        { route: 'StoryList', Icon: BookOpen, title: 'videoSoonStory', sub: 'videoSoonStorySub' },
        { route: 'PodcastList', Icon: Headphones, title: 'videoSoonPodcast', sub: 'videoSoonPodcastSub' },
      ].map((c) => (
        <TouchableOpacity key={c.route} style={styles.card} onPress={() => onGo(c.route)} activeOpacity={0.85}>
          <c.Icon size={18} color={COLORS.primary} />
          <Text style={styles.cardTitle}>{t(c.title)}</Text>
          <Text style={styles.cardSub}>{t(c.sub)}</Text>
        </TouchableOpacity>
      ))}
    </View>
    <TouchableOpacity style={styles.cta} onPress={() => onGo('Home')} activeOpacity={0.85}>
      <Text style={styles.ctaText}>{t('videoSoonCta')}</Text>
      <ArrowLeft size={17} color="#FFFFFF" />
    </TouchableOpacity>
  </ScrollView>
);

export const VideoEmptyLevelState: React.FC<{
  level: ClipLevel | '';
  fallbackText: string;
  onResetLevel: () => void;
}> = ({ level, fallbackText, onResetLevel }) => {
  if (!level) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.desc}>{fallbackText}</Text>
      </View>
    );
  }
  const label = LEVEL_FA[level] ?? 'مبتدی';
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.iconBox}>
        <Film size={26} color={COLORS.primary} />
      </View>
      <Text style={styles.title}>{`ویدیوهای سطح ${label} به‌زودی`}</Text>
      <Text style={styles.desc}>
        {`سریال‌ها و تمرین‌های ویدیویی سطح ${label} در حال آماده‌سازی هستند و به‌زودی اضافه می‌شوند.`}
      </Text>
      <TouchableOpacity style={styles.cta} onPress={onResetLevel} activeOpacity={0.85}>
        <Text style={styles.ctaText}>مشاهده همه ویدیوها</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  body: { padding: 24, alignItems: 'center', gap: 14 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#FCEEE8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: '#181615', textAlign: 'center' },
  desc: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#6B6560', textAlign: 'center' },
  cards: { flexDirection: 'row', gap: 12, width: '100%', marginTop: 6 },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    gap: 6,
    alignItems: 'flex-end',
  },
  cardTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615', textAlign: 'right' },
  cardSub: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: '#6B6560', textAlign: 'right' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F24E1E',
    borderRadius: 999,
    paddingHorizontal: 22,
    height: 46,
    marginTop: 6,
  },
  ctaText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#FFFFFF' },
});

