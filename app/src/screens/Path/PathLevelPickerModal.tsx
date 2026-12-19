import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react-native';

import type { PathSummary } from '../../api/path';
import { LEVEL_ROADMAP } from '../../data/levelRoadmap';
import { FONT_FAMILY } from '../../theme/typography';
import { formatNum } from './pathHelpers';

interface PathLevelPickerModalProps {
  visible: boolean;
  paths: PathSummary[];
  currentLevel: string;
  rtl: boolean;
  onSelect: (level: string) => void;
  onClose: () => void;
}

export const PathLevelPickerModal: React.FC<PathLevelPickerModalProps> = ({
  visible,
  paths,
  currentLevel,
  rtl,
  onSelect,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={styles.sheet} activeOpacity={1} onPress={() => {}}>
          <View style={[styles.header, rtl && styles.rowReverse]}>
            <Text style={styles.title}>{rtl ? 'انتخاب مسیر و سطح' : 'Switch learning path'}</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
              <X size={18} color="#181615" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
            {paths.map((p) => {
              const info = LEVEL_ROADMAP[p.level];
              const active = p.level === currentLevel;
              const name = info ? (rtl ? info.titleFa : info.titleEn) : p.title_fa || p.level;
              const cefr = info?.cefr || '';
              const weeksLabel = rtl
                ? `مسیر ${formatNum(p.weeks_total, true)} هفته‌ای`
                : `${p.weeks_total}-week path`;
              const doneLabel =
                p.weeks_done > 0
                  ? rtl
                    ? ` · ${formatNum(p.weeks_done, true)} هفته تکمیل`
                    : ` · ${p.weeks_done} done`
                  : '';

              return (
                <TouchableOpacity
                  key={p.id || p.level}
                  style={[styles.row, active && styles.rowActive, rtl && styles.rowReverse]}
                  onPress={() => onSelect(p.level)}
                  activeOpacity={0.82}
                >
                  <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
                    <View style={[styles.nameRow, rtl && styles.rowReverse]}>
                      <Text style={styles.rowTitle}>{name}</Text>
                      {!!cefr && (
                        <View style={[styles.cefrTag, active && styles.cefrTagActive]}>
                          <Text style={[styles.cefrText, active && styles.cefrTextActive]}>{cefr}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.rowSub, rtl ? styles.textRight : styles.textLeft]}>
                      {weeksLabel}
                      {doneLabel}
                    </Text>
                  </View>

                  {active ? (
                    <View style={styles.checkCircle}>
                      <Check size={14} color="#FFFFFF" strokeWidth={2.6} />
                    </View>
                  ) : rtl ? (
                    <ChevronLeft size={18} color="#78716C" />
                  ) : (
                    <ChevronRight size={18} color="#78716C" />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.38)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FAF8F5',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 28,
    maxHeight: '75%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615' },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
  },
  rowActive: {
    backgroundColor: '#FFF1EC',
    borderColor: '#F9D5C6',
  },
  textCol: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  cefrTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#F2EFEA',
  },
  cefrTagActive: { backgroundColor: '#FFFFFF' },
  cefrText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11, color: '#6B6560' },
  cefrTextActive: { color: '#C2410C' },
  rowSub: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C' },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F24E1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

