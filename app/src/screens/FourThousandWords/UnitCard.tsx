import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, Headphones, Lock, Mic } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';
import { toFa } from './booksConfig';
import { countVocabStatuses, type CategorizedVocab } from './vocabCategorizer';

interface UnitCardProps {
  unitNo: number;
  title: string;
  subtitle?: string;
  vocab: CategorizedVocab[];
  isLocked: boolean;
  rtl: boolean;
  onStartShadowing: () => void;
  onOpenPodcast: () => void;
  onOpenVocab: () => void;
}

const DOT_COLORS: Record<CategorizedVocab['status'], string> = {
  new: '#F24E1E',
  learning: '#D97706',
  mastered: '#0E7C5B',
};

export const UnitCard: React.FC<UnitCardProps> = ({
  unitNo,
  title,
  subtitle,
  vocab,
  isLocked,
  rtl,
  onStartShadowing,
  onOpenPodcast,
  onOpenVocab,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const stats = countVocabStatuses(vocab);
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const cleanTitle = title.replace(/\s*\(Book\s+\d+\s*-\s*Unit\s+\d+\)\s*$/i, '').trim() || title;

  let statusPillLabel = '';
  let statusPillMastered = false;
  if (!isLocked && stats.total > 0) {
    if (stats.newCount === 0 && stats.learningCount === 0) {
      statusPillLabel = rtl ? 'تسلط کامل' : 'Mastered';
      statusPillMastered = true;
    } else if (stats.newCount > 0) {
      statusPillLabel = rtl ? `${toFa(stats.newCount)} جدید` : `${stats.newCount} new`;
    } else {
      statusPillLabel = rtl ? `${toFa(stats.learningCount)} در مرور` : `${stats.learningCount} reviewing`;
    }
  }

  return (
    <View style={[styles.card, isLocked && styles.cardLocked]}>
      <View style={[styles.headerRow, rr]}>
        <View style={[styles.unitBadge, !isLocked && styles.unitBadgeOpen]}>
          {isLocked ? (
            <Lock size={14} color="#78716C" />
          ) : (
            <Text style={styles.unitBadgeText}>{rtl ? toFa(unitNo) : unitNo}</Text>
          )}
        </View>

        <View style={[styles.titleCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.title, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
            {cleanTitle}
          </Text>
          {!!subtitle && (
            <Text style={[styles.subtitle, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>

        {statusPillLabel ? (
          <View style={[styles.statusPill, statusPillMastered && styles.statusPillDone]}>
            <Text style={[styles.statusPillText, statusPillMastered && styles.statusPillTextDone]}>
              {statusPillLabel}
            </Text>
          </View>
        ) : null}
      </View>

      {stats.total > 0 && (
        <TouchableOpacity style={styles.vocabStrip} onPress={onOpenVocab} activeOpacity={0.82}>
          <View style={[styles.pillsRow, rr]}>
            {vocab.slice(0, 4).map((v) => (
              <View key={v.word} style={[styles.wordChip, rr]}>
                <View style={[styles.statusDot, { backgroundColor: DOT_COLORS[v.status] }]} />
                <Text style={styles.wordText} numberOfLines={1}>
                  {v.word}
                </Text>
              </View>
            ))}
          </View>
          <View style={[styles.stripFooter, rr]}>
            <Text style={styles.stripLink}>
              {rtl
                ? `دسته‌بندی ${toFa(stats.total)} واژه و همایندها`
                : `Categorize ${stats.total} words`}
            </Text>
            <Chevron size={14} color="#C2410C" />
          </View>
        </TouchableOpacity>
      )}

      <View style={[styles.actionsRow, rr]}>
        <TouchableOpacity
          style={[styles.primaryBtn, isLocked && styles.primaryBtnLocked, rr]}
          onPress={onStartShadowing}
          activeOpacity={0.86}
        >
          {isLocked ? (
            <Lock size={15} color="#181615" />
          ) : (
            <Mic size={15} color="#181615" strokeWidth={2.2} />
          )}
          <Text style={styles.primaryBtnText}>
            {isLocked
              ? (rtl ? 'باز کردن با اشتراک' : 'Unlock unit')
              : (rtl ? 'شروع شادویینگ' : 'Start shadowing')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.secondaryBtn, rr]} onPress={onOpenPodcast} activeOpacity={0.84}>
          <Headphones size={15} color="#181615" strokeWidth={2.1} />
          <Text style={styles.secondaryBtnText}>{rtl ? 'داستان صوتی' : 'Audio story'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    marginBottom: 12,
    gap: 12,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardLocked: { backgroundColor: '#FCFBF9' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unitBadge: {
    width: 34, height: 34, borderRadius: 17, backgroundColor: '#F2EFEA',
    alignItems: 'center', justifyContent: 'center',
  },
  unitBadgeOpen: { backgroundColor: '#FFF1EC' },
  unitBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#C2410C' },
  titleCol: { flex: 1, gap: 2 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615', writingDirection: 'ltr' },
  subtitle: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C' },
  statusPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: '#FFF1EC' },
  statusPillDone: { backgroundColor: '#DCFCE7' },
  statusPillText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11, color: '#C2410C' },
  statusPillTextDone: { color: '#059669' },
  vocabStrip: {
    backgroundColor: '#FAF8F5', borderRadius: 14, borderWidth: 1, borderColor: '#EFECE6',
    padding: 10, gap: 8,
  },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  wordChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#FFFFFF', borderRadius: 999, borderWidth: 1, borderColor: '#EAE5DC',
    paddingHorizontal: 9, paddingVertical: 4,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  wordText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#181615', writingDirection: 'ltr' },
  stripFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stripLink: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#C2410C' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  primaryBtn: {
    flex: 1.35, minHeight: 44, borderRadius: 999, backgroundColor: '#F24E1E',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12,
  },
  primaryBtnLocked: { backgroundColor: '#F2EFEA' },
  primaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#181615' },
  secondaryBtn: {
    flex: 1, minHeight: 44, borderRadius: 999, backgroundColor: '#FAF8F5',
    borderWidth: 1, borderColor: '#EAE5DC', flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 10,
  },
  secondaryBtnText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#181615' },
});

