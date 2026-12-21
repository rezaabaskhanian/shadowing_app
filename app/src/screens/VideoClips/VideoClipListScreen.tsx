import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';

import { COLORS, SPACING } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { useLanguage } from '../../data/i18n';
import { getVideoClips, type ClipLevel, type VideoClipListItem } from '../../api/videoClips';
import { useSubscription } from '../../data/SubscriptionContext';
import { VideoClipListHeader, type SourceFilter } from './VideoClipListHeader';
import { LessonClipRow, SeriesGrid } from './VideoClipListCards';
import { VideoComingSoon, VideoEmptyLevelState } from './VideoClipEmptyStates';
import { buildLevelIndexMap, buildSeriesList, episodeOrder, normalizeSeriesLevels } from './videoClipListHelpers';

const FREE_CLIPS_PER_LEVEL = 4;

export const VideoClipListScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { isSubscribed } = useSubscription();

  const [clips, setClips] = useState<VideoClipListItem[] | null>(null);
  const [error, setError] = useState(false);
  const [source, setSource] = useState<SourceFilter>(route.params?.source ?? 'all');
  const [movie, setMovie] = useState<string>(route.params?.movieTitle ?? '');
  const [level, setLevel] = useState<ClipLevel | ''>('');

  const load = useCallback(() => {
    setError(false);
    getVideoClips().then(setClips).catch(() => setError(true));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    if (route.params?.source) setSource(route.params.source);
    if (route.params?.movieTitle) {
      setSource('movie');
      setMovie(route.params.movieTitle);
    }
  }, [route.params?.source, route.params?.movieTitle]);

  const normalizedClips = useMemo(() => normalizeSeriesLevels(clips), [clips]);
  const levelIndexMap = useMemo(() => buildLevelIndexMap(normalizedClips), [normalizedClips]);
  const seriesList = useMemo(() => buildSeriesList(normalizedClips), [normalizedClips]);
  const filteredSeriesList = useMemo(
    () => (level ? seriesList.filter((s) => s.level === level) : seriesList),
    [seriesList, level]
  );

  const bySource = useMemo(
    () =>
      (normalizedClips ?? []).filter((c) => {
        if (source === 'all') return true;
        if (source === 'lesson') return Boolean(c.scene_id);
        return c.source === source;
      }),
    [normalizedClips, source]
  );

  const visible = useMemo(() => {
    const base = bySource.filter((c) => (!movie || (c.movie_title || '').trim() === movie) && (!level || c.level === level));
    return movie ? [...base].sort(episodeOrder) : base;
  }, [bySource, movie, level]);

  const lessonClips = useMemo(
    () => (normalizedClips ?? []).filter((c) => Boolean(c.scene_id) && (!level || c.level === level)),
    [normalizedClips, level]
  );

  const isClipLocked = useCallback(
    (clip: VideoClipListItem) => !isSubscribed && (levelIndexMap.get(clip.id) ?? 0) >= FREE_CLIPS_PER_LEVEL,
    [isSubscribed, levelIndexMap]
  );

  const openClip = (clip: VideoClipListItem) => {
    if (isClipLocked(clip)) navigation.navigate('Paywall');
    else navigation.navigate('VideoClip', { clipId: clip.id, openedAt: Date.now() });
  };

  const pickMovie = (title: string) => {
    setSource('movie');
    setMovie(title.trim());
  };

  const renderSection = (title: string, items: VideoClipListItem[]) => (
    <View style={styles.section}>
      <View style={[styles.sectionHead, rtl && styles.rowReverse]}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionCount}>
          {rtl ? `${items.length.toLocaleString('fa-IR')} کلیپ` : `${items.length} clips`}
        </Text>
      </View>
      {items.map((clip, i) => (
        <LessonClipRow
          key={clip.id}
          clip={clip}
          isLocked={isClipLocked(clip)}
          rtl={rtl}
          showDivider={i > 0}
          onOpen={() => openClip(clip)}
        />
      ))}
    </View>
  );

  const extraClips = source === 'all' ? lessonClips : source === 'movie' ? [] : visible;

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.s }]}>
      <VideoClipListHeader
        title={t('videoClipsTitle')}
        level={level}
        source={source}
        allCount={(normalizedClips ?? []).filter((c) => !level || c.level === level).length}
        lessonCount={lessonClips.length}
        movieCount={filteredSeriesList.length}
        rtl={rtl}
        onClose={() => navigation.goBack()}
        onSelectLevel={(next) => { setLevel(next); setMovie(''); }}
        onSelectSource={(next) => { setSource(next); setMovie(''); }}
      />

      {clips === null && !error && (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      )}
      {error && (
        <View style={styles.center}>
          <Text style={styles.mutedText}>{t('videoClipsLoadError')}</Text>
          <TouchableOpacity onPress={load} activeOpacity={0.8}>
            <Text style={styles.linkText}>{t('topicSpeakingRetry')}</Text>
          </TouchableOpacity>
        </View>
      )}
      {clips && clips.length === 0 && <VideoComingSoon t={t} onGo={(r) => navigation.navigate(r)} />}
      {clips && clips.length > 0 && visible.length === 0 && (
        <VideoEmptyLevelState level={level} fallbackText={t('videoClipsEmptyFilter')} onResetLevel={() => setLevel('')} />
      )}

      {visible.length > 0 && (
        <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + SPACING.l }]} showsVerticalScrollIndicator={false}>
          {movie ? (
            <>
              <View style={[styles.seriesBanner, rtl && styles.rowReverse]}>
                <Text style={styles.seriesBannerTitle}>{movie}</Text>
                <TouchableOpacity style={styles.clearBtn} onPress={() => setMovie('')} activeOpacity={0.8}>
                  <X size={13} color={COLORS.primary} />
                  <Text style={styles.clearBtnText}>{rtl ? 'همه سریال‌ها' : 'All series'}</Text>
                </TouchableOpacity>
              </View>
              {renderSection(rtl ? 'قسمت‌ها' : 'Episodes', visible)}
            </>
          ) : (
            <>
              {(source === 'all' || source === 'movie') && filteredSeriesList.length > 0 && (
                <SeriesGrid items={filteredSeriesList} rtl={rtl} onSelect={pickMovie} />
              )}
              {extraClips.length > 0 &&
                renderSection(source === 'all' || source === 'lesson' ? (rtl ? 'کلیپ‌های درسی' : 'Lesson clips') : rtl ? 'کلیپ‌ها' : 'Clips', extraClips)}
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  list: { paddingHorizontal: 18, paddingTop: 4 },
  section: { marginBottom: 18 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 },
  sectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615' },
  sectionCount: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  seriesBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#EFECE6',
    paddingHorizontal: 16, paddingVertical: 12, marginBottom: 14,
  },
  seriesBannerTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: '#181615', writingDirection: 'ltr' },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  clearBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  mutedText: { fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#6B6560' },
  linkText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: COLORS.primary },
});
