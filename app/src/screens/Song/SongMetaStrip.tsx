import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Languages, Music } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import type { MemorizeLevel } from '../../components/SongMemorize';
import { FONT_FAMILY } from '../../theme/typography';
import type { SongMode } from './SongHeader';

const MEM_OPTIONS: { level: MemorizeLevel; fa: string; en: string }[] = [
  { level: 0, fa: 'کامل', en: 'Full' },
  { level: 50, fa: 'نصف', en: '50%' },
  { level: 70, fa: '۷۰٪', en: '70%' },
  { level: 100, fa: 'از حفظ', en: 'Blind' },
];

interface SongMetaStripProps {
  title: string;
  artist?: string;
  coverUrl?: string;
  mode: SongMode;
  hasInstrumental: boolean;
  showAllFa: boolean;
  memorize: MemorizeLevel;
  rtl: boolean;
  onToggleAllFa: () => void;
  onChangeMemorize: (level: MemorizeLevel) => void;
}

export const SongMetaStrip: React.FC<SongMetaStripProps> = ({
  title,
  artist,
  coverUrl,
  mode,
  hasInstrumental,
  showAllFa,
  memorize,
  rtl,
  onToggleAllFa,
  onChangeMemorize,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const sub =
    mode === 'listen'
      ? artist
        ? `${artist} · ${rtl ? 'همخوانی و تکرار' : 'Listen & repeat'}`
        : rtl
          ? 'همخوانی و تکرار'
          : 'Listen & repeat'
      : hasInstrumental
        ? rtl
          ? 'حالت کارائوکه · صدای خواننده حذف شد'
          : 'Karaoke mode · Vocals removed'
        : rtl
          ? 'نسخه بی‌کلام موجود نیست'
          : 'No instrumental available';

  return (
    <View style={styles.wrap}>
      <View style={[styles.topRow, rr]}>
        {coverUrl ? (
          <Image source={{ uri: absUrl(coverUrl) }} style={styles.cover} resizeMode="cover" />
        ) : (
          <View style={[styles.cover, styles.coverPlaceholder]}>
            <Music size={22} color="#181615" />
          </View>
        )}

        <View style={styles.meta}>
          <Text style={[styles.title, ta]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.sub, ta]} numberOfLines={1}>
            {sub}
          </Text>
        </View>
      </View>

      <View style={[styles.controlsRow, rr]}>
        {mode === 'listen' ? (
          <TouchableOpacity
            style={[styles.trBtn, showAllFa && styles.trBtnActive, rr]}
            onPress={onToggleAllFa}
            activeOpacity={0.8}
          >
            <Languages size={13} color={showAllFa ? '#B8320A' : '#57534E'} />
            <Text style={[styles.trText, showAllFa && styles.trTextActive]}>
              {rtl ? 'ترجمه فارسی' : 'Translation'}
            </Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.memLabel}>{rtl ? 'سطح حفظ:' : 'Hide:'}</Text>
        )}

        <View style={[styles.memRow, rr]}>
          {MEM_OPTIONS.map((opt) => {
            const active = memorize === opt.level;
            return (
              <TouchableOpacity
                key={opt.level}
                style={[styles.memPill, active && styles.memPillActive]}
                onPress={() => onChangeMemorize(opt.level)}
                activeOpacity={0.8}
              >
                <Text style={[styles.memText, active && styles.memTextActive]}>
                  {rtl ? opt.fa : opt.en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { paddingHorizontal: 18, paddingBottom: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: '#EFECE6' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cover: { width: 52, height: 52, borderRadius: 12, backgroundColor: '#EFECE6' },
  coverPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2EFEA' },
  meta: { flex: 1, gap: 3 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 16.5, color: '#181615', writingDirection: 'ltr' },
  sub: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  trBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F2EFEA',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  trBtnActive: { backgroundColor: '#FCEEE8' },
  trText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#57534E' },
  trTextActive: { color: '#B8320A' },
  memLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  memRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  memPill: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  memPillActive: { backgroundColor: '#FCEEE8' },
  memText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#57534E' },
  memTextActive: { fontFamily: FONT_FAMILY.bold, color: '#B8320A' },
});

