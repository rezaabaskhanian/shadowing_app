import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Lock, Play } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import type { ClipLevel, VideoClipListItem } from '../../api/videoClips';
import { FONT_FAMILY } from '../../theme/typography';

const LEVEL_FA: Record<ClipLevel, string> = {
  beginner: 'مبتدی',
  intermediate: 'متوسط',
  advanced: 'پیشرفته',
  proficient: 'تسلط کامل',
};

const toFa = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const formatSec = (sec?: number) => {
  const s = Math.max(0, Math.round(sec || 0));
  return `${toFa(Math.floor(s / 60))}:${toFa(String(s % 60).padStart(2, '0'))}`;
};

export interface VideoSeriesItem {
  title: string;
  posterUrl?: string;
  clipCount: number;
  level: ClipLevel;
}

interface SeriesGridProps {
  items: VideoSeriesItem[];
  rtl: boolean;
  onSelect: (title: string) => void;
}

export const SeriesGrid: React.FC<SeriesGridProps> = ({ items, rtl, onSelect }) => {
  if (!items.length) return null;
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  return (
    <View style={styles.section}>
      <View style={[styles.sectionHead, rr]}>
        <Text style={styles.sectionTitle}>{rtl ? 'سریال‌ها' : 'Series'}</Text>
        <Text style={styles.sectionSub}>{rtl ? 'مکالمه‌ی واقعی' : 'Real dialogue'}</Text>
      </View>

      <View style={styles.grid}>
        {items.map((item) => (
          <TouchableOpacity
            key={item.title}
            style={styles.seriesCard}
            onPress={() => onSelect(item.title)}
            activeOpacity={0.86}
          >
            {item.posterUrl ? (
              <Image source={{ uri: absUrl(item.posterUrl) }} style={styles.seriesImg} resizeMode="cover" />
            ) : (
              <View style={styles.seriesImgPlaceholder} />
            )}
            <View style={styles.seriesMeta}>
              <Text style={styles.seriesTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[styles.seriesSub, ta]} numberOfLines={1}>
                {rtl
                  ? `${toFa(item.clipCount)} قسمت · ${LEVEL_FA[item.level] ?? 'مبتدی'}`
                  : `${item.clipCount} eps · ${item.level}`}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

interface LessonClipRowProps {
  clip: VideoClipListItem;
  isLocked: boolean;
  rtl: boolean;
  showDivider: boolean;
  onOpen: () => void;
}

export const LessonClipRow: React.FC<LessonClipRowProps> = ({
  clip,
  isLocked,
  rtl,
  showDivider,
  onOpen,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const lvl = LEVEL_FA[clip.level || 'beginner'] ?? 'مبتدی';
  const metaParts = [lvl];
  if (clip.speaker_count) metaParts.push(`${toFa(clip.speaker_count)} شخصیت`);
  if (clip.duration_seconds) metaParts.push(formatSec(clip.duration_seconds));

  return (
    <TouchableOpacity
      style={[styles.clipRow, showDivider && styles.hairline, rr]}
      onPress={onOpen}
      activeOpacity={0.78}
    >
      {clip.poster_url ? (
        <Image source={{ uri: absUrl(clip.poster_url) }} style={styles.clipThumb} resizeMode="cover" />
      ) : (
        <View style={[styles.clipThumb, styles.clipThumbPlaceholder]} />
      )}

      <View style={styles.clipInfo}>
        <Text style={[styles.clipTitle, ta]} numberOfLines={1}>
          {clip.title}
        </Text>
        <Text style={[styles.clipMeta, ta]} numberOfLines={1}>
          {metaParts.join(' · ')}
        </Text>
      </View>

      <View style={[styles.playCircle, isLocked && styles.lockCircle]}>
        {isLocked ? (
          <Lock size={14} color="#6B6560" strokeWidth={2.2} />
        ) : (
          <Play size={14} color="#FFFFFF" fill="#FFFFFF" style={styles.playOffset} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  section: { gap: 12, marginBottom: 22 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615' },
  sectionSub: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#6B6560' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  seriesCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    overflow: 'hidden',
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  seriesImg: { width: '100%', height: 128, backgroundColor: '#EFECE6' },
  seriesImgPlaceholder: { width: '100%', height: 128, backgroundColor: '#EFECE6' },
  seriesMeta: { paddingHorizontal: 12, paddingVertical: 11, gap: 4 },
  seriesTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615', textAlign: 'left', writingDirection: 'ltr' },
  seriesSub: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  clipRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  hairline: { borderTopWidth: 1, borderTopColor: '#ECE7DF' },
  clipThumb: { width: 76, height: 56, borderRadius: 12, backgroundColor: '#EFECE6' },
  clipThumbPlaceholder: { backgroundColor: '#EAE5DC' },
  clipInfo: { flex: 1, gap: 4 },
  clipTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615', writingDirection: 'ltr' },
  clipMeta: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  playCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#C23814',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockCircle: { backgroundColor: '#EFECE6' },
  playOffset: { marginLeft: 2 },
});

