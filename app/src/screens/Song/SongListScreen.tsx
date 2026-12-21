import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Mic, Music, RotateCcw } from 'lucide-react-native';

import { getMyLevel } from '../../api/assessment';
import { atOrBelowLevel } from '../../api/podcasts';
import { getSongs, type Song } from '../../api/songs';
import { useLanguage } from '../../data/i18n';
import { useSubscription } from '../../data/SubscriptionContext';
import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { FeaturedSongCard, SongRow } from './SongListCards';

const FREE_SONGS_COUNT = 4;
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const SongListScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { isSubscribed, refreshSubscription } = useSubscription();

  const [songs, setSongs] = useState<Song[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    refreshSubscription();
    Promise.all([getSongs(), getMyLevel().catch(() => null)])
      .then(([list, lvl]) => setSongs(atOrBelowLevel(list, lvl?.scene_level)))
      .catch(() => setError(true));
  }, [refreshSubscription]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openSong = (song: Song, locked: boolean) => {
    if (locked) navigation.navigate('Paywall');
    else navigation.navigate('Song', { songId: song.id, openedAt: Date.now() });
  };

  const BackIcon = rtl ? ArrowRight : ArrowLeft;
  const [featured, ...rest] = songs ?? [];

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
      <View style={[styles.header, rr]}>
        <View style={[styles.headerRight, rr]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <BackIcon size={19} color="#181615" strokeWidth={2.2} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.title, rtl && styles.textRight]}>{t('songTitle')}</Text>
            {songs && songs.length > 0 && (
              <Text style={[styles.sub, rtl && styles.textRight]}>
                {rtl ? `${toFa(songs.length)} ترانه آموزشی` : `${songs.length} songs`}
              </Text>
            )}
          </View>
        </View>

        <TouchableOpacity style={[styles.takesBtn, rr]} onPress={() => navigation.navigate('SongTakes')} activeOpacity={0.8}>
          <Mic size={14} color="#181615" strokeWidth={2.1} />
          <Text style={styles.takesText}>{t('songMyTakes')}</Text>
        </TouchableOpacity>
      </View>

      {songs === null && !error ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.muted}>{t('songLoadError')}</Text>
          <TouchableOpacity style={[styles.retryBtn, rr]} onPress={load} activeOpacity={0.85}>
            <RotateCcw size={15} color="#FFFFFF" />
            <Text style={styles.retryText}>{t('topicSpeakingRetry')}</Text>
          </TouchableOpacity>
        </View>
      ) : songs && songs.length === 0 ? (
        <View style={styles.center}>
          <Music size={44} color="#C7C0B6" />
          <Text style={styles.muted}>{t('songEmpty')}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 24, 36) }}
          showsVerticalScrollIndicator={false}
        >
          {featured && (
            <FeaturedSongCard
              song={featured}
              locked={false}
              rtl={rtl}
              onPress={() => openSong(featured, false)}
            />
          )}

          {rest.length > 0 && (
            <View>
              <View style={[styles.sectionHead, rr]}>
                <Text style={styles.sectionTitle}>{rtl ? 'ترانه‌های بیشتر' : 'More songs'}</Text>
                <Text style={styles.sectionCount}>
                  {rtl ? `${toFa(rest.length)} ترانه` : `${rest.length} songs`}
                </Text>
              </View>
              {rest.map((s, i) => {
                const locked = !isSubscribed && i + 1 >= FREE_SONGS_COUNT;
                return (
                  <SongRow
                    key={s.id}
                    song={s}
                    locked={locked}
                    rtl={rtl}
                    showDivider={i > 0}
                    onPress={() => openSong(s, locked)}
                  />
                );
              })}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 18 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F2EFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615' },
  sub: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  takesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F2EFEA',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  takesText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#181615' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  muted: { fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#6B6560' },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F24E1E',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  retryText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#FFFFFF' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 },
  sectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#3F3B37' },
  sectionCount: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
});
