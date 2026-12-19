import React, { useMemo } from 'react';
import { Image, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, Clock, Share2 } from 'lucide-react-native';

import { FONT_FAMILY } from '../../../theme/typography';
import { LEVEL_LABEL_KEY } from '../../../components/SceneListCard';
import type { Scenario } from '../../../data/scenarios';
import { KEY_SHADOWING_LINES_COUNT } from '../shadowing/selectKeyLines';

const SCENE_REAL_PHOTOS = [
  'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
];

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface SceneIntroHeroProps {
  scenario: Scenario | null;
  coverImage: any;
  screenHeight: number;
  sentencesTotal: number;
  onClose: () => void;
  rtl: boolean;
  t: (key: string) => string;
}

export const SceneIntroHero: React.FC<SceneIntroHeroProps> = ({
  scenario,
  coverImage,
  screenHeight,
  sentencesTotal,
  onClose,
  rtl,
  t,
}) => {
  const row = rtl && styles.rowReverse;
  const levelKey = scenario?.level || 'Beginner';
  const levelLabel = t(LEVEL_LABEL_KEY[levelKey] || LEVEL_LABEL_KEY.Beginner);
  const minutesCount = parseInt(scenario?.time || '0', 10) || 0;
  const selectedCount = Math.min(
    KEY_SHADOWING_LINES_COUNT,
    sentencesTotal || KEY_SHADOWING_LINES_COUNT
  );

  const resolvedCoverSource = useMemo(() => {
    if (coverImage && typeof coverImage === 'object' && coverImage.uri?.startsWith('http')) {
      return coverImage;
    }
    const title = (scenario?.title || '').toLowerCase();
    if (/airport|flight|plane|فرودگاه/.test(title)) return { uri: SCENE_REAL_PHOTOS[0] };
    if (/cafe|coffee|کافه/.test(title)) return { uri: SCENE_REAL_PHOTOS[1] };
    if (/city|london|street|شهر/.test(title)) return { uri: SCENE_REAL_PHOTOS[2] };
    if (/hotel|reception|هتل/.test(title)) return { uri: SCENE_REAL_PHOTOS[3] };
    if (/shop|clothes|خرید/.test(title)) return { uri: SCENE_REAL_PHOTOS[4] };
    if (/restaur|food|رستوران/.test(title)) return { uri: SCENE_REAL_PHOTOS[5] };
    return coverImage || { uri: SCENE_REAL_PHOTOS[1] };
  }, [coverImage, scenario?.title]);

  const coverHeight = Math.min(205, Math.round(screenHeight * 0.25));
  const hasPersian = (s?: string) => !!s && /[\u0600-\u06FF]/.test(s);
  const heroDescription = !rtl
    ? scenario?.description || 'Practice listening and speaking with practical everyday sentences in this lesson.'
    : hasPersian(scenario?.description)
      ? scenario!.description
      : hasPersian(scenario?.grammarNote?.explanation)
        ? scenario!.grammarNote!.explanation
        : scenario?.grammarNote?.topic
          ? `در این درس با ساختار «${scenario.grammarNote.topic}» در مکالمه واقعی تمرین می‌کنی.`
          : 'در این درس با جملات کاربردی روزمره، شنیدن و صحبت کردن تمرین می‌کنید.';

  return (
    <View style={styles.wrap}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={onClose}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.8}
        >
          {rtl ? <ArrowLeft size={18} color="#181615" /> : <ArrowRight size={18} color="#181615" />}
        </TouchableOpacity>

        <Text style={styles.headerTitle}>{rtl ? 'معرفی درس' : 'Lesson Intro'}</Text>

        <TouchableOpacity
          style={styles.circleBtn}
          onPress={() => Share.share({ message: scenario?.title || 'LingoFlow' }).catch(() => {})}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.8}
        >
          <Share2 size={17} color="#181615" />
        </TouchableOpacity>
      </View>

      <View style={[styles.coverWrapper, { height: coverHeight }]}>
        <Image source={resolvedCoverSource} style={styles.coverImage} resizeMode="cover" />
      </View>

      <View style={[styles.pillsRow, row]}>
        <View style={styles.levelPill}>
          <Text style={styles.levelPillText}>
            {rtl ? `${levelLabel} · ${levelKey}` : levelLabel}
          </Text>
        </View>

        <View style={[styles.metaPill, row]}>
          <Clock size={13} color="#3F3B37" />
          <Text style={styles.metaPillText}>
            {rtl ? `${toFa(minutesCount)} دقیقه` : `${minutesCount} min`}
          </Text>
        </View>

        <View style={styles.metaPill}>
          <Text style={styles.metaPillText}>
            {rtl ? `${toFa(selectedCount)} جمله منتخب` : `${selectedCount} key lines`}
          </Text>
        </View>
      </View>

      <Text style={styles.heroTitle} numberOfLines={2}>
        {scenario?.title ?? ''}
      </Text>

      <Text style={[styles.heroDesc, rtl && styles.textRight]} numberOfLines={3}>
        {heroDescription}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  wrap: { marginBottom: 18 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  circleBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF',
    borderWidth: 1, borderColor: '#ECE7DF', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontFamily: FONT_FAMILY.medium, fontSize: 15, color: '#57534E' },
  coverWrapper: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#EAE5DD' },
  coverImage: { width: '100%', height: '100%' },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14, marginBottom: 14 },
  levelPill: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  levelPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B94A2A' },
  metaPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#F3F0EB', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6,
  },
  metaPillText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#3F3B37' },
  heroTitle: {
    fontFamily: FONT_FAMILY.bold, fontSize: 26, lineHeight: 33,
    color: '#181615', textAlign: 'left', writingDirection: 'ltr', marginBottom: 6,
  },
  heroDesc: { fontFamily: FONT_FAMILY.regular, fontSize: 14, lineHeight: 23, color: '#57534E' },
});
