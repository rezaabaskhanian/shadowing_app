import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Lock } from 'lucide-react-native';

import type { PathItem, PathWeek } from '../../api/path';
import { FONT_FAMILY } from '../../theme/typography';
import {
  cleanWeekTitle,
  formatNum,
  getDisplaySessions,
  getItemDisplayTitle,
  type NextStep,
} from './pathHelpers';
import { PathNextLessonHero } from './PathNextLessonHero';
import { PathWeekExtrasBar } from './PathWeekExtrasBar';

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

const padTwo = (n: number) => (n < 10 ? `0${n}` : String(n));

export const PathWeekCard: React.FC<PathWeekCardProps> = ({
  week, weekIndex, open, isSubscribed, rtl, nextStep, lockHintKey,
  onToggleOpen, onToggleLockHint, onOpenPaywall, onOpenItem, onOpenLeitner, t,
}) => {
  const numPos = formatNum(week.position, rtl);
  const title = cleanWeekTitle(week.title_fa);
  const weekHintKey = `w-${week.id}`;
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  const handleCollapsedPress = () => {
    if (week.unlocked) { onToggleOpen(); return; }
    if (!isSubscribed && weekIndex > 0) { onOpenPaywall(); return; }
    onToggleLockHint(weekHintKey);
  };

  if (!open) {
    const eyebrow = !week.unlocked
      ? rtl ? `هفته ${numPos} · قفل` : `Week ${week.position} · Locked`
      : week.done
        ? rtl ? `هفته ${numPos} · تکمیل شد` : `Week ${week.position} · Completed`
        : rtl ? `هفته ${numPos}` : `Week ${week.position}`;
    return (
      <View style={styles.collapsedWrap}>
        <TouchableOpacity style={[styles.collapsedRow, rr]} onPress={handleCollapsedPress} activeOpacity={0.78}>
          <View style={[styles.collapsedText, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.collapsedEyebrow, ta]}>{eyebrow}</Text>
            <Text style={[styles.collapsedTitle, ta]} numberOfLines={1}>{title}</Text>
          </View>
          {!week.unlocked ? <Lock size={16} color="#78716C" /> : week.done ? <Check size={16} color="#059669" /> : <ChevronDown size={18} color="#78716C" />}
        </TouchableOpacity>
        {!week.unlocked && lockHintKey === weekHintKey && (
          <Text style={[styles.lockHint, ta]}>{t('pathWeekLockedHint')}</Text>
        )}
      </View>
    );
  }

  const displaySessions = getDisplaySessions(week);
  const heroEntry = displaySessions.find(
    (entry) => nextStep?.week.id === week.id && nextStep.item.key === entry.primaryItem.key,
  );
  const listEntries = displaySessions.filter((entry) => entry !== heroEntry);

  return (
    <View style={styles.openWrap}>
      {heroEntry && (
        <PathNextLessonHero
          lessonNo={heroEntry.session.no}
          title={getItemDisplayTitle(heroEntry.primaryItem, heroEntry.session, t)}
          minutes={heroEntry.primaryItem.minutes || 5}
          started={heroEntry.session.items.some((i) => i.done)}
          rtl={rtl}
          onPress={() => onOpenItem(week, heroEntry.primaryItem)}
        />
      )}

      {listEntries.length > 0 && (
        <View style={styles.listWrap}>
          {listEntries.map((entry, idx) => {
            const locked = !entry.session.unlocked || (!isSubscribed && !week.is_free);
            const done = entry.primaryItem.done;
            const label = getItemDisplayTitle(entry.primaryItem, entry.session, t);
            const hintKey = `s-${week.id}-${entry.session.no}`;
            const minutes = entry.primaryItem.minutes || 5;
            return (
              <View key={entry.session.no}>
                {idx > 0 && <View style={styles.hairline} />}
                <TouchableOpacity
                  style={[styles.lessonRow, rr]}
                  activeOpacity={0.74}
                  onPress={() => {
                    if (!entry.session.unlocked) {
                      if (!isSubscribed) onOpenPaywall();
                      else onToggleLockHint(hintKey);
                      return;
                    }
                    onOpenItem(week, entry.primaryItem);
                  }}
                >
                  <Text style={styles.lessonNum}>{padTwo(entry.session.no)}</Text>
                  <Text style={[styles.lessonTitle, locked && styles.lessonTitleLocked]} numberOfLines={1}>
                    {label}
                  </Text>
                  {done ? (
                    <Check size={16} color="#059669" strokeWidth={2.5} />
                  ) : locked ? (
                    <Lock size={15} color="#78716C" />
                  ) : (
                    <View style={[styles.metaRight, rr]}>
                      <Text style={styles.lessonMin}>{rtl ? `${formatNum(minutes, true)} دقیقه` : `${minutes} min`}</Text>
                      <Chevron size={15} color="#78716C" />
                    </View>
                  )}
                </TouchableOpacity>
                {!entry.session.unlocked && lockHintKey === hintKey && (
                  <Text style={[styles.lockHint, ta]}>{t('pathSessionLockedHint')}</Text>
                )}
              </View>
            );
          })}
        </View>
      )}

      <PathWeekExtrasBar
        week={week} numPos={numPos} isSubscribed={isSubscribed} rtl={rtl}
        onOpenItem={onOpenItem} onOpenLeitner={onOpenLeitner} onOpenPaywall={onOpenPaywall}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  openWrap: { marginBottom: 16 },
  listWrap: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#EFECE6' },
  hairline: { height: 1, backgroundColor: '#EFECE6' },
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15, paddingHorizontal: 2 },
  lessonNum: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#78716C', width: 22 },
  lessonTitle: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  lessonTitleLocked: { color: '#78716C' },
  metaRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lessonMin: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C' },
  collapsedWrap: { borderTopWidth: 1, borderColor: '#EFECE6', paddingVertical: 12 },
  collapsedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 2 },
  collapsedText: { flex: 1, gap: 2 },
  collapsedEyebrow: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#78716C' },
  collapsedTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#3F3B37' },
  lockHint: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C', paddingTop: 6 },
});
