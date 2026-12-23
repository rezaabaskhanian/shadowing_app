import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, HelpCircle, Info } from 'lucide-react-native';

import type { VocabTestItem } from '../../api/assessment';
import { useLanguage } from '../../data/i18n';
import { FONT_FAMILY } from '../../theme/typography';

const STAGE_TWO_THRESHOLD = 0.7;
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface Props {
  items: VocabTestItem[];
  onDone: (answers: { item_id: string; known: boolean }[]) => void;
}

/**
 * Part 1 of Placement Test v2 (LexTALE-style Yes/No vocabulary check).
 * Real server-side multiple-choice options are used only when provided;
 * otherwise we show the honest Know / Don't Know buttons instead of fabricated distractors.
 */
export const PlacementVocabScreen: React.FC<Props> = ({ items, onDone }) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const insets = useSafeAreaInsets();

  const stageOne = useMemo(() => items.filter((i) => i.stage === 1), [items]);
  const stageTwo = useMemo(() => items.filter((i) => i.stage === 2), [items]);

  const [queue, setQueue] = useState<VocabTestItem[]>(stageOne);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ item_id: string; known: boolean }[]>([]);
  const [stage, setStage] = useState(1);

  const current = queue[index];
  const total = stage === 1 ? stageOne.length : stageOne.length + stageTwo.length;
  const done = answers.length;
  const hasServerOptions = Boolean(current?.options && current.options.length >= 2);
  const isPseudoItem =
    current?.band === 0 || (typeof current?.correct_index === 'number' && current.correct_index < 0);

  const submitKnown = (known: boolean) => {
    if (!current) return;
    const next = [...answers, { item_id: current.id, known }];
    setAnswers(next);

    if (index + 1 < queue.length) {
      setIndex(index + 1);
      return;
    }
    if (stage === 1 && stageTwo.length > 0) {
      const band3 = stageOne.filter((i) => i.band === 3);
      const knownIds = new Set(next.filter((a) => a.known).map((a) => a.item_id));
      const rate = band3.length ? band3.filter((i) => knownIds.has(i.id)).length / band3.length : 0;
      if (rate >= STAGE_TWO_THRESHOLD) {
        setStage(2);
        setQueue(stageTwo);
        setIndex(0);
        return;
      }
    }
    onDone(next);
  };

  if (!current) return null;

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
      <View style={styles.header}>
        <View style={[styles.topRow, rr]}>
          <View style={styles.spacer} />
          <View style={[styles.segTrack, rr]}>
            <View style={[styles.seg, styles.segActive]} />
            <View style={styles.seg} />
            <View style={styles.seg} />
          </View>
          <Text style={styles.counter}>
            {rtl ? `${toFa(done + 1)} از ${toFa(Math.max(1, total))}` : `${done + 1}/${Math.max(1, total)}`}
          </Text>
        </View>
        <Text style={styles.kicker}>{rtl ? 'بخش ۱ از ۳ · لغت' : 'Part 1 of 3 · Vocabulary'}</Text>
        <Text style={styles.hint}>
          {hasServerOptions
            ? rtl
              ? 'معنی درست این کلمه را انتخاب کنید'
              : 'Choose the correct meaning'
            : rtl
              ? 'آیا معنی این کلمه را به‌درستی می‌دانید؟'
              : 'Do you know the meaning of this word?'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.word}>{current.word}</Text>
        <Text style={styles.wordLabel}>{rtl ? 'واژه انگلیسی' : 'TARGET WORD'}</Text>
      </View>

      <View style={styles.footer}>
        {hasServerOptions ? (
          <View style={styles.yesNoCol}>
            <View style={styles.optionsGrid}>
              {current.options!.map((opt, idx) => (
                <TouchableOpacity
                  key={`${current.id}-${idx}`}
                  style={styles.optBtn}
                  onPress={() => submitKnown(isPseudoItem ? true : idx === current.correct_index)}
                  activeOpacity={0.84}
                >
                  <Text style={styles.optText}>{opt}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={[styles.unknownBtn, rr]} onPress={() => submitKnown(false)} activeOpacity={0.84}>
              <HelpCircle size={17} color="#57534E" strokeWidth={2} />
              <Text style={styles.unknownText}>
                {rtl ? 'نمی‌دانم / واقعی نیست' : "I don't know / Not a real word"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.yesNoCol}>
            <TouchableOpacity style={[styles.knowBtn, rr]} onPress={() => submitKnown(true)} activeOpacity={0.86}>
              <Check size={18} color="#181615" strokeWidth={2.5} />
              <Text style={styles.knowText}>
                {rtl ? 'بله، معنی‌اش را می‌دانم' : 'Yes, I know it'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.unknownBtn, rr]} onPress={() => submitKnown(false)} activeOpacity={0.84}>
              <HelpCircle size={17} color="#57534E" strokeWidth={2} />
              <Text style={styles.unknownText}>
                {rtl ? 'نمی‌دانم / واقعی نیست' : "I don't know / Not a real word"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.noteRow, rr]}>
          <Info size={13} color="#78716C" />
          <Text style={styles.note}>{t('placementV2VocabNote')}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 18, justifyContent: 'space-between' },
  header: { gap: 10, alignItems: 'center' },
  topRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10 },
  spacer: { width: 34 },
  segTrack: { flex: 1, flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 999, backgroundColor: '#EAE5DC' },
  segActive: { backgroundColor: '#F24E1E' },
  counter: { minWidth: 42, fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560', textAlign: 'center' },
  kicker: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#B8320A' },
  hint: { fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#57534E', textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingVertical: 46,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 10,
  },
  word: { fontFamily: FONT_FAMILY.bold, fontSize: 34, color: '#181615', writingDirection: 'ltr' },
  wordLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, letterSpacing: 1.2, color: '#8A837C' },
  footer: { gap: 12 },
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  optBtn: {
    width: '48%', flexGrow: 1, minHeight: 52, borderRadius: 16,
    backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#EFECE6',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 10,
  },
  optText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615', textAlign: 'center' },
  yesNoCol: { gap: 10 },
  knowBtn: {
    height: 54, borderRadius: 999, backgroundColor: '#F24E1E',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  knowText: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
  unknownBtn: {
    height: 50, borderRadius: 999, backgroundColor: '#EFECE6',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  unknownText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#3F3B37' },
  noteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 2 },
  note: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: '#6B6560', textAlign: 'center', flexShrink: 1 },
});
