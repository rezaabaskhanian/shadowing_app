import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, Layers, MessageCircle, Sparkles } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import { isB2PlusTier, type SpeakingTier } from './b1ExtendedQa';

interface StitchStageTransitionCardProps {
  targetRound: 2 | 3 | 4;
  rtl: boolean;
  tier?: SpeakingTier;
  onStart: () => void;
}

const COPY: Record<
  2 | 3 | 4,
  {
    badgeFa: string; badgeEn: string;
    titleFa: string; titleEn: string;
    descFa: string; descEn: string;
    ctaFa: string; ctaEn: string;
  }
> = {
  2: {
    badgeFa: 'مرحله ۲ از ۴',
    badgeEn: 'Stage 2 of 4',
    titleFa: 'عالی بود! حالا جای‌خالی ۳ کلمه',
    titleEn: 'Great warm-up! Fill 3 blanks',
    descFa: 'ریتمت گرم شد؛ حالا جمله‌ها رو با حذف ۳ کلمه بگو و تلفظ کلمه‌ها رو ببین.',
    descEn: 'Your rhythm is warmed up — say each line with 3 hidden words and get color feedback.',
    ctaFa: 'شروع جای‌خالی',
    ctaEn: 'Start Fill-in',
  },
  3: {
    badgeFa: 'مرحله ۳ از ۴',
    badgeEn: 'Stage 3 of 4',
    titleFa: 'یک پله جلوتر! حذف ۵ کلمه',
    titleEn: 'Next level! Fill 5 blanks',
    descFa: 'با راهنمای کمتر، جمله‌ها رو از حافظه خودت بگو.',
    descEn: 'Practice with fewer hints and recall each sentence from memory.',
    ctaFa: 'ادامه تمرین',
    ctaEn: 'Continue Practice',
  },
  4: {
    badgeFa: 'مرحله ۴ از ۴',
    badgeEn: 'Stage 4 of 4',
    titleFa: 'حالا نوبت مکالمه‌ی خودته!',
    titleEn: 'Now say it on your own!',
    descFa: 'درباره‌ی ساختار همین درس ازت سوال می‌پرسم تا در موقعیت جدید جواب بدی.',
    descEn: "I'll ask you questions about this lesson's pattern in new situations.",
    ctaFa: 'شروع پرسش و پاسخ',
    ctaEn: 'Start Q&A',
  },
};

export const StitchStageTransitionCard: React.FC<StitchStageTransitionCardProps> = ({
  targetRound,
  rtl,
  tier = 'basic',
  onStart,
}) => {
  let c = COPY[targetRound];
  if (isB2PlusTier(tier) && targetRound === 3) {
    c = {
      ...COPY[3],
      badgeFa: 'مرحله ۲ از ۳',
      badgeEn: 'Stage 2 of 3',
      titleFa: 'مستقیم به حذف ۵ کلمه!',
      titleEn: 'Straight to 5 blanks!',
      descFa: 'در سطح B2 و C1 مرحله مقدماتی رد می‌شود تا روی اصطلاحات و حافظه تمرکز کنی.',
      descEn: 'At B2/C1 we skip the 3-blank warm-up so you focus on fluency and recall.',
    };
  } else if (tier === 'c1' && targetRound === 4) {
    c = {
      ...COPY[4],
      badgeFa: 'مرحله ۳ از ۳',
      badgeEn: 'Stage 3 of 3',
      titleFa: 'استدلال دقیق + نسخه نیتیوتر',
      titleEn: 'Nuanced reasoning + Native Upgrade',
      descFa: 'هر سوال را با استدلال ساختاریافته جواب بده؛ بعد از قبولی، نسخه C1 نیتیوتر را هم می‌بینی.',
      descEn: 'Answer with structured reasoning — after passing, see a more native C1 upgrade.',
    };
  } else if (tier === 'b2' && targetRound === 4) {
    c = {
      ...COPY[4],
      badgeFa: 'مرحله ۳ از ۳',
      badgeEn: 'Stage 3 of 3',
      titleFa: 'مقایسه دو دیدگاه + نسخه نیتیوتر',
      titleEn: 'Two perspectives + Native Upgrade',
      descFa: 'هر سوال را با مقایسه یا دلیل جواب بده؛ بعد از قبولی، نسخه B2 نیتیوتر را هم می‌بینی.',
      descEn: 'Compare sides or trade-offs — after passing, see a more natural B2 upgrade.',
    };
  } else if (tier === 'b1' && targetRound === 4) {
    c = {
      ...COPY[4],
      titleFa: 'حالا نوبت پاسخ کامل و پیوسته است!',
      titleEn: 'Now give fuller answers!',
      descFa: 'در سطح B1 به بالا، هر سوال را در ۲ جمله جواب بده و با because یا so دلیلش را هم بگو.',
      descEn: 'At B1+, answer each question in 2 sentences and add a reason using because or so.',
    };
  }

  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        {targetRound === 2 ? (
          <Layers size={30} color={COLORS.primary} />
        ) : targetRound === 3 ? (
          <Sparkles size={30} color={COLORS.primary} />
        ) : (
          <MessageCircle size={30} color={COLORS.primary} />
        )}
      </View>

      <View style={styles.stepPill}>
        <Text style={styles.stepPillText}>{rtl ? c.badgeFa : c.badgeEn}</Text>
      </View>

      <Text style={styles.title}>{rtl ? c.titleFa : c.titleEn}</Text>
      <Text style={styles.description}>{rtl ? c.descFa : c.descEn}</Text>

      <TouchableOpacity style={styles.startBtn} onPress={onStart} activeOpacity={0.88}>
        <View style={[styles.btnRow, rtl && styles.rowReverse]}>
          <Text style={styles.startBtnText}>{rtl ? c.ctaFa : c.ctaEn}</Text>
          {rtl ? <ArrowLeft size={19} color="#FFFFFF" /> : <ArrowRight size={19} color="#FFFFFF" />}
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 28, borderWidth: 1.5, borderColor: '#EFECE6',
    paddingHorizontal: 24, paddingVertical: 32, alignItems: 'center', gap: 14,
    shadowColor: '#181615', shadowOpacity: 0.06, shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
  iconCircle: {
    width: 68, height: 68, borderRadius: 34, backgroundColor: '#FFF0EB',
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  stepPill: { backgroundColor: '#FAF5EE', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5 },
  stepPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: COLORS.primary },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 23, lineHeight: 34, color: '#181615', textAlign: 'center' },
  description: {
    fontFamily: FONT_FAMILY.medium, fontSize: 16.5, lineHeight: 27,
    color: '#57534E', textAlign: 'center', marginBottom: 8,
  },
  startBtn: {
    alignSelf: 'stretch', height: 54, borderRadius: 18, backgroundColor: '#FF4D15',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FF4D15', shadowOpacity: 0.3, shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 }, elevation: 5,
  },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  startBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: '#FFFFFF' },
});
