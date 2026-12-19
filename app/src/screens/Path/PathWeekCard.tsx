import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronDown, ChevronUp, Layers, Lock } from 'lucide-react-native';

import type { PathItem, PathWeek } from '../../api/path';
import { FONT_FAMILY } from '../../theme/typography';
import { cleanWeekTitle, formatNum, getDisplaySessions, getWeekLessonStats, type NextStep } from './pathHelpers';
import { PathSessionRow } from './PathSessionRow';

interface PathWeekCardProps {
  week: PathWeek;
  weekIndex: number;
  open: boolean;
  isSubscribed: boolean;
  rtl: boolean;
  nextStep: NextStep | null;
  lockHintKey: string | null;
  onToggleOpen: () => void;
  onToggleLockHint: (key: string) => void;
  onOpenPaywall: () => void;
  onOpenItem: (week: PathWeek, item: PathItem) => void;
  onOpenLeitner: (week: PathWeek) => void;
  t: (k: string) => string;
}

export const PathWeekCard: React.FC<PathWeekCardProps> = ({
  week,
  weekIndex,
  open,
  isSubscribed,
  rtl,
  nextStep,
  lockHintKey,
  onToggleOpen,
  onToggleLockHint,
  onOpenPaywall,
  onOpenItem,
  onOpenLeitner,
  t,
}) => {
  const numPos = formatNum(week.position, rtl);
  const title = cleanWeekTitle(week.title_fa);
  const weekHintKey = `w-${week.id}`;
  const weekLabelPrefix = rtl ? `هفته ${numPos}` : `Week ${week.position}`;
  const stats = getWeekLessonStats(week);
  const statsDone = stats.total > 0 && stats.done === stats.total;
  const countText = stats.total > 0 ? (rtl ? `${formatNum(stats.done, true)} از ${formatNum(stats.total, true)}` : `${stats.done}/${stats.total}`) : '';

  const handleCollapsedPress = () => {
    if (week.unlocked) { onToggleOpen(); return; }
    if (!isSubscribed && weekIndex > 0) { onOpenPaywall(); return; }
    onToggleLockHint(weekHintKey);
  };

  if (!open) {
    return (
      <View style={styles.collapsedCard}>
        <TouchableOpacity style={[styles.collapsedRow, rtl && styles.rowReverse]} onPress={handleCollapsedPress} activeOpacity={0.82}>
          <View style={[styles.weekCircle, week.done && styles.weekCircleDone]}>
            {week.done ? <Check size={15} color="#059669" strokeWidth={2.5} /> : <Text style={styles.weekCircleText}>{numPos}</Text>}
          </View>
          <Text style={[styles.collapsedTitle, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
            {`${weekLabelPrefix} · ${title}`}
          </Text>
          {!week.unlocked ? (
            <Lock size={17} color="#6B6560" />
          ) : (
            <View style={[styles.trailingGroup, rtl && styles.rowReverse]}>
              {!week.done && stats.done > 0 && !!countText && <Text style={styles.collapsedCount}>{countText}</Text>}
              <ChevronDown size={18} color="#78716C" />
            </View>
          )}
        </TouchableOpacity>
        {!week.unlocked && lockHintKey === weekHintKey && (
          <Text style={[styles.lockHint, rtl ? styles.textRight : styles.textLeft]}>{t('pathWeekLockedHint')}</Text>
        )}
      </View>
    );
  }

  let eyebrow = weekLabelPrefix;
  let eyebrowColor = '#C2410C';
  if (week.is_free) eyebrow = `${weekLabelPrefix} · ${rtl ? 'رایگان' : 'Free'}`;
  else if (week.done) { eyebrow = `${weekLabelPrefix} · ${rtl ? 'تکمیل شده' : 'Completed'}`; eyebrowColor = '#059669'; }

  const displaySessions = getDisplaySessions(week);
  const leitnerTitle = rtl ? `مرور لایتنر هفته ${numPos} (اختیاری)` : `Week ${week.position} Leitner review (optional)`;
  const leitnerTime = rtl ? `${formatNum(10, true)} دقیقه` : '10 min';

  return (
    <View style={styles.expandedCard}>
      <TouchableOpacity style={[styles.expandedHeader, rtl && styles.rowReverse]} onPress={onToggleOpen} activeOpacity={0.82}>
        <View style={[styles.headerTextCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.eyebrow, { color: eyebrowColor }]}>{eyebrow}</Text>
          <Text style={[styles.expandedTitle, rtl ? styles.textRight : styles.textLeft]}>{title}</Text>
        </View>
        <View style={[styles.trailingGroup, rtl && styles.rowReverse]}>
          {!!countText && (
            <View style={[styles.countPill, statsDone && styles.countPillDone]}>
              <Text style={[styles.countPillText, statsDone && styles.countPillTextDone]}>{countText}</Text>
            </View>
          )}
          <ChevronUp size={18} color="#6B6560" />
        </View>
      </TouchableOpacity>

      <View style={styles.sessionList}>
        {displaySessions.map((entry) => {
          const hintKey = `s-${week.id}-${entry.session.no}`;
          const isNext = nextStep?.week.id === week.id && nextStep.item.key === entry.primaryItem.key;
          return (
            <PathSessionRow
              key={entry.session.no}
              entry={entry}
              isNext={isNext}
              isSubscribed={isSubscribed}
              rtl={rtl}
              lockHintVisible={lockHintKey === hintKey}
              t={t}
              onPress={() => {
                if (!entry.session.unlocked) {
                  if (!isSubscribed) onOpenPaywall();
                  else onToggleLockHint(hintKey);
                  return;
                }
                onOpenItem(week, entry.primaryItem);
              }}
            />
          );
        })}
      </View>

      <TouchableOpacity style={[styles.leitnerBar, rtl && styles.rowReverse]} onPress={() => onOpenLeitner(week)} activeOpacity={0.82}>
        <View style={[styles.leitnerGroup, rtl && styles.rowReverse]}>
          <Layers size={16} color="#57534E" />
          <Text style={styles.leitnerText} numberOfLines={1}>{leitnerTitle}</Text>
        </View>
        <Text style={styles.leitnerTime}>{leitnerTime}</Text>
      </TouchableOpacity>
    </View>
  );
};

const CARD_SHADOW = { shadowColor: '#181615', shadowOpacity: 0.03, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 };

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  collapsedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    marginBottom: 10,
    ...CARD_SHADOW,
  },
  collapsedRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  weekCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  weekCircleDone: { backgroundColor: '#DCFCE7' },
  weekCircleText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#57534E' },
  collapsedTitle: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#2B2724' },
  lockHint: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C', paddingHorizontal: 16, paddingBottom: 12 },
  expandedCard: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EAE4DC', padding: 16, marginBottom: 12, ...CARD_SHADOW },
  expandedHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 },
  trailingGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  collapsedCount: { fontFamily: FONT_FAMILY.medium, fontSize: 11, color: '#78716C' },
  countPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: '#F4F1EC' },
  countPillDone: { backgroundColor: '#DCFCE7' },
  countPillText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11, color: '#6B6560' },
  countPillTextDone: { color: '#059669' },
  headerTextCol: { flex: 1, gap: 4 },
  eyebrow: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12 },
  expandedTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615' },
  sessionList: { gap: 4 },
  leitnerBar: { marginTop: 12, borderRadius: 14, borderWidth: 1, borderColor: '#EAE5DC', backgroundColor: '#FCFBF9', paddingVertical: 11, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  leitnerGroup: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  leitnerText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#181615', flexShrink: 1 },
  leitnerTime: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C' },
});
