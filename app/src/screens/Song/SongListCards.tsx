import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, Lock, Music, Play } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import type { Song } from '../../api/songs';
import { FONT_FAMILY } from '../../theme/typography';

const LEVEL_SHORT: Record<string, string> = {
  starter: 'A1',
  beginner: 'A2',
  intermediate: 'B1',
  advanced: 'B2',
  proficient: 'C1',
};

const toFa = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
export const formatSongDuration = (sec?: number) => {
  const s = Math.max(0, Math.round(sec || 0));
  return `${toFa(Math.floor(s / 60))}:${toFa(String(s % 60).padStart(2, '0'))}`;
};

interface SongCardProps {
  song: Song;
  locked: boolean;
  rtl: boolean;
  onPress: () => void;
}

export const FeaturedSongCard: React.FC<SongCardProps> = ({ song, locked, rtl, onPress }) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  return (
    <View style={styles.heroCard}>
      <View style={[styles.heroTop, rr]}>
        <View style={styles.heroCoverWrap}>
          {song.cover_url ? (
            <Image source={{ uri: absUrl(song.cover_url) }} style={styles.heroCover} resizeMode="cover" />
          ) : (
            <View style={[styles.heroCover, styles.coverPlaceholder]}>
              <Music size={28} color="#181615" />
            </View>
          )}
        </View>

        <View style={styles.heroMeta}>
          <View style={[styles.heroBadgeRow, rr]}>
            <View style={styles.firstBadge}>
              <Text style={styles.firstBadgeText}>{rtl ? 'قدم اول' : 'Start here'}</Text>
            </View>
            {song.duration_seconds > 0 && (
              <Text style={styles.durationText}>{formatSongDuration(song.duration_seconds)}</Text>
            )}
          </View>
          <Text style={[styles.heroTitle, ta]} numberOfLines={2}>
            {song.title}
          </Text>
          {!!song.artist && (
            <Text style={[styles.heroArtist, ta]} numberOfLines={1}>
              {song.artist}
            </Text>
          )}
        </View>
      </View>

      {!!song.description_fa && (
        <Text style={[styles.heroDesc, ta]} numberOfLines={2}>
          {song.description_fa}
        </Text>
      )}

      <TouchableOpacity style={[styles.heroCta, rr]} onPress={onPress} activeOpacity={0.86}>
        {locked ? (
          <Lock size={15} color="#FFFFFF" strokeWidth={2.3} />
        ) : (
          <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
        )}
        <Text style={styles.heroCtaText}>
          {locked ? (rtl ? 'باز کردن با اشتراک' : 'Unlock') : rtl ? 'شروع ترانه' : 'Start song'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

interface SongRowProps extends SongCardProps {
  showDivider: boolean;
}

export const SongRow: React.FC<SongRowProps> = ({ song, locked, rtl, showDivider, onPress }) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const lvl = LEVEL_SHORT[song.level] ?? 'A2';

  return (
    <TouchableOpacity
      style={[styles.row, showDivider && styles.hairline, rr]}
      onPress={onPress}
      activeOpacity={0.76}
    >
      {song.cover_url ? (
        <Image source={{ uri: absUrl(song.cover_url) }} style={styles.rowCover} resizeMode="cover" />
      ) : (
        <View style={[styles.rowCover, styles.coverPlaceholder]}>
          <Music size={20} color="#181615" />
        </View>
      )}

      <View style={styles.rowMeta}>
        <Text style={[styles.rowTitle, ta]} numberOfLines={1}>
          {song.title}
        </Text>
        <View style={[styles.rowSub, rr]}>
          {!!song.artist && (
            <Text style={styles.rowArtist} numberOfLines={1}>
              {song.artist}
            </Text>
          )}
          <View style={styles.lvlPill}>
            <Text style={styles.lvlText}>{rtl ? `سطح ${lvl}` : lvl}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.rowEnd, rr]}>
        {song.duration_seconds > 0 && (
          <Text style={styles.durationText}>{formatSongDuration(song.duration_seconds)}</Text>
        )}
        {locked ? (
          <Lock size={14} color="#78716C" />
        ) : (
          <Chevron size={16} color="#78716C" />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 18,
    gap: 14,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    marginBottom: 24,
  },
  heroTop: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  heroCoverWrap: { borderRadius: 16, overflow: 'hidden' },
  heroCover: { width: 88, height: 88, borderRadius: 16, backgroundColor: '#EFECE6' },
  coverPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2EFEA' },
  heroMeta: { flex: 1, gap: 6 },
  heroBadgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  firstBadge: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  firstBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#B8320A' },
  durationText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  heroTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, lineHeight: 25, color: '#181615', writingDirection: 'ltr' },
  heroArtist: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#6B6560', writingDirection: 'ltr' },
  heroDesc: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#57534E' },
  heroCta: {
    height: 48,
    borderRadius: 999,
    backgroundColor: '#F24E1E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  heroCtaText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#FFFFFF' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  hairline: { borderTopWidth: 1, borderTopColor: '#ECE7DF' },
  rowCover: { width: 54, height: 54, borderRadius: 14, backgroundColor: '#EFECE6' },
  rowMeta: { flex: 1, gap: 5 },
  rowTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615', writingDirection: 'ltr' },
  rowSub: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowArtist: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#6B6560', writingDirection: 'ltr' },
  lvlPill: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  lvlText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11, color: '#57534E' },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

