import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronDown, X } from 'lucide-react-native';

import type { ClipLevel } from '../../api/videoClips';
import { FONT_FAMILY } from '../../theme/typography';

export type SourceFilter = 'all' | 'lesson' | 'flow' | 'movie';

const LEVEL_OPTIONS: { id: ClipLevel | ''; label: string }[] = [
  { id: '', label: 'همه سطوح' },
  { id: 'beginner', label: 'مبتدی' },
  { id: 'intermediate', label: 'متوسط' },
  { id: 'advanced', label: 'پیشرفته' },
];

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface VideoClipListHeaderProps {
  title: string;
  level: ClipLevel | '';
  source: SourceFilter;
  allCount: number;
  lessonCount: number;
  movieCount: number;
  rtl: boolean;
  onClose: () => void;
  onSelectLevel: (next: ClipLevel | '') => void;
  onSelectSource: (next: SourceFilter) => void;
}

export const VideoClipListHeader: React.FC<VideoClipListHeaderProps> = ({
  title,
  level,
  source,
  allCount,
  lessonCount,
  movieCount,
  rtl,
  onClose,
  onSelectLevel,
  onSelectSource,
}) => {
  const [levelOpen, setLevelOpen] = useState(false);
  const activeLevelLabel = LEVEL_OPTIONS.find((o) => o.id === level)?.label ?? 'همه سطوح';

  const tabs: { id: SourceFilter; label: string }[] = [
    { id: 'all', label: rtl ? `همه (${toFa(allCount)})` : `All (${allCount})` },
    { id: 'lesson', label: rtl ? `کلیپ‌های درسی (${toFa(lessonCount)})` : `Lessons (${lessonCount})` },
    ...(movieCount > 0 ? [{ id: 'movie' as SourceFilter, label: rtl ? 'سریال‌ها' : 'Series' }] : []),
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.78} hitSlop={8}>
          <X size={21} color="#181615" strokeWidth={2.2} />
        </TouchableOpacity>

        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>

        <TouchableOpacity style={styles.levelBtn} onPress={() => setLevelOpen(true)} activeOpacity={0.8}>
          <ChevronDown size={14} color="#3F3B37" strokeWidth={2.2} />
          <Text style={styles.levelBtnText}>{activeLevelLabel}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.tabsRow, rtl && styles.rowReverse]}>
        {tabs.map((tab) => {
          const active = source === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => onSelectSource(tab.id)}
              activeOpacity={0.82}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Modal visible={levelOpen} transparent animationType="fade" onRequestClose={() => setLevelOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setLevelOpen(false)}>
          <View style={styles.sheet}>
            <Text style={[styles.sheetTitle, rtl && styles.textRight]}>انتخاب سطح</Text>
            {LEVEL_OPTIONS.map((opt) => {
              const selected = level === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id || 'all'}
                  style={[styles.optRow, selected && styles.optRowActive, rtl && styles.rowReverse]}
                  onPress={() => {
                    onSelectLevel(opt.id);
                    setLevelOpen(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.optText, selected && styles.optTextActive]}>{opt.label}</Text>
                  {selected && <Check size={16} color="#E84C22" strokeWidth={2.5} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  wrap: { paddingHorizontal: 18, paddingTop: 6, paddingBottom: 12, gap: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615', textAlign: 'center' },
  levelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F2EFEA',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  levelBtnText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#3F3B37' },
  tabsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  tabPill: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  tabPillActive: { backgroundColor: '#FCEEE8' },
  tabText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#3F3B37' },
  tabTextActive: { fontFamily: FONT_FAMILY.bold, color: '#B8320A' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,22,21,0.3)',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  sheet: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, gap: 6 },
  sheetTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615', marginBottom: 4, paddingHorizontal: 8 },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  optRowActive: { backgroundColor: '#FFF5F1' },
  optText: { fontFamily: FONT_FAMILY.medium, fontSize: 14.5, color: '#3F3B37' },
  optTextActive: { fontFamily: FONT_FAMILY.bold, color: '#B8320A' },
});

