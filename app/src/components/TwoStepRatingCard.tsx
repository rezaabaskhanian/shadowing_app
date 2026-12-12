import React, { useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { MessageSquareHeart, Star, X } from 'lucide-react-native';

import { FONT_FAMILY } from '../theme/typography';
import { getUserStreak } from '../api/progress';
import { useAuth } from '../data/AuthContext';

const STORAGE_FIRST_SEEN = '@lingoflow_first_seen_at_v1';
const STORAGE_RATING_STATE = '@lingoflow_rating_state_v1';
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
const ANDROID_PACKAGE = 'com.shadowingapp';

interface TwoStepRatingCardProps {
  /** فقط وقتی جلسه موفق بوده یا بدون نمره‌ی پایین تمام شده نمایش داده می‌شود */
  eligible?: boolean;
  rtl: boolean;
}

type Step = 'ask' | 'store' | 'feedback' | 'thanks';

/**
 * فیلتر دو مرحله‌ای امتیازدهی در صفحه‌ی نتیجه‌ی تمرین:
 * ۱) ابتدا میزان رضایت کاربر پرسیده می‌شود؛
 * ۲) کاربران راضی به استور هدایت می‌شوند و کاربران ناراضی به فرم بازخورد داخل اپ.
 */
export const TwoStepRatingCard: React.FC<TwoStepRatingCardProps> = ({
  eligible = true,
  rtl,
}) => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<Step>('ask');

  useEffect(() => {
    if (!eligible) return;
    let active = true;

    (async () => {
      try {
        const stateRaw = await AsyncStorage.getItem(STORAGE_RATING_STATE);
        if (stateRaw === 'rated') return;
        if (stateRaw?.startsWith('dismissed:')) {
          const ts = Number(stateRaw.split(':')[1] || 0);
          if (Date.now() - ts < DISMISS_COOLDOWN_MS) return;
        }

        const now = Date.now();
        let firstSeen = Number(await AsyncStorage.getItem(STORAGE_FIRST_SEEN));
        if (!firstSeen) {
          firstSeen = now;
          await AsyncStorage.setItem(STORAGE_FIRST_SEEN, String(now));
        }

        const threeDaysPassed = now - firstSeen >= THREE_DAYS_MS;
        let streakEligible = false;
        if (!threeDaysPassed && user?.id) {
          const streakRes = await getUserStreak(user.id).catch(() => null);
          streakEligible = (streakRes?.current_streak || 0) >= 3;
        }

        if (active && (threeDaysPassed || streakEligible)) {
          setVisible(true);
        }
      } catch {
        // در صورت خطای حافظه مزاحم کاربر نمی‌شویم
      }
    })();

    return () => {
      active = false;
    };
  }, [eligible, user?.id]);

  if (!visible) return null;

  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  const handleDismiss = async () => {
    setVisible(false);
    await AsyncStorage.setItem(STORAGE_RATING_STATE, `dismissed:${Date.now()}`).catch(() => {});
  };

  const handleOpenStore = async () => {
    await AsyncStorage.setItem(STORAGE_RATING_STATE, 'rated').catch(() => {});
    setStep('thanks');

    try {
      if (Platform.OS === 'android') {
        const bazaarUri = `bazaar://details?id=${ANDROID_PACKAGE}`;
        const canBazaar = await Linking.canOpenURL(bazaarUri).catch(() => false);
        if (canBazaar) {
          await Linking.openURL(bazaarUri);
          return;
        }
        const marketUri = `market://details?id=${ANDROID_PACKAGE}`;
        const canMarket = await Linking.canOpenURL(marketUri).catch(() => false);
        if (canMarket) {
          await Linking.openURL(marketUri);
          return;
        }
        await Linking.openURL(`https://cafebazaar.ir/app/${ANDROID_PACKAGE}`);
      } else {
        await Linking.openURL(`https://apps.apple.com/search?term=LingoFlow`);
      }
    } catch {
      // اگر لینک باز نشد، پیام تشکر نمایش داده می‌شود
    }
  };

  const handleOpenFeedback = async () => {
    setVisible(false);
    await AsyncStorage.setItem(STORAGE_RATING_STATE, `dismissed:${Date.now()}`).catch(() => {});
    navigation.navigate('ContactUs');
  };

  if (step === 'thanks') {
    return (
      <View style={styles.card}>
        <Text style={[styles.title, { textAlign: 'center' }]}>
          {rtl ? 'ممنون از همراهی و حمایتت ❤️' : 'Thank you for your support ❤️'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={[styles.topRow, rr]}>
        <View style={[styles.titleRow, rr]}>
          <View style={styles.iconWrap}>
            {step === 'feedback' ? (
              <MessageSquareHeart size={17} color="#FF4D15" strokeWidth={2.2} />
            ) : (
              <Star size={17} color="#FF4D15" fill="#FF4D15" />
            )}
          </View>
          <Text style={[styles.title, ta]}>
            {step === 'ask'
              ? rtl
                ? 'تا اینجا از لینگوفلو راضی بودی؟'
                : 'Enjoying LingoFlow so far?'
              : step === 'store'
              ? rtl
                ? 'خوشحالیم! به ما ۵ ستاره بده 🌟'
                : 'Glad to hear it! Rate us 5 stars 🌟'
              : rtl
              ? 'نظرت برای ما خیلی مهمه'
              : 'Your feedback helps us improve'}
          </Text>
        </View>

        <TouchableOpacity onPress={handleDismiss} hitSlop={10} style={styles.closeBtn}>
          <X size={16} color="#6B6560" />
        </TouchableOpacity>
      </View>

      <Text style={[styles.sub, ta]}>
        {step === 'ask'
          ? rtl
            ? 'تجربه‌ی تمرین مکالمه‌ات توی این چند روز چطور بوده؟'
            : 'How has your speaking practice been over the last few days?'
          : step === 'store'
          ? rtl
            ? 'امتیاز تو باعث می‌شه افراد بیشتری بتونن انگلیسی رو با سایه‌گویی یاد بگیرن.'
            : 'Your review helps more learners discover LingoFlow.'
          : rtl
          ? 'بگو کجای اپ نیاز به بهتر شدن داره تا مستقیم بررسیش کنیم.'
          : 'Tell us what we can improve so we can fix it right away.'}
      </Text>

      {step === 'ask' ? (
        <View style={[styles.btnRow, rr]}>
          <TouchableOpacity
            style={styles.primaryPill}
            onPress={() => setStep('store')}
            activeOpacity={0.86}
          >
            <Text style={styles.primaryPillText}>
              {rtl ? 'آره، عالیه! ⭐' : 'Yes, love it! ⭐'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryPill}
            onPress={() => setStep('feedback')}
            activeOpacity={0.86}
          >
            <Text style={styles.secondaryPillText}>
              {rtl ? 'جای بهبود داره 💬' : 'Could be better 💬'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : step === 'store' ? (
        <View style={[styles.btnRow, rr]}>
          <TouchableOpacity
            style={styles.primaryPill}
            onPress={handleOpenStore}
            activeOpacity={0.86}
          >
            <Text style={styles.primaryPillText}>
              {rtl ? 'ثبت امتیاز در استور' : 'Rate on Store'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryPill}
            onPress={handleDismiss}
            activeOpacity={0.86}
          >
            <Text style={styles.secondaryPillText}>{rtl ? 'بعداً' : 'Later'}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.btnRow, rr]}>
          <TouchableOpacity
            style={styles.primaryPill}
            onPress={handleOpenFeedback}
            activeOpacity={0.86}
          >
            <Text style={styles.primaryPillText}>
              {rtl ? 'ارسال نظر به تیم ما' : 'Send Feedback'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryPill}
            onPress={handleDismiss}
            activeOpacity={0.86}
          >
            <Text style={styles.secondaryPillText}>{rtl ? 'بستن' : 'Close'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    marginTop: 14,
    gap: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  textRight: {
    textAlign: 'right',
  },
  textLeft: {
    textAlign: 'left',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14.5,
    color: '#181615',
  },
  closeBtn: {
    padding: 4,
  },
  sub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    lineHeight: 19,
    color: '#6B6560',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  primaryPill: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  primaryPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  secondaryPill: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#F4F1EC',
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryPillText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#181615',
  },
});
