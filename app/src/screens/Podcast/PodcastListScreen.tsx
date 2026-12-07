import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';

import { COLORS, SPACING, BORDER_RADIUS, hexToRgba } from '../../theme/colors';
import { FONT_FAMILY, TEXT_STYLES } from '../../theme/typography';
import { useLanguage } from '../../data/i18n';
import { absUrl } from '../../api/config';
import { getPodcasts, getPodcastSeriesList, atOrBelowLevel, type Podcast, type PodcastSeries } from '../../api/podcasts';
import { getMyLevel } from '../../api/assessment';
import { getSubscriptionStatus } from '../../api/billing';
import { useAuth } from '../../data/AuthContext';
import { is4000WordsItem } from '../../api/scenes';
import {
  getListenedPodcastIds,
  getPodcastCacheSizeMB,
  listCachedPodcastIds,
  removeCachedPodcast,
} from '../../services/audio/podcastCache';

const LEVEL_META: Record<string, { labelKey: string; color: string; bg: string }> = {
  starter: { labelKey: 'levelStarter', color: '#059669', bg: '#ECFDF5' },
  beginner: { labelKey: 'levelBeginner', color: '#2563EB', bg: '#EFF6FF' },
  intermediate: { labelKey: 'levelIntermediate', color: '#D97706', bg: '#FFFBEB' },
  advanced: { labelKey: 'levelAdvanced', color: '#7C3AED', bg: '#F5F3FF' },
  proficient: { labelKey: 'levelProficient', color: '#DC2626', bg: '#FEF2F2' },
};

export const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const FREE_PODCASTS_COUNT = 4;

/**
 * لیست مدرن و انسانی پادکست‌های لینگوفلو
 * مطابق با هویت دیزاین سیستم جدید (Ivory background, Coral accents, Editorial cards)
 */
