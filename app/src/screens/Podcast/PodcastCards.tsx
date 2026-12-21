import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Headphones, Lock, Play } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import type { Podcast, PodcastSeries } from '../../api/podcasts';
import { FONT_FAMILY } from '../../theme/typography';

const toFa = (v: string | number) => String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const LEVEL_FA: Record<string, string> = {
  starter: 'شروع',
  beginner: 'مبتدی',
  intermediate: 'متوسط',
  advanced: 'پیشرفته',
  proficient: 'مسلط',
};

export const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export const PodcastSeriesGridCard: React.FC<{
  item: PodcastSeries;
  rtl: boolean;
  onPress: () => void;
}> = ({ item, rtl, onPress }) => {
  const epsCount = item.episodes_count || item.episodes?.length || 0;
  const totalMin = Math.max(1, Math.round((item.total_duration || 0) / 60));
  const meta = rtl
    ? `${toFa(epsCount)} قسمت · ${toFa(totalMin)} دقیقه`
    : `${epsCount} eps · ${totalMin} min`;

  return (
    <TouchableOpacity style={styles.seriesCard} activeOpacity={0.86} onPress={onPress}>
      {item.cover_url ? (
        <Image source={{ uri: absUrl(item.cover_url) }} style={styles.seriesCover} resizeMode="cover" />
      ) : (
        <View style={[styles.seriesCover, styles.coverFallback]}>
          <Headphones size={26} color="#C2410C" />
        </View>
      )}
      <View style={[styles.seriesBody, rtl ? styles.alignEnd : styles.alignStart]}>
        <Text style={[styles.seriesTitle, { writingDirection: 'ltr', textAlign: rtl ? 'right' : 'left' }]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={[styles.seriesMeta, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
          {meta}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export const PodcastEpisodeRow: React.FC<{
  item: Podcast;
  locked: boolean;
  rtl: boolean;
  showDivider: boolean;
  onPress: () => void;
}> = ({ item, locked, rtl, showDivider, onPress }) => {
  const lineCount = item.lines?.length || item.line_count || 0;
  const lvl = rtl ? LEVEL_FA[item.level] || item.level : item.level;
  const dur = formatDuration(item.duration_seconds || 0);
  const parts = [
    lineCount > 0 ? (rtl ? `${toFa(lineCount)} جمله` : `${lineCount} lines`) : '',
    lvl,
    rtl ? toFa(dur) : dur,
  ].filter(Boolean);

  return (
    <>
      {showDivider && <View style={styles.hairline} />}
      <TouchableOpacity style={[styles.row, rtl && styles.rowReverse]} activeOpacity={0.78} onPress={onPress}>
        {item.cover_url ? (
          <Image source={{ uri: absUrl(item.cover_url) }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={[styles.thumb, styles.coverFallback]}>
            <Headphones size={20} color="#C2410C" />
          </View>
        )}

        <View style={[styles.rowTextCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.rowTitle, { writingDirection: 'ltr', textAlign: rtl ? 'right' : 'left' }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.rowMeta, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
            {parts.join(' · ')}
          </Text>
        </View>

        <View style={[styles.playCircle, locked && styles.lockCircle]}>
          {locked ? <Lock size={14} color="#C2410C" /> : <Play size={13} color="#FFFFFF" fill="#FFFFFF" />}
        </View>
      </TouchableOpacity>
    </>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  seriesCard: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 8,
    gap: 10,
  },
  seriesCover: { width: '100%', aspectRatio: 1.05, borderRadius: 14, backgroundColor: '#F2EFEA' },
  coverFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF0EB' },
  seriesBody: { paddingHorizontal: 4, paddingBottom: 4, gap: 3 },
  seriesTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615' },
  seriesMeta: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#6B6560' },
  hairline: { height: 1, backgroundColor: '#EFECE6' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 2 },
  thumb: { width: 62, height: 62, borderRadius: 14, backgroundColor: '#F2EFEA' },
  rowTextCol: { flex: 1, gap: 4 },
  rowTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
  rowMeta: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#6B6560' },
  playCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#B83A18', alignItems: 'center', justifyContent: 'center' },
  lockCircle: { backgroundColor: '#FFF0EB' },
});

