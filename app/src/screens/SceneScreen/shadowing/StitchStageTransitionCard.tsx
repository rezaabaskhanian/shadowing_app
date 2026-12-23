import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react-native';

import { FONT_FAMILY } from '../../../theme/typography';
import { isB2PlusTier, type SpeakingTier } from './b1ExtendedQa';

interface StitchStageTransitionCardProps {
  targetRound: 2 | 3 | 4;
  rtl: boolean;
  tier?: SpeakingTier;
  onStart: () => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const STEPS = [
  { num: 1, fa: 'تکرار هم‌زمان با متن کامل', en: 'Listen & echo with full text' },
  { num: 2, fa: 'جایگزینی کلمه‌های کلیدی', en: 'Fill 3 missing key words' },
  { num: 3, fa: 'حذف ۵ کلمه (چالش حافظه)', en: 'Recall with 5 hidden words' },
  { num: 4, fa: 'بیان مستقل بدون متن', en: 'Speak independently' },
];

const COPY: Record<2 | 3 | 4, { badgeFa: string; badgeEn: string; titleFa: string; titleEn: string; descFa: string; descEn: string; ctaFa: string; ctaEn: string }> = {
  2: {
    badgeFa: 'پله دوم · تمرین یادآوری', badgeEn: 'Step 2 · Recall drill',
    titleFa: 'عالی بود! حالا جای‌خالی ۳ کلمه', titleEn: 'Great warm-up! 3 blanks',
    descFa: 'ریتمت گرم شد؛ حالا جمله‌ها را با حذف ۳ کلمه بگو و تلفظ کلمه‌ها را ببین.', descEn: 'Say each line with 3 hidden words and see color feedback.',
    ctaFa: 'شروع جای‌خالی', ctaEn: 'Start Fill-in',
  },
  3: {
    badgeFa: 'پله سوم · چالش حافظه', badgeEn: 'Step 3 · Memory challenge',
    titleFa: 'یک پله جلوتر! حذف ۵ کلمه', titleEn: 'Next level! Hide 5 words',
    descFa: 'با راهنمای کمتر، جمله‌ها را از حافظه‌ی خودت و با ریتم طبیعی بگو.', descEn: 'Recall each sentence from memory with fewer hints.',
    ctaFa: 'ادامه تمرین', ctaEn: 'Continue Practice',
  },
  4: {
    badgeFa: 'پله چهارم · مکالمه آزاد', badgeEn: 'Step 4 · Independent speaking',
    titleFa: 'حالا نوبت مکالمه‌ی خودته!', titleEn: 'Now say it on your own!',
    descFa: 'درباره‌ی ساختار همین درس از تو سؤال می‌پرسم تا در موقعیت جدید جواب بدهی.', descEn: 'Answer real questions using this lesson’s pattern.',
    ctaFa: 'شروع پرسش و پاسخ', ctaEn: 'Start Q&A',
  },
};

export const StitchStageTransitionCard: React.FC<StitchStageTransitionCardProps> = ({
  targetRound, rtl, tier = 'basic', onStart,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  let c = COPY[targetRound];

  if (isB2PlusTier(tier) && targetRound === 3) {
    c = { ...COPY[3], badgeFa: 'مرحله ۲ از ۳', badgeEn: 'Stage 2 of 3', titleFa: 'مستقیم به حذف ۵ کلمه!', titleEn: 'Straight to 5 blanks!' };
  } else if (tier === 'c1' && targetRound === 4) {
    c = { ...COPY[4], badgeFa: 'مرحله ۳ از ۳', badgeEn: 'Stage 3 of 3', titleFa: 'استدلال دقیق + نسخه نیتیوتر', titleEn: 'Nuanced reasoning + Native upgrade' };
  } else if (tier === 'b2' && targetRound === 4) {
    c = { ...COPY[4], badgeFa: 'مرحله ۳ از ۳', badgeEn: 'Stage 3 of 3', titleFa: 'مقایسه دو دیدگاه + نسخه نیتیوتر', titleEn: 'Two perspectives + Native upgrade' };
  } else if (tier === 'b1' && targetRound === 4) {
    c = { ...COPY[4], titleFa: 'حالا نوبت پاسخ کامل و پیوسته است!', titleEn: 'Now give fuller answers!' };
  }

  return (
    <View style={styles.root}>
      <View style={styles.body}>
        <View style={[styles.badge, rtl ? styles.selfEnd : styles.selfStart]}>
          <Text style={styles.badgeText}>{rtl ? c.badgeFa : c.badgeEn}</Text>
        </View>

        <Text style={[styles.title, ta]}>{rtl ? c.titleFa : c.titleEn}</Text>
        <Text style={[styles.desc, ta]}>{rtl ? c.descFa : c.descEn}</Text>

        <View style={styles.stepsCard}>
          {STEPS.map((st, idx) => {
            const done = st.num < targetRound;
            const current = st.num === targetRound;
            return (
              <View key={st.num} style={[styles.stepRow, idx > 0 && styles.hairline, rr]}>
                <View style={[styles.numCircle, done && styles.numDone, current && styles.numCurrent]}>
                  {done ? (
                    <Check size={13} color="#0E7C5B" strokeWidth={2.8} />
                  ) : (
                    <Text style={[styles.numText, current && styles.numTextCurrent]}>
                      {rtl ? toFa(st.num) : st.num}
                    </Text>
                  )}
                </View>

                <Text style={[styles.stepLabel, current && styles.stepLabelCurrent, ta]} numberOfLines={1}>
                  {rtl
                    ? `${toFa(st.num)}. ${st.fa}${current ? ' (مرحله فعلی)' : ''}`
                    : `${st.num}. ${st.en}${current ? ' (current)' : ''}`}
                </Text>

                {done ? (
                  <Text style={styles.doneTag}>{rtl ? 'تکمیل' : 'Done'}</Text>
                ) : current ? (
                  <Text style={styles.readyTag}>{rtl ? 'آماده' : 'Ready'}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      </View>

      <TouchableOpacity style={[styles.ctaBtn, rr]} onPress={onStart} activeOpacity={0.86}>
        <Text style={styles.ctaText}>{rtl ? c.ctaFa : c.ctaEn}</Text>
        {rtl ? <ArrowLeft size={17} color="#181615" strokeWidth={2.4} /> : <ArrowRight size={17} color="#181615" strokeWidth={2.4} />}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  selfEnd: { alignSelf: 'flex-end' },
  selfStart: { alignSelf: 'flex-start' },
  root: { flex: 1, justifyContent: 'space-between', paddingTop: 24, paddingBottom: 14 },
  body: { gap: 14 },
  badge: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 25, lineHeight: 35, color: '#181615' },
  desc: { fontFamily: FONT_FAMILY.regular, fontSize: 15, lineHeight: 25, color: '#57534E', marginBottom: 8 },
  stepsCard: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 16, paddingVertical: 4 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 13 },
  hairline: { borderTopWidth: 1, borderTopColor: '#F2EFEA' },
  numCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  numDone: { backgroundColor: '#E7F0EE' },
  numCurrent: { backgroundColor: '#FCEEE8' },
  numText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#6B6560' },
  numTextCurrent: { color: '#B8320A' },
  stepLabel: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#57534E' },
  stepLabelCurrent: { fontFamily: FONT_FAMILY.bold, color: '#181615' },
  doneTag: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#0E7C5B' },
  readyTag: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  ctaBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ctaText: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
});
