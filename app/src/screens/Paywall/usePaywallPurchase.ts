import { useEffect, useState } from 'react';
import { useBazaar } from '@cafebazaar/react-native-poolakey';

import {
  bonusDaysForPoints,
  getSubscriptionPlans,
  verifyPurchase,
  type SubscriptionPlan,
} from '../../api/billing';
import { CAFEBAZAAR_RSA_KEY } from '../../api/config';
import { getMyPoints } from '../../api/submissions';
import { useAuth } from '../../data/AuthContext';
import { useScenes } from '../../data/ScenesContext';
import { useSubscription } from '../../data/SubscriptionContext';
import { useToast } from '../../data/ToastContext';
import { track } from '../../services/analytics';

export const LIFETIME_DAYS = 3650;
export type PaywallPhase = 'loading' | 'idle' | 'buying' | 'restoring' | 'error' | 'success';

export const formatPlanNumber = (n: number, lang: 'en' | 'fa') =>
  n.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US');

export function usePaywallPurchase(t: (key: string) => string, language: 'en' | 'fa') {
  const { reload } = useScenes();
  const { isGuest, openAuthModal } = useAuth();
  const toast = useToast();
  const { markSubscribedLocally, refreshSubscription } = useSubscription();
  const bazaar = useBazaar(CAFEBAZAAR_RSA_KEY || null);

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [phase, setPhase] = useState<PaywallPhase>('loading');
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const [redeemPoints, setRedeemPoints] = useState(false);

  useEffect(() => {
    track('paywall_viewed');
    let active = true;
    getSubscriptionPlans()
      .then((list) => {
        if (!active) return;
        setPlans(list);
        const longest = [...list].sort((a, b) => b.duration_days - a.duration_days)[0];
        setSelectedId(longest ? longest.id : null);
        setPhase('idle');
      })
      .catch((err) => {
        if (!active) return;
        setErrorDetail(err instanceof Error ? err.message : String(err));
        setPhase('error');
      });
    getMyPoints()
      .then((p) => active && setPoints(p))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectedPlan = plans.find((p) => p.id === selectedId) || null;
  const busy = phase === 'buying' || phase === 'restoring';
  const bonusDays = bonusDaysForPoints(points);

  const shortest = [...plans].sort((a, b) => a.duration_days - b.duration_days)[0];
  const basePerDay =
    shortest && shortest.duration_days > 0 ? shortest.price_toman / shortest.duration_days : 0;

  const savingPercent = (p: SubscriptionPlan) => {
    if (!basePerDay || p.duration_days <= 0 || p.duration_days >= LIFETIME_DAYS) return 0;
    const pct = Math.round((1 - p.price_toman / p.duration_days / basePerDay) * 100);
    return pct >= 5 ? pct : 0;
  };

  const planSubtitle = (p: SubscriptionPlan) => {
    if (p.duration_days >= LIFETIME_DAYS) return t('paywallPlanForever');
    if (p.duration_days >= 60) {
      const perMonth = Math.round(((p.price_toman / p.duration_days) * 30) / 1000) * 1000;
      return t('paywallPlanPerMonth').replace('{price}', formatPlanNumber(perMonth, language));
    }
    return t('paywallPlanDays').replace('{days}', formatPlanNumber(p.duration_days, language));
  };

  const handleBuy = async () => {
    if (isGuest) {
      toast.info(
        language === 'fa'
          ? 'برای خرید اشتراک، ابتدا حساب کاربری بسازید'
          : 'Please sign up before purchasing a subscription'
      );
      openAuthModal();
      return;
    }
    if (!selectedPlan || !selectedPlan.product_id) return;
    track('paywall_tapped', selectedPlan.product_id);
    setPhase('buying');
    setErrorDetail(null);
    let step: 'bazaar' | 'verify' = 'bazaar';
    try {
      const result = await bazaar.purchaseProduct(selectedPlan.product_id);
      step = 'verify';
      await verifyPurchase(selectedPlan.product_id, result.purchaseToken, redeemPoints ? points : 0);
      await bazaar.consumePurchase(result.purchaseToken).catch(() => {});
      track('purchase_completed', selectedPlan.product_id);
      markSubscribedLocally();
      await Promise.all([refreshSubscription(), reload()]);
      setPhase('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isCancel = /cancel|abort|لغو|انصراف/i.test(msg);
      const cleanReason = (isCancel ? 'cancel' : msg.replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '') || 'error').slice(0, 32);
      const safeTarget = `${selectedPlan.product_id}:${cleanReason}`.slice(0, 64);
      const event = step === 'verify' ? 'purchase_verify_error' : isCancel ? 'purchase_cancelled' : 'purchase_bazaar_error';
      track(event, safeTarget);
      setErrorDetail(msg);
      setPhase('error');
    }
  };

  const handleRestore = async () => {
    if (isGuest) {
      toast.info(
        language === 'fa'
          ? 'برای بازیابی خرید قبلی، ابتدا وارد حساب خود شوید'
          : 'Please sign in to restore previous purchases'
      );
      openAuthModal();
      return;
    }
    setPhase('restoring');
    setErrorDetail(null);
    try {
      const purchased = await bazaar.getPurchasedProducts();
      if (purchased.length === 0) {
        track('restore_empty');
        setErrorDetail(t('paywallRestoreNotFound'));
        setPhase('error');
        return;
      }
      for (const p of purchased) {
        await verifyPurchase(p.productId, p.purchaseToken);
      }
      track('restore_completed', String(purchased.length));
      markSubscribedLocally();
      await Promise.all([refreshSubscription(), reload()]);
      setPhase('success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const cleanReason = (msg.replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^_+|_+$/g, '') || 'error').slice(0, 60);
      track('restore_error', cleanReason);
      setErrorDetail(msg);
      setPhase('error');
    }
  };

  return {
    plans,
    selectedId,
    setSelectedId,
    selectedPlan,
    phase,
    busy,
    errorDetail,
    points,
    bonusDays,
    redeemPoints,
    setRedeemPoints,
    savingPercent,
    planSubtitle,
    handleBuy,
    handleRestore,
  };
}

