import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HelpCircle, Info } from 'lucide-react-native';

import { COLORS, SPACING } from '../../theme/colors';
import { FONT_FAMILY, TEXT_STYLES } from '../../theme/typography';
import { useLanguage } from '../../data/i18n';
import type { VocabTestItem } from '../../api/assessment';

/** اگر کاربر در لایه‌ی ۳ دست‌کم این سهم را بداند، دور دوم (لایه‌های ۴ و ۵) هم نشان داده می‌شود. */
const STAGE_TWO_THRESHOLD = 0.7;

/** فرهنگ پایه برای ساخت گزینه‌های ۴تایی واقعی هنگام نبود گزینه‌های سرور */
const WORD_MEANINGS_FA: Record<string, string> = {
  book: 'کتاب',
  water: 'آب',
  friend: 'دوست',
  house: 'خانه',
  happy: 'خوشحال',
  always: 'همیشه',
  travel: 'سفر کردن',
  order: 'سفارش دادن',
  coffee: 'قهوه',
  morning: 'صبح',
  improve: 'بهبود دادن',
  explain: 'توضیح دادن',
  arrive: 'رسیدن',
  decide: 'تصمیم گرفتن',
  remember: 'به خاطر آوردن',
  borrow: 'قرض گرفتن',
  prepare: 'آماده کردن',
  comfortable: 'راحت',
  schedule: 'برنامه زمانی',
  experience: 'تجربه',
  reliable: 'قابل اعتماد',
  encourage: 'تشویق کردن',
  opportunity: 'فرصت',
  efficient: 'کارآمد',
  hesitate: 'تردید کردن',
  negotiate: 'مذاکره کردن',
  perspective: 'دیدگاه',
  elaborate: 'با جزئیات توضیح دادن',
  resilient: 'تاب‌آور',
  ambiguous: 'مبهم',
};

const DISTRACTOR_POOL = [
  'صبر کردن',
  'آهسته راه رفتن',
  'پنجره',
  'فراموش کردن',
  'پرواز کردن',
  'گرسنه',
  'سخت‌کوش',
  'تغییر دادن',
  'پیشنهاد',
  'دیر رسیدن',
  'خلوت',
  'مطمئن',
  'تکرار کردن',
  'ضروری',
  'مقایسه کردن',
  'نتیجه‌گیری',
];

function buildQuizOptions(item: VocabTestItem): { options: string[]; correctIndex: number } {
  if (item.options && item.options.length >= 2 && typeof item.correct_index === 'number') {
    return { options: item.options, correctIndex: item.correct_index };
  }

  const key = (item.word || '').trim().toLowerCase();
  const realMeaning = WORD_MEANINGS_FA[key];
  // هش قطعی بر اساس شناسه آیتم تا با هر رندر ترتیب گزینه‌ها نپرد
  let seed = 0;
  for (let i = 0; i < item.id.length; i += 1) {
    seed = (seed * 31 + item.id.charCodeAt(i)) >>> 0;
  }

  const picked: string[] = [];
  for (let i = 0; i < DISTRACTOR_POOL.length && picked.length < (realMeaning ? 3 : 4); i += 1) {
    const cand = DISTRACTOR_POOL[(seed + i * 5) % DISTRACTOR_POOL.length];
    if (cand !== realMeaning && !picked.includes(cand)) {
      picked.push(cand);
    }
  }

  if (!realMeaning) {
    // کلمه ساختگی یا خارج از لیست: هیچ گزینه درستی ندارد؛ انتخاب هر معنی یعنی حدس زدن،
    // و زدن «نمی‌دانم / واقعی نیست» پاسخ صحیح (known: false) است.
    return { options: picked, correctIndex: -1 };
  }

  const correctIndex = seed % 4;
  const options = [...picked];
  options.splice(correctIndex, 0, realMeaning);
  return { options, correctIndex };
}

interface Props {
  items: VocabTestItem[];
  onDone: (answers: { item_id: string; known: boolean }[]) => void;
}

/**
 * بخش ۱ تست نسخه‌ی ۲: سنجش واقعی معنی لغت با ۴ گزینه + گزینه «نمی‌دانم / واقعی نیست».
 * به‌جای خوداظهاری بله/خیر، انتخاب معنی درست مشخص می‌کند کاربر واقعاً لغت را بلد است یا نه.
 */
