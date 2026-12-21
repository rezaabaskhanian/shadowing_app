import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, Coins, RotateCcw, X } from 'lucide-react-native';

import { useLanguage } from '../../data/i18n';
import { FONT_FAMILY } from '../../theme/typography';
import { PaywallBenefitsBox, PaywallPlanCard } from './PaywallPlanCard';
import { formatPlanNumber, usePaywallPurchase } from './usePaywallPurchase';

export const PaywallScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const p = usePaywallPurchase(t, language);

  if (p.phase === 'success') {
    return (
      <View style={styles.screen}>
        <View style={styles.centerArea}>
          <CheckCircle2 color="#0E7C5B" size={56} />
          <Text style={styles.successTitle}>{t('paywallSuccessTitle')}</Text>
          <Text style={styles.successSub}>{t('paywallSuccessSub')}</Text>
          <TouchableOpacity
            style={styles.buyBtn}
            activeOpacity={0.86}
            onPress={() => navigation.navigate('Scenes')}
          >
            <Text style={styles.buyBtnText}>{t('paywallSuccessBtn')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (p.phase === 'loading') {
    return (
      <View style={[styles.screen, styles.centerArea]}>
        <ActivityIndicator color="#F24E1E" />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))}
          activeOpacity={0.8}
        >
          <X size={19} color="#181615" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{rtl ? 'اشتراک ویژه' : 'Premium'}</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 28 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('paywallTitle')}</Text>
        <Text style={styles.subtitle}>{t('paywallSubtitle')}</Text>

        <PaywallBenefitsBox rtl={rtl} />

        {p.plans.length === 0 ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{t('paywallPlansLoadError')}</Text>
          </View>
        ) : (
          <View style={styles.plansList}>
            {p.plans.map((plan) => {
              const saving = p.savingPercent(plan);
              return (
                <PaywallPlanCard
                  key={plan.id}
                  plan={plan}
                  active={plan.id === p.selectedId}
                  saving={saving}
                  subtitle={p.planSubtitle(plan)}
                  priceText={formatPlanNumber(plan.price_toman, language)}
                  currencyText={t('paywallToman')}
                  saveLabel={t('paywallPlanSave').replace('{n}', formatPlanNumber(saving, language))}
                  rtl={rtl}
                  onPress={() => p.setSelectedId(plan.id)}
                />
              );
            })}
          </View>
        )}

        {p.bonusDays > 0 && (
          <View style={[styles.pointsCard, rr]}>
            <View style={styles.pointsIcon}>
              <Coins color="#B45309" size={19} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pointsTitle, rtl && styles.textRight]}>
                {t('paywallRedeemPointsTitle')}
              </Text>
              <Text style={[styles.pointsSub, rtl && styles.textRight]}>
                {t('paywallRedeemPointsSub')
                  .replace('{points}', formatPlanNumber(p.points, language))
                  .replace('{days}', formatPlanNumber(p.bonusDays, language))}
              </Text>
            </View>
            <Switch
              value={p.redeemPoints}
              onValueChange={p.setRedeemPoints}
              trackColor={{ true: '#F24E1E' }}
            />
          </View>
        )}

        {p.phase === 'error' && (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, rtl && styles.textRight]}>
              {t('paywallErrorGeneric')}
            </Text>
            {!!p.errorDetail && (
              <Text style={[styles.errorDetailText, rtl && styles.textRight]}>{p.errorDetail}</Text>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[styles.buyBtn, (p.busy || !p.selectedPlan) && styles.buyBtnDisabled]}
          activeOpacity={0.86}
          disabled={p.busy || !p.selectedPlan}
          onPress={p.handleBuy}
        >
          {p.phase === 'buying' ? (
            <ActivityIndicator color="#181615" />
          ) : (
            <Text style={styles.buyBtnText}>{t('paywallBuyButton')}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={[styles.restoreBtn, rr]} activeOpacity={0.8} disabled={p.busy} onPress={p.handleRestore}>
          <RotateCcw color="#6B6560" size={14} />
          <Text style={styles.restoreBtnText}>{p.phase === 'restoring' ? t('paywallProcessing') : t('paywallRestoreButton')}</Text>
        </TouchableOpacity>
        <Text style={styles.restoreHint}>
          {rtl ? 'برای فعال‌سازی مجدد اشتراک پس از نصب دوباره اپ یا تعویض گوشی' : 'Re-activate a previous subscription after reinstalling or switching phones'}
        </Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 18, paddingBottom: 12,
  },
  closeBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF',
    borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', justifyContent: 'center',
  },
  topTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615' },
  spacer: { width: 40 },
  content: { paddingHorizontal: 18, paddingTop: 6 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 22, lineHeight: 31, color: '#181615', textAlign: 'center', marginBottom: 6 },
  subtitle: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#6B6560', textAlign: 'center', marginBottom: 18, paddingHorizontal: 6 },
  plansList: { gap: 10, marginBottom: 14 },
  pointsCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF',
    borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', padding: 14, marginBottom: 14,
  },
  pointsIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center' },
  pointsTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#181615' },
  pointsSub: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: '#6B6560', marginTop: 2 },
  errorBox: { backgroundColor: '#FEE2E2', borderRadius: 14, padding: 12, marginBottom: 14 },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#DC2626' },
  errorDetailText: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: '#6B6560', marginTop: 4 },
  buyBtn: {
    height: 54, borderRadius: 999, backgroundColor: '#F24E1E',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, marginTop: 4,
    shadowColor: '#F24E1E', shadowOpacity: 0.24, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2,
  },
  buyBtnDisabled: { opacity: 0.55 },
  buyBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
  restoreBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, marginTop: 6 },
  restoreBtnText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#6B6560' },
  restoreHint: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, lineHeight: 18, color: '#9A948C', textAlign: 'center', paddingHorizontal: 16 },
  centerArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 10 },
  successTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 20, color: '#181615', marginTop: 8 },
  successSub: { fontFamily: FONT_FAMILY.regular, fontSize: 14, color: '#6B6560', textAlign: 'center', marginBottom: 14 },
});
