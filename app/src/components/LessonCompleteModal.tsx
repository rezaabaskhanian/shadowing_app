import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChevronRight, Flame, Headphones, House, ListChecks, MessageCircle, Mic, PartyPopper, RotateCcw, Zap } from 'lucide-react-native';

import { COLORS } from '../theme/colors';
import { FONT_FAMILY } from '../theme/typography';
import { useLanguage } from '../data/i18n';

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
}) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const [challengeDay, setChallengeDay] = useState<number | null>(null);

  useEffect(() => {
    if (visible) {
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
    {
      key: 'ai',
      Icon: MessageCircle,
      label: rtl ? '🎭 حالا بدون متن نقش‌آفرینی کن (پیشنهاد ویژه)' : '🎭 Roleplay This Scene Without Text',
      highlight: true,
      onPress: onStartAiConversation,
    },
    ...(onStartActiveRecall
      ? [{ key: 'recall', Icon: Zap, label: t('activeRecallTitle') || 'مرور فعال (۵ ثانیه‌ای)', onPress: onStartActiveRecall }]
      : []),
    ...(onListenPodcast
      ? [{ key: 'podcast', Icon: Headphones, label: t('listenScenePodcast'), onPress: onListenPodcast }]
      : []),
    { key: 'quiz', Icon: ListChecks, label: t('startQuiz'), onPress: onStartQuiz },
    { key: 'free', Icon: Mic, label: t('startFreeSpeech'), onPress: onStartFreeSpeech },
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
                {`تیک سبز چالش ۲۸ روزه مکالمه (روز ${challengeDay}) ثبت شد ✅`}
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

          <TouchableOpacity style={styles.homeBtn} onPress={onBackHome} activeOpacity={0.7}>
            <House size={15} color={COLORS.textSecondary} />
            <Text style={styles.homeBtnText}>{t('backToHome')}</Text>
          </TouchableOpacity>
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
  homeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    paddingVertical: 8,
  },
  homeBtnText: {
    color: COLORS.textSecondary,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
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
});
