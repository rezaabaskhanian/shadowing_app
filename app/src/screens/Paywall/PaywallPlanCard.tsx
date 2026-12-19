import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check } from 'lucide-react-native';

import type { SubscriptionPlan } from '../../api/billing';
import { FONT_FAMILY } from '../../theme/typography';

const BENEFITS_FA = [
  'دسترسی کامل به تمام مسیرهای یادگیری (A1 تا C1)',
  'تمرین شادویینگ، بازخورد رنگی کلمات و نسخه نیتیوتر',
  'مکالمه آزاد با مربی AI (چالش ۳ درس و نقش‌آفرینی)',
  'کتاب‌های ۴۰۰۰ واژه با دسته‌بندی و مرور لایتنر',
];

const BENEFITS_EN = [
  'Full access to all learning paths (A1 to C1)',
  'Shadowing with word-level feedback & native upgrades',
  'Free AI voice chats (3-lesson & roleplay challenges)',
  '4000 Essential Words with smart Leitner review',
];

export const PaywallBenefitsBox: React.FC<{ rtl: boolean }> = ({ rtl }) => {
  const list = rtl ? BENEFITS_FA : BENEFITS_EN;
  const rr = rtl ? styles.rowReverse : undefined;

  return (
    <View style={styles.benefitsCard}>
      {list.map((line) => (
        <View key={line} style={[styles.benefitRow, rr]}>
          <View style={styles.checkCircle}>
            <Check size={12} color="#0E7C5B" strokeWidth={2.8} />
          </View>
          <Text style={[styles.benefitText, rtl ? styles.textRight : styles.textLeft]}>
            {line}
          </Text>
        </View>
      ))}
    </View>
  );
};

interface PaywallPlanCardProps {
  plan: SubscriptionPlan;
  active: boolean;
  saving: number;
  subtitle: string;
  priceText: string;
  currencyText: string;
  saveLabel: string;
  rtl: boolean;
  onPress: () => void;
}

export const PaywallPlanCard: React.FC<PaywallPlanCardProps> = ({
  plan,
  active,
  saving,
  subtitle,
  priceText,
  currencyText,
  saveLabel,
  rtl,
  onPress,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  return (
    <TouchableOpacity
      style={[styles.planCard, active && styles.planCardActive, rr]}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <View style={[styles.radio, active && styles.radioActive]}>
        {active && <View style={styles.radioDot} />}
      </View>

      <View style={styles.planInfo}>
        <View style={[styles.nameRow, rr]}>
          <Text style={[styles.planName, active && styles.planNameActive]}>{plan.name}</Text>
          {saving > 0 && (
            <View style={styles.saveChip}>
              <Text style={styles.saveChipText}>{saveLabel}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.planSub, rtl ? styles.textRight : styles.textLeft]}>
          {subtitle}
        </Text>
      </View>

      <View style={styles.priceCol}>
        <Text style={[styles.priceValue, active && styles.planNameActive]}>{priceText}</Text>
        <Text style={styles.priceCurrency}>{currencyText}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  benefitsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    gap: 10,
    marginBottom: 18,
  },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitText: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#2B2724', lineHeight: 20 },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 15,
  },
  planCardActive: {
    backgroundColor: '#FFF1EC',
    borderColor: '#F24E1E',
    borderWidth: 1.5,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#C9C2B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: '#F24E1E' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#F24E1E' },
  planInfo: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  planName: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  planNameActive: { color: '#C2410C' },
  planSub: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#6B6560' },
  saveChip: { backgroundColor: '#DCFCE7', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  saveChipText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 10.5, color: '#059669' },
  priceCol: { alignItems: 'center' },
  priceValue: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
  priceCurrency: { fontFamily: FONT_FAMILY.regular, fontSize: 10.5, color: '#78716C' },
});