export const PlacementVocabScreen: React.FC<Props> = ({ items, onDone }) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();

  const stageOne = useMemo(() => items.filter((i) => i.stage === 1), [items]);
  const stageTwo = useMemo(() => items.filter((i) => i.stage === 2), [items]);

  const [queue, setQueue] = useState<VocabTestItem[]>(stageOne);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ item_id: string; known: boolean }[]>([]);
  const [stage, setStage] = useState(1);

  const current = queue[index];
  const quiz = useMemo(() => (current ? buildQuizOptions(current) : null), [current]);
  const total = stage === 1 ? stageOne.length : stageOne.length + stageTwo.length;
  const done = answers.length;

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

  if (!current || !quiz) return null;

  const [partLabel, partName] = t('placementV2VocabKicker').split(' · ');

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.l, paddingBottom: insets.bottom + SPACING.l }]}>
      <View style={styles.header}>
        <View style={[styles.kickerRow, rtl && styles.rowReverse]}>
          <View style={styles.partChip}>
            <Text style={styles.partChipText}>{partLabel}</Text>
          </View>
          {!!partName && <Text style={styles.partName}>• {partName}</Text>}
        </View>
        <View style={[styles.progressTrack, rtl && styles.rowReverse]}>
          <View style={[styles.progressFill, { width: `${Math.max(6, Math.min(100, (done / Math.max(1, total)) * 100))}%` }]} />
        </View>
        <Text style={styles.hint}>
          {rtl
            ? 'معنی درست این کلمه را انتخاب کنید (یا اگر واقعی نیست/نمی‌دانید گزینه پایین را بزنید)'
            : 'Choose the correct meaning (or tap "I don\'t know / Not a real word")'}
        </Text>
      </View>

      <View style={styles.cardOuter}>
        <View style={styles.card}>
          <Text style={styles.word}>{current.word}</Text>
          <Text style={styles.wordLabel}>TARGET WORD</Text>
        </View>
      </View>

      <View style={styles.footerBlock}>
        <View style={styles.optionsGrid}>
          {quiz.options.map((opt, idx) => (
            <TouchableOpacity
              key={`${current.id}-${idx}`}
              style={styles.optionBtn}
              onPress={() => {
                // برای کلمه‌های واقعی: فقط انتخاب معنی درست یعنی بلد بودن؛
                // برای کلمه ساختگی (correctIndex === -1): انتخاب یک معنی یعنی حدس زدن (known=true -> سرور مچش را می‌گیرد).
                const isKnown = quiz.correctIndex === -1 ? true : idx === quiz.correctIndex;
                submitKnown(isKnown);
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.optionText}>{opt}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={[styles.unknownBtn, rtl && styles.rowReverse]} onPress={() => submitKnown(false)} activeOpacity={0.85}>
          <HelpCircle size={16} color={COLORS.muted} />
          <Text style={styles.unknownText}>
            {rtl ? 'نمی‌دانم / این کلمه واقعی نیست' : "I don't know / Not a real word"}
          </Text>
        </TouchableOpacity>

        <View style={[styles.noteRow, rtl && styles.rowReverse]}>
          <Info size={13} color={COLORS.muted} />
          <Text style={styles.note}>{t('placementV2VocabNote')}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F4', paddingHorizontal: SPACING.l, justifyContent: 'space-between' },
  rowReverse: { flexDirection: 'row-reverse' },
  header: { gap: 12, alignItems: 'center' },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  partChip: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: '#FDEBE4' },
  partChipText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: COLORS.primary },
  partName: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: COLORS.muted },
  hint: { ...TEXT_STYLES.labelSm, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
  progressTrack: { flexDirection: 'row', alignSelf: 'stretch', marginHorizontal: SPACING.l, height: 6, borderRadius: 3, backgroundColor: '#ECE8E0', overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  cardOuter: {
    marginHorizontal: SPACING.m,
    padding: 10,
    borderRadius: 26,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#EFEAE2',
    shadowColor: '#1A1D26',
    shadowOpacity: 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1ECE4',
    backgroundColor: '#FFFDFB',
    paddingVertical: SPACING.xl * 1.2,
    alignItems: 'center',
    gap: 6,
  },
  word: { fontFamily: FONT_FAMILY.bold, fontSize: 34, color: '#C24A28' },
  wordLabel: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11, letterSpacing: 1.5, color: COLORS.muted },
  footerBlock: { gap: 10 },
  optionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  optionBtn: {
    width: '48%',
    flexGrow: 1,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: '#E7E1D8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  optionText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615', textAlign: 'center' },
  unknownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F3EFEA',
  },
  unknownText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: COLORS.muted },
  noteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  note: { fontFamily: FONT_FAMILY.regular, fontSize: 11, color: COLORS.muted },
});
