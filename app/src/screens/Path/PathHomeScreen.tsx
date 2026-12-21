import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPath, getPaths, type LearningPath, type PathSummary } from '../../api/path';
import { useLanguage } from '../../data/i18n';
import { useSubscription } from '../../data/SubscriptionContext';
import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { PathBottomCta } from './PathBottomCta';
import { PathHeader } from './PathHeader';
import {
  adjustUnlockedWeeks,
  cefrBadgeText,
  cleanWeekTitle,
  computePathProgress,
  currentWeekIndex,
  findNextStep,
  getItemDisplayTitle,
  getWeekLessonStats,
} from './pathHelpers';
import { PathLevelPickerModal } from './PathLevelPickerModal';
import { PathProgressCard } from './PathProgressCard';
import { PathWeekCard } from './PathWeekCard';
import { usePathItemOpener } from './usePathItemOpener';

export const PathHomeScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [activeLevel, setActiveLevel] = useState<string>(route.params?.level || 'starter');
  const { isSubscribed, refreshSubscription } = useSubscription();
  const [path, setPath] = useState<LearningPath | null>(null);
  const [availablePaths, setAvailablePaths] = useState<PathSummary[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState(false);
  const [openWeek, setOpenWeek] = useState<number | null>(null);
  const [lockHintKey, setLockHintKey] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.level && route.params.level !== activeLevel) {
      setPath(null);
      setActiveLevel(route.params.level);
    }
  }, [route.params?.level, activeLevel]);

  const load = useCallback(() => {
    setError(false);
    refreshSubscription();

    getPaths().then(setAvailablePaths).catch(() => {});
    getPath(activeLevel)
      .then((p) => {
        const adjustedWeeks = adjustUnlockedWeeks(p.weeks || []);
        setPath({ ...p, weeks: adjustedWeeks });
        const next = findNextStep(adjustedWeeks);
        setOpenWeek(next ? next.weekIndex : currentWeekIndex(adjustedWeeks));
      })
      .catch(() => setError(true));
  }, [activeLevel, refreshSubscription]);

  useFocusEffect(load);

  const weeks = path?.weeks || [];
  const nextStep = findNextStep(weeks);
  const hasProgress = weeks.some((w) => w.sessions.some((s) => s.items.some((i) => i.done)));
  const cefrText = cefrBadgeText(weeks, t);
  const { activeWeekPos, percent } = computePathProgress(weeks);
  const activeWeekObj = weeks[Math.max(0, activeWeekPos - 1)];
  const activeWeekStats = activeWeekObj ? getWeekLessonStats(activeWeekObj) : null;
  const heroVisibleInOpenWeek = Boolean(nextStep && openWeek === nextStep.weekIndex);

  const { openItem, openLeitner } = usePathItemOpener(activeLevel, weeks.length);

  const handleSelectLevel = (nextLevel: string) => {
    setPickerOpen(false);
    if (nextLevel !== activeLevel) {
      setPath(null);
      setActiveLevel(nextLevel);
      navigation.setParams({ level: nextLevel });
    }
  };

  const handleClose = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Home');
  };

  const handleToggleLockHint = (key: string) => {
    setLockHintKey((prev) => (prev === key ? null : key));
  };

  const ctaTitle = nextStep
    ? getItemDisplayTitle(nextStep.item, nextStep.session, t)
    : '';
  const ctaPrefix = hasProgress ? (rtl ? 'ادامه' : 'Continue') : rtl ? 'شروع' : 'Start';
  const ctaLabel = `${ctaPrefix}: ${ctaTitle}`;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 6 }]}>
      <PathHeader
        title={rtl ? 'نقشه یادگیری' : t('pathMapTitle')}
        cefrText={cefrText}
        onClose={navigation.canGoBack() ? handleClose : undefined}
        onPressLevel={availablePaths.length > 1 ? () => setPickerOpen(true) : undefined}
      />

      {error && (
        <View style={styles.center}>
          <Text style={styles.muted}>{t('pathLoadError')}</Text>
          <TouchableOpacity onPress={load} activeOpacity={0.8}>
            <Text style={styles.link}>{t('retry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {!path && !error && (
        <View style={styles.center}>
          <ActivityIndicator color="#F24E1E" />
        </View>
      )}

      {path && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + (nextStep && !heroVisibleInOpenWeek ? 176 : 112) }}
        >
          <PathProgressCard
            pathTitle={path.title_fa}
            totalWeeks={weeks.length}
            activeWeekPos={activeWeekPos}
            percent={percent}
            rtl={rtl}
            activeWeekTitle={activeWeekObj ? cleanWeekTitle(activeWeekObj.title_fa) : undefined}
            activeWeekFree={Boolean(activeWeekObj?.is_free)}
            doneLessons={activeWeekStats?.done}
            totalLessons={activeWeekStats?.total}
          />

          {weeks.map((week, wi) => (
            <PathWeekCard
              key={week.id}
              week={week}
              weekIndex={wi}
              open={openWeek === wi && week.unlocked}
              isSubscribed={isSubscribed}
              rtl={rtl}
              nextStep={nextStep}
              lockHintKey={lockHintKey}
              t={t}
              onToggleOpen={() => setOpenWeek((prev) => (prev === wi ? null : wi))}
              onToggleLockHint={handleToggleLockHint}
              onOpenPaywall={() => navigation.navigate('Paywall')}
              onOpenItem={openItem}
              onOpenLeitner={openLeitner}
            />
          ))}
        </ScrollView>
      )}

      {path && nextStep && !heroVisibleInOpenWeek && (
        <PathBottomCta
          label={ctaLabel}
          rtl={rtl}
          bottomInset={insets.bottom}
          onPress={() => openItem(nextStep.week, nextStep.item)}
        />
      )}

      <PathLevelPickerModal
        visible={pickerOpen}
        paths={availablePaths}
        currentLevel={activeLevel}
        rtl={rtl}
        onSelect={handleSelectLevel}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 18 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  muted: { fontFamily: FONT_FAMILY.regular, fontSize: 14, color: '#78716C', textAlign: 'center' },
  link: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: COLORS.primary },
});
