import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Play } from 'lucide-react-native';

import type { Podcast } from '../../api/podcasts';
import { RtlHorizontalScroll } from '../../components/RtlHorizontalScroll';
import { FONT_FAMILY } from '../../theme/typography';

export type PodcastFilterKind = 'all' | 'offline';

const LEVEL_OPTIONS: Array<{ id: string; fa: string; en: string }> = [
  { id: 'all', fa: 'همه', en: 'All' },
  { id: 'starter', fa: 'شروع', en: 'Starter' },
  { id: 'beginner', fa: 'مبتدی', en: 'Beginner' },
  { id: 'intermediate', fa: 'متوسط', en: 'Intermediate' },
  { id: 'advanced', fa: 'پیشرفته', en: 'Advanced' },
  { id: 'proficient', fa: 'مسلط', en: 'Proficient' },
];

const toFa = (v: string | number) => String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const formatProgressMs = (ms: number, rtl: boolean) => {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const clock = `${m}:${String(s).padStart(2, '0')}`;
  return rtl ? toFa(clock) : clock;
};

interface PodcastListHeaderProps {
  rtl: boolean;
  selectedLevel: string;
  onSelectLevel: (level: string) => void;
  kind: PodcastFilterKind;
  onSelectKind: (kind: PodcastFilterKind) => void;
  offlineCount: number;
  resumePodcast?: Podcast | null;
  resumeMs?: number;
  onResume?: (podcast: Podcast) => void;
  availableLevels: Set<string>;
}

export const PodcastListHeader: React.FC<PodcastListHeaderProps> = ({
  rtl,
  selectedLevel,
  onSelectLevel,
  kind,
  onSelectKind,
  offlineCount,
  resumePodcast,
  resumeMs = 0,
  onResume,
  availableLevels,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const visibleLevels = LEVEL_OPTIONS.filter((o) => o.id === 'all' || availableLevels.has(o.id));

  return (
    <View style={styles.wrap}>
      {resumePodcast && onResume && (
        <TouchableOpacity
          style={[styles.resumeCard, rr]}
          activeOpacity={0.86}
          onPress={() => onResume(resumePodcast)}
        >
          <View style={[styles.resumeTextCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.resumeEyebrow, ta]}>
              {rtl
                ? `ادامه شنیدن · ${formatProgressMs(resumeMs, true)}`
                : `Continue · ${formatProgressMs(resumeMs, false)}`}
            </Text>
            <Text style={[styles.resumeTitle, { writingDirection: 'ltr', textAlign: rtl ? 'right' : 'left' }]} numberOfLines={1}>
              {resumePodcast.title}
            </Text>
          </View>
          <View style={styles.resumePlayBtn}>
            <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
          </View>
        </TouchableOpacity>
      )}

      <RtlHorizontalScroll rtl={rtl} style={styles.scroll} contentContainerStyle={styles.pillRow}>
        {visibleLevels.map((opt) => {
          const active = kind === 'all' && selectedLevel === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              style={[styles.pill, active && styles.pillActive]}
              activeOpacity={0.8}
              onPress={() => {
                onSelectKind('all');
                onSelectLevel(opt.id);
              }}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {rtl ? opt.fa : opt.en}
              </Text>
            </TouchableOpacity>
          );
        })}

        {offlineCount > 0 && (
          <TouchableOpacity
            style={[styles.pill, kind === 'offline' && styles.pillActive]}
            activeOpacity={0.8}
            onPress={() => onSelectKind(kind === 'offline' ? 'all' : 'offline')}
          >
            <Text style={[styles.pillText, kind === 'offline' && styles.pillTextActive]}>
              {rtl ? `آفلاین (${toFa(offlineCount)})` : `Offline (${offlineCount})`}
            </Text>
          </TouchableOpacity>
        )}
      </RtlHorizontalScroll>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { gap: 16, marginBottom: 20 },
  scroll: { flexGrow: 0 },
  pillRow: { gap: 8, alignItems: 'center' },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 18,
    paddingVertical: 15,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  resumeTextCol: { flex: 1, gap: 4 },
  resumeEyebrow: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#A33E1A' },
  resumeTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615' },
  resumePlayBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E84C22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: '#F1EFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: '#FCEEE8' },
  pillText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#3F3B37' },
  pillTextActive: { color: '#B8320A', fontFamily: FONT_FAMILY.bold },
});
