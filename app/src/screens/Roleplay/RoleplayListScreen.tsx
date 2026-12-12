import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Drama, Headphones, Lock, MessageCircle, Target, X } from 'lucide-react-native';

import { COLORS, SPACING } from '../../theme/colors';
import { FONT_FAMILY, TEXT_STYLES } from '../../theme/typography';
import { useLanguage } from '../../data/i18n';
import { getRoleplays, type Roleplay } from '../../api/conversation';
import { ListHero, levelColor } from '../../components/ContentVisuals';
import { RtlHorizontalScroll } from '../../components/RtlHorizontalScroll';
import { getSubscriptionStatus } from '../../api/billing';
import { useAuth } from '../../data/AuthContext';

const LEVEL_LABEL: Record<string, string> = {
  starter: 'levelStarter',
  beginner: 'levelBeginner',
  intermediate: 'levelIntermediate',
  advanced: 'levelAdvanced',
  proficient: 'levelProficient',
};

/**
 * «نقش‌آفرینی»: موقعیت‌های زندگی واقعی (دکتر، بانک، تعمیرکار…). کارت باز می‌شود و
 * نقش کاربر، مأموریت و جمله‌های کلیدی را نشان می‌دهد؛ «شروع گفتگو» همان صفحه‌ی
 * گفتگو با AI را روی این سناریو باز می‌کند.
 */
