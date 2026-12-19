import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, Plus, X } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';
import { toFa } from './booksConfig';
import { countVocabStatuses, posGroupLabel, type CategorizedVocab, type VocabPos, type VocabStatus } from './vocabCategorizer';

interface UnitVocabModalProps {
  visible: boolean;
  unitTitle: string;
  vocab: CategorizedVocab[];
  addingBatch: boolean;
  addingWord: string | null;
  rtl: boolean;
  onClose: () => void;
  onPressWord: (word: string) => void;
  onAddSingle: (item: CategorizedVocab) => void;
  onAddAllNew: (items: CategorizedVocab[]) => void;
}

type StatusFilter = 'all' | VocabStatus;
const POS_ORDER: VocabPos[] = ['verb', 'noun', 'adj'];

export const UnitVocabModal: React.FC<UnitVocabModalProps> = ({
  visible, unitTitle, vocab, addingBatch, addingWord, rtl,
  onClose, onPressWord, onAddSingle, onAddAllNew,
}) => {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const rr = rtl ? styles.rowReverse : undefined;
  const stats = useMemo(() => countVocabStatuses(vocab), [vocab]);
  const newWords = useMemo(() => vocab.filter((v) => v.status === 'new'), [vocab]);
  const filtered = useMemo(() => (filter === 'all' ? vocab : vocab.filter((v) => v.status === filter)), [vocab, filter]);
  const groups = useMemo(
    () => POS_ORDER.map((pos) => ({ pos, items: filtered.filter((v) => v.pos === pos) })).filter((g) => g.items.length > 0),
    [filtered]
  );

  const tabs: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: 'all', label: rtl ? 'همه' : 'All', count: stats.total },
    { key: 'new', label: rtl ? 'جدید' : 'New', count: stats.newCount },
    { key: 'learning', label: rtl ? 'در مرور' : 'Learning', count: stats.learningCount },
    { key: 'mastered', label: rtl ? 'بلد شدم' : 'Mastered', count: stats.masteredCount },
  ];

  const handleClose = () => { setFilter('all'); onClose(); };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose}>
        <TouchableOpacity style={styles.sheet} activeOpacity={1} onPress={() => {}}>
          <View style={[styles.header, rr]}>
            <Text style={[styles.title, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
              {unitTitle.replace(/\s*\(Book\s+\d+\s*-\s*Unit\s+\d+\)\s*$/i, '').trim()}
            </Text>
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose} activeOpacity={0.8}>
              <X size={18} color="#181615" />
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filterRow, rr]}>
            {tabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key} activeOpacity={0.82} onPress={() => setFilter(tab.key)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {`${tab.label} (${rtl ? toFa(tab.count) : tab.count})`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
            {groups.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  {filter === 'new'
                    ? (rtl ? 'همه واژگان این درس به لایتنر اضافه شده‌اند.' : 'All words in this unit are already in Leitner.')
                    : (rtl ? 'موردی در این دسته وجود ندارد.' : 'No words in this category yet.')}
                </Text>
              </View>
            ) : (
              groups.map((g) => (
                <View key={g.pos} style={styles.groupBlock}>
                  <Text style={[styles.groupTitle, rtl ? styles.textRight : styles.textLeft]}>
                    {posGroupLabel(g.pos, rtl)}
                  </Text>
                  {g.items.map((item) => {
                    const addingThis = addingWord === item.word;
                    return (
                      <TouchableOpacity
                        key={item.word} activeOpacity={0.84}
                        style={[styles.wordRow, rr]} onPress={() => onPressWord(item.word)}
                      >
                        <View style={[styles.wordCol, rtl ? styles.alignEnd : styles.alignStart]}>
                          <Text style={styles.wordEn}>{item.word}</Text>
                          <Text style={styles.wordFa}>{item.meaning_fa}</Text>
                          {!!item.collocation && (
                            <View style={styles.collocPill}>
                              <Text style={styles.collocText}>{item.collocation}</Text>
                            </View>
                          )}
                        </View>
                        {item.status === 'new' ? (
                          <TouchableOpacity
                            style={styles.addBtn} activeOpacity={0.8}
                            disabled={addingThis} onPress={() => onAddSingle(item)}
                          >
                            {addingThis ? (
                              <ActivityIndicator size="small" color="#C2410C" />
                            ) : (
                              <Plus size={16} color="#C2410C" strokeWidth={2.4} />
                            )}
                          </TouchableOpacity>
                        ) : (
                          <View style={[styles.badge, item.status === 'mastered' && styles.badgeMastered]}>
                            {item.status === 'mastered' && <Check size={12} color="#059669" strokeWidth={2.6} />}
                            <Text style={[styles.badgeText, item.status === 'mastered' && styles.badgeTextMastered]}>
                              {item.status === 'mastered' ? (rtl ? 'بلد شدم' : 'Mastered') : (rtl ? 'در مرور' : 'Learning')}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))
            )}
          </ScrollView>

          {newWords.length > 0 ? (
            <TouchableOpacity
              style={styles.ctaBtn} activeOpacity={0.88}
              disabled={addingBatch} onPress={() => onAddAllNew(newWords)}
            >
              {addingBatch ? (
                <ActivityIndicator color="#181615" />
              ) : (
                <Text style={styles.ctaText}>
                  {rtl
                    ? `افزودن ${toFa(newWords.length)} واژه جدید به لایتنر`
                    : `Add ${newWords.length} new words to Leitner`}
                </Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={styles.allAddedBar}>
              <Check size={16} color="#059669" strokeWidth={2.5} />
              <Text style={styles.allAddedText}>
                {rtl ? 'همه واژگان این درس در لایتنر ثبت شده‌اند' : 'All unit words are in Leitner'}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(24, 22, 21, 0.38)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FAF8F5', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, maxHeight: '84%', gap: 12 },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 16.5, color: '#181615', writingDirection: 'ltr' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', justifyContent: 'center' },
  filterRow: { gap: 8, paddingVertical: 2 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC' },
  filterChipActive: { backgroundColor: '#181615', borderColor: '#181615' },
  filterText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#57534E' },
  filterTextActive: { color: '#FFFFFF' },
  list: { gap: 14, paddingBottom: 8 },
  groupBlock: { gap: 8 },
  groupTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#6B6560' },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#EFECE6', padding: 12 },
  wordCol: { flex: 1, gap: 2 },
  wordEn: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615', writingDirection: 'ltr' },
  wordFa: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#57534E' },
  collocPill: { marginTop: 3, backgroundColor: '#FAF8F5', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: '#EAE5DC' },
  collocText: { fontFamily: FONT_FAMILY.medium, fontSize: 11, color: '#78716C', writingDirection: 'ltr' },
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFF1EC', alignItems: 'center', justifyContent: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: '#FEF3C7' },
  badgeMastered: { backgroundColor: '#DCFCE7' },
  badgeText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11, color: '#B45309' },
  badgeTextMastered: { color: '#059669' },
  emptyBox: { paddingVertical: 32, alignItems: 'center' },
  emptyText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, color: '#78716C', textAlign: 'center' },
  ctaBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615' },
  allAddedBar: { minHeight: 46, borderRadius: 999, backgroundColor: '#DCFCE7', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  allAddedText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#059669' },
});

