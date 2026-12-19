import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react-native';
import { FONT_FAMILY } from '../../theme/typography';

export interface RecommendedSceneItem {
  id: string;
  title: string;
  level: string;
  subtitle?: string;
  imageUri?: string | number;
  isLocked?: boolean;
  time?: string;
}

interface HomeRecommendedShelfProps {
  title?: string;
  scenes: RecommendedSceneItem[];
  onOpenScene: (scene: RecommendedSceneItem) => void;
  onViewAll: () => void;
  rtl: boolean;
}

const SCENE_FALLBACK_PHOTOS = [
  require('../../assets/scenes/clothes_shopping.png'),
  require('../../assets/scenes/hotel_reception.png'),
  require('../../assets/scenes/driving_lesson.png'),
];

const toFa = (v: number | string): string =>
  String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const getThumbSource = (scene: RecommendedSceneItem, index: number) => {
  const uri = scene.imageUri;
  if (typeof uri === 'string' && uri.length > 0) return { uri };
  if (typeof uri === 'number') return uri;
  if (uri && typeof uri === 'object' && (uri as any).uri) return uri;
  return SCENE_FALLBACK_PHOTOS[index % SCENE_FALLBACK_PHOTOS.length];
};

const formatDurationText = (raw: string | undefined, rtl: boolean): string => {
  if (!raw) return '';
  return rtl ? toFa(raw) : raw;
};

export const HomeRecommendedShelf: React.FC<HomeRecommendedShelfProps> = ({
  title,
  scenes,
  onOpenScene,
  onViewAll,
  rtl,
}) => {
  const visible = (scenes || []).slice(0, 3);
  if (visible.length === 0) return null;

  const heading = title || (rtl ? 'صحنه‌های پیشنهادی' : 'Recommended scenes');
  const rr = rtl ? styles.rowReverse : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <View style={styles.section}>
      <View style={[styles.headerRow, rr]}>
        <Text style={[styles.sectionTitle, rtl ? styles.textRight : styles.textLeft]}>
          {heading}
        </Text>
        <TouchableOpacity
          style={styles.viewAllBtn}
          onPress={onViewAll}
          activeOpacity={0.78}
        >
          <Text style={styles.viewAllText}>{rtl ? 'مشاهده همه' : 'View all'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.list}>
        {visible.map((scene, index) => {
          const metaParts = [scene.subtitle || scene.level, formatDurationText(scene.time, rtl)].filter(Boolean);
          const metaText = metaParts.join(' · ');

          return (
            <TouchableOpacity
              key={scene.id}
              style={[styles.row, rr]}
              onPress={() => onOpenScene(scene)}
              activeOpacity={0.84}
            >
              <Image source={getThumbSource(scene, index)} style={styles.thumb} resizeMode="cover" />

              <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text
                  style={[styles.rowTitle, rtl ? styles.textRight : styles.textLeft]}
                  numberOfLines={1}
                >
                  {scene.title}
                </Text>
                {!!metaText && (
                  <Text
                    style={[styles.rowMeta, rtl ? styles.textRight : styles.textLeft]}
                    numberOfLines={1}
                  >
                    {metaText}
                  </Text>
                )}
              </View>

              {scene.isLocked ? (
                <Lock size={16} color="#9A948E" />
              ) : (
                <Chevron size={18} color="#78716C" />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 18,
    marginBottom: 18,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: '#181615',
  },
  viewAllBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  viewAllText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#C2410C',
  },
  list: {
    gap: 10,
  },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  thumb: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: '#EFECE6',
  },
  textCol: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
    writingDirection: 'ltr',
  },
  rowMeta: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#78716C',
  },
});
