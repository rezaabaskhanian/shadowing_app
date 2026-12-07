import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChevronRight, Crown, Flame, Headphones, House, ListChecks, MessageCircle, Mic, PartyPopper, RotateCcw, Zap } from 'lucide-react-native';

import { COLORS } from '../theme/colors';
import { FONT_FAMILY } from '../theme/typography';
import { useLanguage } from '../data/i18n';
import { getSubscriptionStatus } from '../api/billing';

interface LessonCompleteModalProps {
  visible: boolean;
  onStartActiveRecall?: () => void;
  onStartQuiz: () => void;
  onStartAiConversation: () => void;
  onStartFreeSpeech: () => void;
  onPracticeAgain: () => void;
  onBackHome: () => void;
  /** اگر برای این صحنه پادکست هست، گزینه‌ی «پادکست همین صحنه» اول لیست می‌آید. */
  onListenPodcast?: () => void;
  onOpenPaywall?: () => void;
  onNextLesson?: () => void;
  nextSceneTitle?: string;
}

/**
 * جایگزینِ `Alert.alert` نیتیوِ قبلی برای پایانِ درس — همان ۵ گزینه، ولی
 * هم‌استایل با بقیه‌ی مودال‌های اپ (StreakInfoModal/XpInfoModal) به‌جای
 * ظاهرِ پیش‌فرضِ سیستم‌عامل که فونت/رنگِ خودِ اپ را نداشت. عمداً backdrop و
 * دکمه‌ی بستن ندارد — طبق رفتارِ قبلی (`cancelable: false`) کاربر باید یکی
 * از گزینه‌ها را انتخاب کند.
 */
export const LessonCompleteModal: React.FC<LessonCompleteModalProps> = ({
  visible,
  onStartActiveRecall,
  onStartQuiz,
  onStartAiConversation,
  onStartFreeSpeech,
  onPracticeAgain,
  onBackHome,
  onListenPodcast,
  onOpenPaywall,
  onNextLesson,
  nextSceneTitle,
}) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const [challengeDay, setChallengeDay] = useState<number | null>(null);
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    if (visible) {
      getSubscriptionStatus()
        .then((s) => setIsSubscribed(!!s?.active))
        .catch(() => {});
      AsyncStorage.getItem('@shadowing_28day_challenge_v1')
        .then((raw) => {
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed.completedDays && parsed.completedDays.length > 0) {
              const last = parsed.completedDays[parsed.completedDays.length - 1];
              setChallengeDay(last);
            }
          }
        })
        .catch(() => {});
    }
  }, [visible]);

  const options: { key: string; Icon: typeof ListChecks; label: string; highlight?: boolean; onPress: () => void }[] = [
    ...(onStartActiveRecall
      ? [{ key: 'recall', Icon: Zap, label: t('activeRecallTitle') || 'مرور فعال (۵ ثانیه‌ای)', highlight: true, onPress: onStartActiveRecall }]
      : []),
    ...(onListenPodcast
      ? [{ key: 'podcast', Icon: Headphones, label: t('listenScenePodcast'), onPress: onListenPodcast }]
      : []),
    { key: 'quiz', Icon: ListChecks, label: t('startQuiz'), onPress: onStartQuiz },
    { key: 'again', Icon: RotateCcw, label: t('shadowAgain'), onPress: onPracticeAgain },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <PartyPopper size={28} color={COLORS.secondary} fill={COLORS.secondary} />
          </View>
          <Text style={styles.title}>{t('lessonCompleteTitle')}</Text>
          <Text style={styles.message}>{t('lessonCompleteMessage')}</Text>

          {challengeDay ? (
            <View style={styles.challengeBadge}>
              <Flame size={14} color="#EA580C" />
              <Text style={styles.challengeBadgeText}>
                {`تیک سبز چالش ۲۸ روزه مکالمه (روز ${challengeDay}) ثبت شد`}
              </Text>
            </View>
          ) : null}

          <View style={styles.optionsList}>
            {options.map(({ key, Icon, label, highlight, onPress }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.optionRow,
                  highlight && { backgroundColor: '#FFF5F0', borderColor: COLORS.primary, borderWidth: 1.5 },
                ]}
                onPress={onPress}
                activeOpacity={0.8}
              >
                <View style={[styles.optionIconWrap, highlight && { backgroundColor: COLORS.primary }]}>
                  <Icon size={18} color={highlight ? '#FFFFFF' : COLORS.primary} />
                </View>
                <Text style={[styles.optionLabel, highlight && { color: COLORS.primary }]}>{label}</Text>
                <ChevronRight color={highlight ? COLORS.primary : COLORS.muted} size={18} />
              </TouchableOpacity>
            ))}
          </View>

          {onOpenPaywall && !isSubscribed && (
            <TouchableOpacity style={styles.paywallBanner} onPress={onOpenPaywall} activeOpacity={0.85}>
              <View style={styles.paywallIconWrap}>
                <Crown size={18} color="#B45309" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.paywallTitle, rtl && { textAlign: 'right' }]}>
                  {rtl
                    ? 'باز کردن همه صحنه‌ها، پادکست‌ها و آزمایشگاه زبان'
                    : 'Unlock All Scenes, Podcasts & Language Lab'}
                </Text>
                <Text style={[styles.paywallSub, rtl && { textAlign: 'right' }]}>
                  {rtl ? 'دسترسی نامحدود با اشتراک ویژه' : 'Unlimited access with Premium'}
                </Text>
              </View>
              <ChevronRight color="#B45309" size={18} />
            </TouchableOpacity>
          )}

          <View style={styles.footerActionsWrap}>
            {onNextLesson && (
              <TouchableOpacity style={styles.nextLessonBtn} onPress={onNextLesson} activeOpacity={0.85}>
                <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
                  <Text style={styles.nextLessonBtnText}>
                    {rtl ? 'درس بعدی ⏭️' : 'Next Lesson ⏭️'}
                  </Text>
                  {!!nextSceneTitle && (
                    <Text style={styles.nextLessonSub} numberOfLines={1}>
                      {nextSceneTitle}
                    </Text>
                  )}
                </View>
                <ChevronRight color={COLORS.white} size={18} />
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.homeActionBtn} onPress={onBackHome} activeOpacity={0.8}>
              <House size={16} color={COLORS.text} />
              <Text style={styles.homeActionBtnText}>{t('backToHome')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(254, 166, 25, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 18,
    marginBottom: 4,
    textAlign: 'center',
  },
  message: {
    color: COLORS.textSecondary,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
  },
  optionsList: {
    width: '100%',
    gap: 8,
  },
  optionRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceLight,
  },
  optionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    flex: 1,
    color: COLORS.text,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 14,
  },
  footerActionsWrap: {
    width: '100%',
    marginTop: 14,
    gap: 8,
  },
  nextLessonBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  nextLessonBtnText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
  },
  nextLessonSub: {
    color: 'rgba(255,255,255,0.88)',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    marginTop: 1,
  },
  homeActionBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#F5F2EC',
    borderRadius: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#E6E2DA',
  },
  homeActionBtnText: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13.5,
  },
  challengeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  challengeBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#92400E',
  },
  paywallBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 12,
  },
  paywallIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paywallTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#92400E',
  },
  paywallSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#B45309',
    marginTop: 1,
  },
});
