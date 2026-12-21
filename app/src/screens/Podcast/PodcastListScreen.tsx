import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Headphones, X } from 'lucide-react-native';

import { getMyLevel } from '../../api/assessment';
import { getPodcasts, getPodcastSeriesList, type Podcast, type PodcastSeries } from '../../api/podcasts';
import { is4000WordsItem } from '../../api/scenes';
import { useLanguage } from '../../data/i18n';
import { useSubscription } from '../../data/SubscriptionContext';
import { getListenedPodcastIds, listCachedPodcastIds } from '../../services/audio/podcastCache';
import { FONT_FAMILY } from '../../theme/typography';
import { PodcastEpisodeRow, PodcastSeriesGridCard } from './PodcastCards';
import { PodcastListHeader, type PodcastFilterKind } from './PodcastListHeader';
import { PodcastPaginationFooter } from './PodcastPaginationFooter';

export { formatDuration } from './PodcastCards';

const FREE_PODCASTS_COUNT = 4;
const PAGE_SIZE = 12;
const LEVEL_RANK = ['starter', 'beginner', 'intermediate', 'advanced', 'proficient'];
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const PodcastListScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { isSubscribed, refreshSubscription } = useSubscription();

  const [allPodcasts, setAllPodcasts] = useState<Podcast[] | null>(null);
  const [seriesList, setSeriesList] = useState<PodcastSeries[]>([]);
  const [savedProgress, setSavedProgress] = useState<Record<string, number>>({});
  const [cachedIds, setCachedIds] = useState<Set<string>>(new Set());
  const [listenedIds, setListenedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [myLevel, setMyLevel] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [kind, setKind] = useState<PodcastFilterKind>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const didInitLevel = useRef(false);

  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [selectedLevel, kind]);

  useEffect(() => {
    if (myLevel && !didInitLevel.current) {
      didInitLevel.current = true;
      setSelectedLevel(myLevel);
    }
  }, [myLevel]);

  const load = useCallback(async () => {
    setError(false);
    refreshSubscription();
    try {
      const [list, series] = await Promise.all([getPodcasts(), getPodcastSeriesList().catch(() => [])]);
      setAllPodcasts(list);
      setSeriesList(series);
      const map: Record<string, number> = {};
      for (const p of list) {
        const val = await AsyncStorage.getItem(`podcast:pos:${p.id}`).catch(() => null);
        if (val) map[p.id] = Number(val);
      }
      setSavedProgress(map);
    } catch {
      setError(true);
    }
    getMyLevel().then((l) => setMyLevel(l?.scene_level || null)).catch(() => {});
    listCachedPodcastIds().then(setCachedIds).catch(() => {});
    getListenedPodcastIds().then(setListenedIds).catch(() => {});
  }, [refreshSubscription]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const regularPodcasts = useMemo(
    () => (allPodcasts ? allPodcasts.filter((p) => !is4000WordsItem(p)) : null),
    [allPodcasts],
  );
  const availableLevels = useMemo(
    () => new Set((regularPodcasts ?? []).map((p) => p.level).filter(Boolean)),
    [regularPodcasts],
  );
  const visiblePodcasts = useMemo(() => {
    if (!regularPodcasts) return null;
    const filtered = regularPodcasts.filter((p) => (kind === 'offline' ? cachedIds.has(p.id) : selectedLevel === 'all' || p.level === selectedLevel));
    return filtered.slice().sort((a, b) => LEVEL_RANK.indexOf(b.level) - LEVEL_RANK.indexOf(a.level));
  }, [regularPodcasts, kind, cachedIds, selectedLevel]);
  const pagedPodcasts = useMemo(() => (visiblePodcasts ? visiblePodcasts.slice(0, visibleCount) : null), [visiblePodcasts, visibleCount]);

  const visibleSeries = useMemo(() => {
    if (kind === 'offline') return [];
    const base = seriesList.filter((s) => s.category !== 'essential_words');
    return selectedLevel === 'all' ? base : base.filter((s) => s.level === selectedLevel);
  }, [seriesList, kind, selectedLevel]);

  const resumePodcast = useMemo(() => {
    if (!regularPodcasts) return null;
    const entry = Object.entries(savedProgress).find(([id, ms]) => ms > 3000 && !listenedIds.has(id));
    return entry ? regularPodcasts.find((p) => p.id === entry[0]) ?? null : null;
  }, [regularPodcasts, savedProgress, listenedIds]);

  const totalCount = regularPodcasts?.length ?? 0;
  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <View style={[styles.header, rr]}>
        <Text style={styles.countText}>{totalCount > 0 ? (rtl ? `${toFa(totalCount)} قسمت` : `${totalCount} eps`) : ''}</Text>
        <Text style={styles.title}>{t('podcastTitle')}</Text>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}><X size={20} color="#181615" strokeWidth={2.2} /></TouchableOpacity>
      </View>

      {allPodcasts === null && !error ? (
        <View style={styles.center}><ActivityIndicator color="#E84C22" /></View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.mutedText}>{t('podcastLoadError')}</Text>
          <TouchableOpacity onPress={load} activeOpacity={0.8}><Text style={styles.retryLink}>{t('topicSpeakingRetry')}</Text></TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 36, 48) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#E84C22" />}
        >
          <PodcastListHeader
            rtl={rtl} selectedLevel={selectedLevel} onSelectLevel={setSelectedLevel}
            kind={kind} onSelectKind={setKind} offlineCount={cachedIds.size}
            resumePodcast={resumePodcast} resumeMs={resumePodcast ? savedProgress[resumePodcast.id] : 0}
            onResume={(p) => navigation.navigate('Podcast', { podcastId: p.id, openedAt: Date.now() })}
            availableLevels={availableLevels}
          />

          {visibleSeries.length > 0 && (
            <View style={styles.section}>
              <View style={[styles.sectionHead, rr]}>
                <Text style={[styles.sectionTitle, ta]}>{rtl ? 'مجموعه‌های سریالی' : 'Series'}</Text>
                <Text style={styles.sectionSub}>{rtl ? 'داستان‌های چندقسمتی' : 'Multi-episode stories'}</Text>
              </View>
              <View style={[styles.seriesGrid, rr]}>
                {visibleSeries.map((s) => (
                  <PodcastSeriesGridCard key={s.id} item={s} rtl={rtl} onPress={() => navigation.navigate('PodcastSeriesDetail', { seriesId: s.id, openedAt: Date.now() })} />
                ))}
              </View>
            </View>
          )}

          {pagedPodcasts && pagedPodcasts.length > 0 && visiblePodcasts ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, ta, styles.singleTitle]}>{rtl ? 'پادکست‌های تکی' : 'Episodes'}</Text>
              <View style={styles.listWrap}>
                {pagedPodcasts.map((p, idx) => {
                  const locked = !isSubscribed && idx >= FREE_PODCASTS_COUNT;
                  return <PodcastEpisodeRow key={p.id} item={p} locked={locked} rtl={rtl} showDivider={idx > 0} onPress={() => (locked ? navigation.navigate('Paywall') : navigation.navigate('Podcast', { podcastId: p.id, openedAt: Date.now() }))} />;
                })}
              </View>
              <PodcastPaginationFooter shown={pagedPodcasts.length} total={visiblePodcasts.length} pageSize={PAGE_SIZE} rtl={rtl} onLoadMore={() => setVisibleCount((c) => c + PAGE_SIZE)} />
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Headphones size={36} color="#C7C0B6" />
              <Text style={styles.mutedText}>{t('podcastEmpty')}</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 18 },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  countText: { minWidth: 56, fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615' },
  closeBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 10 },
  mutedText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560', textAlign: 'center' },
  retryLink: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#E84C22' },
  section: { marginBottom: 24 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: '#181615' },
  sectionSub: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C' },
  singleTitle: { marginBottom: 8 },
  seriesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  listWrap: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#EFECE6' },
});