export const PodcastListScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuth();

  const [isSubscribed, setIsSubscribed] = useState(false);
  const [allPodcasts, setPodcasts] = useState<Podcast[] | null>(null);
  const [seriesList, setSeriesList] = useState<PodcastSeries[] | null>(null);
  const [error, setError] = useState(false);

  // درسی / منتخب / نشنیده‌ها / شنیده‌شده / آفلاین
  const [kind, setKind] = useState<'all' | 'lesson' | 'featured' | 'unlistened' | 'listened' | 'offline'>(
    route.params?.kind ?? 'all'
  );
  const [cachedIds, setCachedIds] = useState<Set<string>>(new Set());
  const [cacheSizeMB, setCacheSizeMB] = useState(0);
  const [listenedIds, setListenedIds] = useState<Set<string>>(new Set());
  React.useEffect(() => {
    if (route.params?.kind) setKind(route.params.kind);
  }, [route.params?.kind]);

  // فقط پادکست‌های آموزشی عمومی؛ دوره‌ی ۴۰۰۰ کلمه اختصاصی است و جداگانه ارائه می‌شود
  const regularPodcasts = React.useMemo(
    () => (allPodcasts ? allPodcasts.filter((p) => !is4000WordsItem(p)) : null),
    [allPodcasts]
  );

  const hasFeatured = !!regularPodcasts?.some((p) => p.kind === 'featured');

  // فقط سطح کاربر و پایین‌تر
  const [myLevel, setMyLevel] = useState<string | null>(null);
  const scoped = regularPodcasts ? atOrBelowLevel(regularPodcasts, myLevel) : regularPodcasts;

  // ترتیب‌بندی: هم‌سطح کاربر اول، بعد سطوح پایین‌تر
  const levelRank = (l: string) =>
    ['starter', 'beginner', 'intermediate', 'advanced', 'proficient'].indexOf(l);

  const podcasts = (
    scoped && kind === 'offline'
      ? scoped.filter((p) => cachedIds.has(p.id))
      : scoped && kind === 'unlistened'
      ? scoped.filter((p) => !listenedIds.has(p.id))
      : scoped && kind === 'listened'
      ? scoped.filter((p) => listenedIds.has(p.id))
      : scoped && kind !== 'all'
      ? scoped.filter((p) => (p.kind === 'featured' ? 'featured' : 'lesson') === kind)
      : scoped
  )
    ?.slice()
    .sort((a, b) => levelRank(b.level) - levelRank(a.level));

  const [savedProgress, setSavedProgress] = useState<Record<string, number>>({});

  const load = useCallback(() => {
    setError(false);
    if (user?.role === 'admin') {
      setIsSubscribed(true);
    } else {
      getSubscriptionStatus()
        .then((s) => setIsSubscribed(!!s?.active))
        .catch(() => setIsSubscribed(false));
    }
    getPodcasts()
      .then(async (list) => {
        if (list && list.length > 0) {
          const sampleWithAudio = list.find((p) => p.audio_url && p.audio_url.length > 0);
          console.log('REAL_AUDIO_URL_SAMPLE:', sampleWithAudio?.title, sampleWithAudio?.audio_url);
        }
        setPodcasts(list);
        if (list && list.length > 0) {
          const keys = list.map((p) => `@podcast_pos_${p.id}`);
          const entries = await AsyncStorage.getMany(keys).catch(() => ({}));
          const progressMap: Record<string, number> = {};
          for (const [k, v] of Object.entries(entries)) {
            if (v) {
              const pId = k.replace('@podcast_pos_', '');
              const ms = parseInt(v, 10);
              if (ms > 3000) {
                progressMap[pId] = ms;
              }
            }
          }
          setSavedProgress(progressMap);
        }
      })
      .catch(() => setError(true));
    getMyLevel()
      .then((l) => setMyLevel(l.scene_level))
      .catch(() => {});
    getPodcastSeriesList()
      .then((list) => setSeriesList(list || []))
      .catch(() => setSeriesList([]));
    Promise.all([listCachedPodcastIds(), getPodcastCacheSizeMB(), getListenedPodcastIds()])
      .then(([ids, mb, listened]) => {
        setCachedIds(ids);
        setCacheSizeMB(mb);
        setListenedIds(listened);
      })
      .catch(() => {});
  }, [user?.role]);

  useFocusEffect(load);

  const ChevronIcon = rtl ? ChevronLeft : ChevronRight;

  const renderPodcastItem = useCallback(
    ({ item: p, index }: { item: Podcast; index: number }) => {
      const level = LEVEL_META[p.level] ?? LEVEL_META.beginner;
      const isLocked = !isSubscribed && index >= FREE_PODCASTS_COUNT;
      const hasCover = !!p.cover_url;
      const progressMs = savedProgress[p.id];
      const hasProgress = !isLocked && progressMs && progressMs > 3000 && progressMs < (p.duration_seconds - 5) * 1000;
      const progressPct = hasProgress
        ? Math.min(100, Math.max(0, (progressMs / (p.duration_seconds * 1000)) * 100))
        : 0;

      return (
        <TouchableOpacity
          key={p.id}
          style={styles.card}
          activeOpacity={0.9}
          onPress={() =>
            isLocked
              ? navigation.navigate('Paywall')
              : navigation.navigate('Podcast', { podcastId: p.id, openedAt: Date.now() })
          }
        >
          {/* بنر تصویری با کاور عکاسی باکیفیت */}
          <View style={styles.bannerWrap}>
            {hasCover ? (
              <Image
                source={{ uri: absUrl(p.cover_url!) }}
                style={styles.bannerImage}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.bannerPlaceholder, { backgroundColor: level.bg }]}>
                <Headphones size={42} color={level.color} />
              </View>
            )}

            {/* گرادینت تیره ملایم روی تصویر برای خوانایی */}
            <View style={styles.bannerOverlay} />

            {/* پچ نشانگر سطح در بالای تصویر */}
            <View style={[styles.badgeTopRow, rtl && styles.rowReverse]}>
              <View style={[styles.levelPill, { backgroundColor: level.bg, borderColor: level.color }]}>
                <Text style={[styles.levelPillText, { color: level.color }]}>
                  {t(level.labelKey)}
                </Text>
              </View>

              {isLocked ? (
                <View style={styles.lockedBadge}>
                  <Lock size={12} color={COLORS.white} />
                  <Text style={styles.lockedBadgeText}>
                    {rtl ? 'اشتراک ویژه' : 'Premium'}
                  </Text>
                </View>
              ) : listenedIds.has(p.id) ? (
                <View style={styles.listenedBadge}>
                  <Check size={11} color={COLORS.white} strokeWidth={2.8} />
                  <Text style={styles.listenedBadgeText}>
                    {rtl ? 'شنیده شد' : 'Listened'}
                  </Text>
                </View>
              ) : hasProgress ? (
                <View style={styles.resumePill}>
                  <RotateCcw size={10} color={COLORS.white} />
                  <Text style={styles.resumePillText}>
                    {t('podcastResumeBadge').replace('{time}', formatDuration(Math.round(progressMs / 1000)))}
                  </Text>
                </View>
              ) : (
                <View style={styles.durationPill}>
                  <Clock size={11} color={COLORS.white} />
                  <Text style={styles.durationText}>{formatDuration(p.duration_seconds)}</Text>
                </View>
              )}
            </View>

            {/* نوار پیشرفت ادامه پخش در لبه پایین تصویر */}
            {hasProgress && (
              <View style={styles.cardProgressBarTrack}>
                <View style={[styles.cardProgressBarFill, { width: `${progressPct}%` }]} />
              </View>
            )}

            {/* دکمه شناور پخش در مرکز / راست بنر */}
            <View style={[styles.playButtonOverlay, isLocked && styles.playButtonLocked]}>
              {isLocked ? (
                <Lock size={20} color={COLORS.white} />
              ) : (
                <Play size={20} color={COLORS.white} fill={COLORS.white} style={{ marginLeft: 2 }} />
              )}
            </View>
          </View>

          {/* بدنه و توضیحات کارت */}
          <View style={styles.cardBody}>
            <View style={[styles.titleRow, rtl && styles.rowReverse]}>
              <Text style={[styles.cardTitle, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={1}>
                {p.title}
              </Text>
            </View>

            {!!p.description_fa && (
              <Text
                style={[styles.cardSubtitle, { textAlign: rtl ? 'right' : 'left' }]}
                numberOfLines={2}
              >
                {p.description_fa}
              </Text>
            )}

            <View style={[styles.cardFooter, rtl && styles.rowReverse]}>
              <View style={[styles.metaItem, rtl && styles.rowReverse]}>
                <Sparkles size={14} color={COLORS.primary} />
                <Text style={styles.metaText}>
                  {rtl
                    ? `${p.lines?.length || p.line_count || 12} جمله مکالمه`
                    : `${p.lines?.length || p.line_count || 12} dialogue lines`}
                </Text>
              </View>

              <View style={[styles.actionRow, rtl && styles.rowReverse]}>
                <Text style={styles.actionText}>
                  {isLocked
                    ? rtl ? 'باز کردن' : 'Unlock'
                    : hasProgress
                    ? rtl ? 'ادامه پادکست' : 'Resume'
                    : rtl ? 'شنیدن پادکست' : 'Listen'}
                </Text>
                <ChevronIcon size={14} color={COLORS.primary} />
              </View>
            </View>
          </View>
        </TouchableOpacity>
      );
    },
    [isSubscribed, savedProgress, rtl, t, navigation, ChevronIcon]
  );

  const renderSeriesCard = useCallback(
    (item: PodcastSeries) => {
      const level = LEVEL_META[item.level] ?? LEVEL_META.beginner;
      const totalMinutes = Math.round((item.total_duration || 0) / 60);
      const epsCount = item.episodes_count || (item.episodes ? item.episodes.length : 0);

      return (
        <TouchableOpacity
          key={item.id}
          style={styles.seriesCard}
          onPress={() => navigation.navigate('PodcastSeriesDetail', { seriesId: item.id, openedAt: Date.now() })}
          activeOpacity={0.88}
        >
          <View style={styles.seriesCoverWrap}>
            {item.cover_url ? (
              <Image source={{ uri: absUrl(item.cover_url) }} style={styles.seriesCover} resizeMode="cover" />
            ) : (
              <View style={[styles.seriesCoverFallback, { backgroundColor: hexToRgba(COLORS.primary, 0.08) }]}>
                <Headphones size={28} color={COLORS.primary} />
              </View>
            )}
            <View style={[styles.seriesLevelBadge, { backgroundColor: level.bg }]}>
              <Text style={[styles.seriesLevelText, { color: level.color }]}>
                {t(level.labelKey as any)}
              </Text>
            </View>
            {item.category === 'essential_words' && (
              <View style={[styles.seriesEpisodesBadge, { left: 8, right: undefined, backgroundColor: '#7C3AED' }]}>
                <Text style={[styles.seriesEpisodesText, { color: '#FFFFFF' }]}>
                  {rtl ? '۴۰۰۰ واژه' : '4000 Words'}
                </Text>
              </View>
            )}
            <View style={styles.seriesEpisodesBadge}>
              <Text style={styles.seriesEpisodesText}>
                {rtl ? `${epsCount} قسمت` : `${epsCount} eps`}
              </Text>
            </View>
          </View>

          <View style={styles.seriesBody}>
            <Text style={[styles.seriesTitle, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={1}>
              {item.title}
            </Text>
            {!!item.description_fa && (
              <Text style={[styles.seriesDesc, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={2}>
                {item.description_fa}
              </Text>
            )}
            <View style={[styles.seriesFooter, rtl && styles.rowReverse]}>
              <View style={[styles.metaItem, rtl && styles.rowReverse]}>
                <Clock size={12} color="#8A8275" />
                <Text style={styles.seriesDurationText}>
                  {rtl
                    ? totalMinutes > 0 ? `${totalMinutes} دقیقه` : `${epsCount} قسمت`
                    : totalMinutes > 0 ? `${totalMinutes}m` : `${epsCount} episodes`}
                </Text>
              </View>
              <View style={[styles.actionRow, rtl && styles.rowReverse]}>
                <ChevronIcon size={14} color={COLORS.primary} />
              </View>
            </View>
          </View>
        </TouchableOpacity>
      );
    },
    [rtl, t, navigation, ChevronIcon]
  );

  const regularSeriesList = React.useMemo(
    () => (seriesList ? seriesList.filter((s) => !is4000WordsItem(s)) : null),
    [seriesList]
  );

  const renderHeaderComponent = useCallback(() => {
    if (!regularSeriesList || regularSeriesList.length === 0) return null;
    return (
      <View style={styles.seriesShelfSection}>
        <View style={[styles.shelfHeaderRow, rtl && styles.rowReverse]}>
          <View style={[styles.shelfHeaderTitleWrap, rtl && { alignItems: 'flex-end' }]}>
            <Text style={styles.shelfTitle}>{t('podcastSeriesSectionTitle')}</Text>
            <Text style={styles.shelfSub}>{t('podcastSeriesSectionSub')}</Text>
          </View>
        </View>
        <FlatList
          horizontal
          inverted={rtl}
          data={regularSeriesList}
          renderItem={({ item }) => renderSeriesCard(item)}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.seriesListContent}
        />
        <View style={[styles.singleSectionDivider, rtl && styles.rowReverse]}>
          <Text style={styles.singleSectionTitle}>{t('podcastSingleSectionTitle')}</Text>
        </View>
      </View>
    );
  }, [regularSeriesList, renderSeriesCard, rtl, t]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.s }]}>
      {/* سربرگ مدرن با دکمه بازگشت و عنوان شفاف */}
      <View style={[styles.header, rtl && styles.rowReverse]}>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
          accessibilityLabel={t('podcastBack')}
        >
          <X size={20} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.titleWrap}>
          <Text style={styles.title}>{t('podcastTitle')}</Text>
          {podcasts && podcasts.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>
                {rtl ? `${podcasts.length} قسمت` : `${podcasts.length} episodes`}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.headerSpacer} />
      </View>

      {/* تب‌های فیلتر با اسکرول افقی */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginBottom: SPACING.l }}
        contentContainerStyle={[styles.tabs, rtl && styles.rowReverse]}
      >
        {(
          [
            ['all', t('podcastFilterAll')],
            ['unlistened', rtl ? `نشنیده‌ها (${(scoped?.length || 0) - (scoped?.filter((p) => listenedIds.has(p.id)).length || 0)})` : 'Unplayed'],
            ['listened', rtl ? `شنیده‌شده (${scoped?.filter((p) => listenedIds.has(p.id)).length || 0})` : `Listened (${listenedIds.size})`],
            ...(hasFeatured
              ? [
                  ['lesson', t('podcastFilterLessons')] as const,
                  ['featured', t('podcastFilterFeatured')] as const,
                ]
              : []),
            ...(cachedIds.size > 0
              ? [
                  [
                    'offline',
                    rtl
                      ? `آفلاین (${cachedIds.size}${cacheSizeMB > 0 ? ` · ${cacheSizeMB}MB` : ''})`
                      : `Offline (${cachedIds.size})`,
                  ] as const,
                ]
              : []),
          ] as readonly ['all' | 'lesson' | 'featured' | 'unlistened' | 'listened' | 'offline', string][]
        ).map(([id, label]) => {
          const isActive = kind === id;
          return (
            <TouchableOpacity
              key={id}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => setKind(id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]} numberOfLines={1}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {kind === 'offline' && cachedIds.size > 0 && podcasts && podcasts.length > 0 && (
        <View style={{ paddingHorizontal: 18, marginBottom: 8, flexDirection: rtl ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: COLORS.textSecondary }}>
            {rtl ? 'قابل پخش در مترو و بدون اینترنت' : 'Ready for offline playback'}
          </Text>
          <TouchableOpacity
            onPress={async () => {
              for (const id of cachedIds) {
                await removeCachedPodcast(id);
              }
              setCachedIds(new Set());
              setCacheSizeMB(0);
            }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            <Trash2 size={13} color="#DC2626" />
            <Text style={{ fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#DC2626' }}>
              {rtl ? 'پاک‌کردن همه' : 'Clear all'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* وضعیت لودینگ */}
      {podcasts === null && !error && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>{rtl ? 'در حال دریافت پادکست‌ها...' : 'Loading podcasts...'}</Text>
        </View>
      )}

      {/* وضعیت خطا */}
      {error && (
        <View style={styles.center}>
          <Text style={styles.mutedText}>{t('podcastLoadError')}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load} activeOpacity={0.85}>
            <RotateCcw size={16} color={COLORS.white} />
            <Text style={styles.retryBtnText}>{t('topicSpeakingRetry')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* وضعیت لیست خالی */}
      {podcasts && podcasts.length === 0 && (
        <View style={styles.center}>
          <Headphones size={48} color="#D0C8B8" />
          <Text style={styles.mutedText}>{t('podcastEmpty')}</Text>
        </View>
      )}

      {/* لیست کارت‌های اختصاصی پادکست با FlatList بهینه و سریع */}
      {podcasts && podcasts.length > 0 && (
        <FlatList
          data={podcasts}
          renderItem={renderPodcastItem}
          ListHeaderComponent={renderHeaderComponent}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + SPACING.xl }]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F7F4',
    paddingHorizontal: SPACING.l,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.m,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: '#F0EBE3',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2C2014',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  titleWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 20,
    color: '#181615',
    letterSpacing: -0.3,
  },
  countBadge: {
    backgroundColor: '#FFF0EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginTop: 2,
  },
  countText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#FF4D15',
  },
  headerSpacer: {
    width: 40,
  },
  tabs: {
    flexDirection: 'row',
    gap: SPACING.s,
    paddingHorizontal: 18,
  },
  listenedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0E7C5B',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  listenedBadgeText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5,
  },
  tab: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  tabActive: {
    backgroundColor: '#FFF0EB',
    borderColor: '#FF4D15',
  },
  tabText: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
  },
  tabTextActive: {
    color: '#FF4D15',
    fontFamily: FONT_FAMILY.bold,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.m,
  },
  loadingText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    color: '#8E95A5',
  },
  mutedText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 14,
    color: '#697082',
    textAlign: 'center',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FF4D15',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 6,
  },
  retryBtnText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: COLORS.white,
  },
  list: {
    gap: SPACING.l,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#F0EBE3',
    overflow: 'hidden',
    shadowColor: '#2C2014',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  bannerWrap: {
    height: 154,
    width: '100%',
    position: 'relative',
    backgroundColor: '#FAF5EE',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  bannerPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(20, 24, 34, 0.28)',
  },
  badgeTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  levelPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  levelPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF4D15',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  lockedBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: COLORS.white,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  durationText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: COLORS.white,
  },
  resumePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF4D15',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  resumePillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5,
    color: COLORS.white,
  },
  cardProgressBarTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3.5,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  cardProgressBarFill: {
    height: '100%',
    backgroundColor: '#FF4D15',
    borderRadius: 2,
  },
  playButtonOverlay: {
    position: 'absolute',
    bottom: 12,
    right: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF4D15',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  playButtonLocked: {
    backgroundColor: '#181615',
  },
  cardBody: {
    padding: 16,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: '#191C21',
    lineHeight: 23,
  },
  cardSubtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: '#697082',
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F6F2EC',
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#8E95A5',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  actionText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#FF4D15',
  },
  seriesShelfSection: {
    marginBottom: 20,
    marginTop: 4,
  },
  shelfHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  shelfHeaderTitleWrap: {
    flex: 1,
  },
  shelfTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 18,
    color: '#191C21',
  },
  shelfSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    color: '#8A8275',
    marginTop: 2,
  },
  seriesListContent: {
    gap: 14,
    paddingVertical: 4,
  },
  seriesCard: {
    width: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFEBE1',
    overflow: 'hidden',
    shadowColor: '#191C21',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  seriesCoverWrap: {
    width: '100%',
    height: 110,
    backgroundColor: '#F5F2EB',
    position: 'relative',
  },
  seriesCover: {
    width: '100%',
    height: '100%',
  },
  seriesCoverFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seriesLevelBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  seriesLevelText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5,
  },
  seriesEpisodesBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(25, 28, 33, 0.75)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  seriesEpisodesText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 10.5,
    color: '#FFFFFF',
  },
  seriesBody: {
    padding: 12,
    gap: 5,
  },
  seriesTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14.5,
    color: '#191C21',
  },
  seriesDesc: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#697082',
    lineHeight: 17,
  },
  seriesFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F6F2EC',
  },
  seriesDurationText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#8A8275',
  },
  singleSectionDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 10,
  },
  singleSectionTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16.5,
    color: '#191C21',
  },
});
