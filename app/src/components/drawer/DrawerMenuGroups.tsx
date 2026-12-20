import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  BookMarked, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  Clapperboard, Compass, HelpCircle, Layers, LayoutGrid, Mail,
  Mic, Music, Video,
  // موقتاً غیرفعال برای خلوت کردن منو (هم‌پوشان با مسیر اصلی یا غیرمکالمه‌ای):
  // BookOpen, Map as MapIcon, Sparkles, Sprout, Target,
} from 'lucide-react-native';

import type { ContentAvailability } from '../../data/contentAvailability';
import { FONT_FAMILY } from '../../theme/typography';

interface DrawerMenuGroupsProps {
  rtl: boolean;
  levelId: string;
  available: ContentAvailability;
  onNavigate: (screen: string, params?: object) => void;
  onOpenPlacementTest?: () => void;
  t: (k: string) => string;
  children?: React.ReactNode;
}

interface RowProps {
  label: string;
  icon: React.ReactNode;
  iconBg?: string;
  rtl: boolean;
  onPress: () => void;
  showDivider?: boolean;
  bold?: boolean;
}

const DrawerRow: React.FC<RowProps> = ({
  label, icon, iconBg = '#F5F2EC', rtl, onPress, showDivider = false, bold = false,
}) => (
  <>
    {showDivider && <View style={styles.divider} />}
    <TouchableOpacity style={[styles.row, rtl && styles.rowReverse]} activeOpacity={0.72} onPress={onPress}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>{icon}</View>
      <Text style={[styles.rowText, bold && styles.rowTextBold, rtl ? styles.textRight : styles.textLeft]}>
        {label}
      </Text>
      {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
    </TouchableOpacity>
  </>
);

export const DrawerMenuGroups: React.FC<DrawerMenuGroupsProps> = ({
  rtl, levelId, available, onNavigate, onOpenPlacementTest, t, children,
}) => {
  const [libraryExpanded, setLibraryExpanded] = useState(false);
  const ta = rtl ? styles.textRight : styles.textLeft;

  return (
    <>
      <Text style={[styles.groupTitle, ta]}>{t('drawerGroupLearn')}</Text>
      <View style={styles.card}>
        <DrawerRow
          label={rtl ? 'مسیر آموزشی من' : 'My Learning Path'}
          icon={<Compass color="#F24E1E" size={18} />}
          iconBg="#FFF0EB"
          rtl={rtl}
          onPress={() => onNavigate('PathHome', { level: levelId })}
        />
        <DrawerRow
          label={rtl ? 'آموزش ۴۰۰۰ کلمه' : '4000 Essential Words'}
          icon={<BookMarked color="#181615" size={18} />}
          rtl={rtl}
          showDivider
          onPress={() => onNavigate('FourThousandWords')}
        />
        <DrawerRow
          label={rtl ? 'جعبه لایتنر' : 'Leitner Box'}
          icon={<Layers color="#181615" size={18} />}
          rtl={rtl}
          showDivider
          onPress={() => onNavigate('Leitner')}
        />
        <DrawerRow
          label={rtl ? 'آلبوم رشد من (ویدیو)' : 'My Growth Album (Video)'}
          icon={<Video color="#F24E1E" size={18} />}
          iconBg="#FFF0EB"
          rtl={rtl}
          showDivider
          onPress={() => onNavigate('VideoDiaryAlbum', { openedAt: Date.now() })}
        />
        {onOpenPlacementTest && (
          <DrawerRow
            label={t('placementDrawerTitle')}
            icon={<Mic color="#181615" size={18} />}
            rtl={rtl}
            showDivider
            onPress={onOpenPlacementTest}
          />
        )}
      </View>

      <View style={[styles.card, styles.accordionGap]}>
        <TouchableOpacity
          style={[styles.row, rtl && styles.rowReverse]}
          activeOpacity={0.75}
          onPress={() => setLibraryExpanded((v) => !v)}
        >
          <View style={styles.iconWrap}>
            <LayoutGrid color="#181615" size={18} />
          </View>
          <Text style={[styles.rowText, styles.rowTextBold, ta]}>
            {rtl ? 'کتابخانه و ابزارهای بیشتر' : 'Library & More Tools'}
          </Text>
          {libraryExpanded ? <ChevronUp color="#6B6560" size={18} /> : <ChevronDown color="#6B6560" size={18} />}
        </TouchableOpacity>

        {libraryExpanded && (
          <>
            {/* موقتاً غیرفعال (داستان‌ها): تمرکز اپ روی مکالمه و شادویینگ */}
            {/* <DrawerRow label={t('storyTitle')} icon={<BookOpen color="#57534E" size={17} />} rtl={rtl} onPress={() => onNavigate('StoryList')} /> */}
            <DrawerRow label={t('songTitle')} icon={<Music color="#57534E" size={17} />} rtl={rtl} onPress={() => onNavigate('SongList')} />
            {available.videoClips && (
              <DrawerRow label={t('videoClipsTitle')} icon={<Clapperboard color="#57534E" size={17} />} rtl={rtl} showDivider onPress={() => onNavigate('VideoClipList')} />
            )}
            {/* موقتاً غیرفعال برای کاهش شلوغی؛ در صورت نیاز بعداً برگردانده می‌شود */}
            {/* <DrawerRow label={rtl ? 'نقشه مسیر صحنه‌ها' : 'Scene Roadmap'} icon={<MapIcon color="#57534E" size={17} />} rtl={rtl} showDivider onPress={() => onNavigate('CurriculumMap')} /> */}
            {/* {available.course && <DrawerRow label={t('courseTitle')} icon={<Sprout color="#57534E" size={17} />} rtl={rtl} showDivider onPress={() => onNavigate('CourseHome')} />} */}
            {/* <DrawerRow label={t('habitRealSituations')} icon={<Target color="#57534E" size={17} />} rtl={rtl} showDivider onPress={() => onNavigate('LanguageHabit')} /> */}
            {/* <DrawerRow label={t('goalMapDrawer')} icon={<Compass color="#57534E" size={17} />} rtl={rtl} showDivider onPress={() => onNavigate('GoalMap', { openedAt: Date.now() })} /> */}
            {/* <DrawerRow label={t('languageLabDrawer')} icon={<Sparkles color="#0E7C5B" size={17} />} iconBg="#E9F7F1" rtl={rtl} showDivider onPress={() => onNavigate('LanguageLab')} /> */}
          </>
        )}
      </View>

      {children}

      <Text style={[styles.groupTitle, ta]}>{t('drawerGroupSupport')}</Text>
      <View style={styles.card}>
        <DrawerRow label={t('habitContactUs')} icon={<Mail color="#57534E" size={17} />} rtl={rtl} onPress={() => onNavigate('ContactUs')} />
        <DrawerRow label={t('helpFaq')} icon={<HelpCircle color="#F24E1E" size={17} />} iconBg="#FFF0EB" rtl={rtl} showDivider onPress={() => onNavigate('HelpFaq')} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  groupTitle: { color: '#6B6560', fontFamily: FONT_FAMILY.bold, fontSize: 11.5, marginTop: 12, marginBottom: 7, paddingHorizontal: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 12 },
  accordionGap: { marginTop: 10 },
  divider: { height: 1, backgroundColor: '#F4F0EA' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 },
  iconWrap: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#F5F2EC', alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, color: '#181615', fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5 },
  rowTextBold: { fontFamily: FONT_FAMILY.bold },
});