export const RoleplayListScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const ta = rtl ? styles.textRight : styles.textLeft;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<Roleplay[] | null>(null);
  const [error, setError] = useState(false);
  const [category, setCategory] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const { user } = useAuth();
  const [isSubscribed, setIsSubscribed] = useState(false);

  const FREE_ROLEPLAY_COUNT = 4;

  const load = useCallback(() => {
    setError(false);
    getRoleplays()
      .then(setItems)
      .catch(() => setError(true));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      if (user?.role === 'admin') {
        setIsSubscribed(true);
        return;
      }
      getSubscriptionStatus()
        .then((s) => setIsSubscribed(!!s?.active))
        .catch(() => setIsSubscribed(false));
    }, [load, user?.role])
  );

  const categories = useMemo(() => Array.from(new Set((items ?? []).map((r) => r.category))), [items]);
  const shown = (items ?? []).filter((r) => !category || r.category === category);
  const catLabel = (c: string) => {
    const label = t(`roleplayCat_${c}`);
    return label === `roleplayCat_${c}` ? c : label;
  };

  const start = (r: Roleplay, locked = false) => {
    if (locked) {
      navigation.navigate('Paywall');
      return;
    }
    navigation.navigate('AIConversation', {
      roleplay: r,
      sceneTitle: rtl ? r.title_fa || r.title : r.title,
      openedAt: Date.now(),
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.s }]}>
      <View style={[styles.topRow, rtl && styles.rowReverse]}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <X size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>
      <ListHero
        icon={<Drama size={26} color={COLORS.white} />}
        color={COLORS.primary}
        title={t('roleplayTitle')}
        subtitle={t('roleplaySubtitle')}
      />

      {items === null && !error && (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      )}
      {error && (
        <View style={styles.center}>
          <Text style={styles.mutedText}>{t('roleplayLoadError')}</Text>
          <TouchableOpacity onPress={load} activeOpacity={0.8}>
            <Text style={styles.linkText}>{t('topicSpeakingRetry')}</Text>
          </TouchableOpacity>
        </View>
      )}
      {items && items.length === 0 && (
        <View style={styles.center}>
          <Text style={styles.mutedText}>{t('roleplayEmpty')}</Text>
        </View>
      )}

      {items && items.length > 0 && (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + SPACING.l }]}
          showsVerticalScrollIndicator={false}
        >
          {categories.length > 1 && (
            <RtlHorizontalScroll
              rtl={rtl}
              contentContainerStyle={styles.chips}
            >
              {['', ...categories].map((c) => (
                <TouchableOpacity
                  key={c || 'all'}
                  style={[styles.chip, category === c && styles.chipActive]}
                  onPress={() => setCategory(c)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, category === c && styles.chipTextActive]}>
                    {c ? catLabel(c) : t('roleplayAll')}
                  </Text>
                </TouchableOpacity>
              ))}
            </RtlHorizontalScroll>
          )}

          {shown.map((r) => {
            const open = openId === r.id;
            const globalIndex = (items ?? []).findIndex((item) => item.id === r.id);
            const isLocked = !isSubscribed && globalIndex >= FREE_ROLEPLAY_COUNT;
            return (
              <TouchableOpacity
                key={r.id}
                style={[styles.card, open && styles.cardOpen]}
                onPress={() => setOpenId(open ? null : r.id)}
                activeOpacity={0.9}
              >
                <View style={[styles.cardHead, rtl && styles.rowReverse]}>
                  <View style={[styles.cardIcon, isLocked && styles.cardIconLocked]}>
                    {isLocked ? (
                      <Lock size={18} color={COLORS.primary} />
                    ) : (
                      <MessageCircle size={20} color={COLORS.primary} />
                    )}
                  </View>
                  <View style={styles.flex1}>
                    <Text style={[styles.cardTitle, ta]} numberOfLines={1}>
                      {r.title_fa || r.title}
                    </Text>
                    <Text style={[styles.cardTitleEn, ta]} numberOfLines={1}>
                      {r.title}
                    </Text>
                  </View>
                  {isLocked && (
                    <View style={styles.lockBadge}>
                      <Lock size={11} color={COLORS.white} />
                      <Text style={styles.lockBadgeText}>{t('locked') || 'قفل'}</Text>
                    </View>
                  )}
                  <View style={[styles.levelBadge, { backgroundColor: levelColor(r.level) }]}>
                    <Text style={styles.levelBadgeText}>{t(LEVEL_LABEL[r.level] ?? 'levelBeginner')}</Text>
                  </View>
                </View>
                {!!r.situation_fa && (
                  <Text style={[styles.situation, ta]} numberOfLines={open ? undefined : 2}>
                    {r.situation_fa}
                  </Text>
                )}

                {open && (
                  <View style={styles.details}>
                    {!!r.user_role_fa && (
                      <View style={styles.block}>
                        <Text style={[styles.blockTitle, ta]}>{t('roleplayYourRole')}</Text>
                        <Text style={[styles.blockText, ta]}>{r.user_role_fa}</Text>
                      </View>
                    )}
                    {r.goals_fa.length > 0 && (
                      <View style={styles.block}>
                        <Text style={[styles.blockTitle, ta]}>{t('roleplayGoals')}</Text>
                        {r.goals_fa.map((g, i) => (
                          <View key={i} style={[styles.goalRow, rtl && styles.rowReverse]}>
                            <Target size={14} color={COLORS.primary} />
                            <Text style={[styles.blockText, styles.flex1, ta]}>{g}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    {r.key_phrases.length > 0 && (
                      <View style={styles.block}>
                        <Text style={[styles.blockTitle, ta]}>{t('roleplayKeyPhrases')}</Text>
                        {r.key_phrases.map((p, i) => (
                          <View key={i} style={styles.phrase}>
                            <Text style={styles.phraseEn}>{p.en}</Text>
                            {!!p.fa && <Text style={[styles.phraseFa, ta]}>{p.fa}</Text>}
                          </View>
                        ))}
                      </View>
                    )}

                    <TouchableOpacity
                      style={[styles.startBtn, isLocked && styles.startBtnLocked]}
                      onPress={() => start(r, isLocked)}
                      activeOpacity={0.85}
                    >
                      {isLocked ? (
                        <Lock size={18} color={COLORS.white} />
                      ) : (
                        <MessageCircle size={18} color={COLORS.white} />
                      )}
                      <Text style={styles.startBtnText}>
                        {isLocked ? 'قفل است · ارتقا به اشتراک ویژه' : t('roleplayStart')}
                      </Text>
                    </TouchableOpacity>
                    {!!r.podcast_id && (
                      <TouchableOpacity
                        style={styles.podcastBtn}
                        onPress={() => navigation.navigate('Podcast', { podcastId: r.podcast_id, openedAt: Date.now() })}
                        activeOpacity={0.85}
                      >
                        <Headphones size={16} color={COLORS.primary} />
                        <Text style={styles.podcastBtnText}>{t('roleplayListenFirst')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  flex1: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F9F7F4', paddingHorizontal: SPACING.l },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.s },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.s },
  mutedText: { ...TEXT_STYLES.bodyMd, color: '#6B6560', textAlign: 'center' },
  linkText: { ...TEXT_STYLES.labelMd, color: '#FF4D15', fontFamily: FONT_FAMILY.semiBold },
  list: { gap: SPACING.m, paddingTop: SPACING.m },
  chips: { gap: 8, paddingBottom: 2 },
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: '#EFECE6',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#181615', borderColor: '#181615' },
  chipText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#6B6560' },
  chipTextActive: { color: '#FFFFFF', fontFamily: FONT_FAMILY.bold },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: SPACING.m,
    gap: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardOpen: { borderColor: '#FFCCBC' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  cardTitleEn: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#9AA0AC', marginTop: 2 },
  levelBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  levelBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11, color: '#FFFFFF' },
  situation: { ...TEXT_STYLES.bodyMd, color: '#6B6560', lineHeight: 22 },
  details: { gap: 12, marginTop: 4 },
  block: { gap: 6 },
  blockTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#FF4D15' },
  blockText: { ...TEXT_STYLES.bodyMd, color: '#181615', lineHeight: 22 },
  goalRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  phrase: { backgroundColor: '#F2EFE9', borderRadius: 14, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  phraseEn: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#181615', textAlign: 'left', writingDirection: 'ltr' },
  phraseFa: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#6B6560' },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 999,
    backgroundColor: '#FF4D15',
    marginTop: 4,
    shadowColor: '#FF4D15',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  startBtnLocked: {
    backgroundColor: '#FF4D15',
  },
  cardIconLocked: {
    backgroundColor: '#FFF0EB',
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF4D15',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lockBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10,
    color: '#FFFFFF',
  },
  startBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  podcastBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 40 },
  podcastBtnText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#FF4D15' },
});
