import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator, FlatList, RefreshControl, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Lock, Search, X } from 'lucide-react-native';

import { getMyLevel } from '../api/assessment';
import { getSubscriptionStatus } from '../api/billing';
import { CEFR_ORDER, listIdioms, SCENE_LEVEL_TO_CEFR, type Idiom } from '../api/idioms';
import { useAuth } from '../data/AuthContext';
import { useLanguage } from '../data/i18n';
import { useToast } from '../data/ToastContext';
import { useVocab } from '../data/VocabContext';
import { FONT_FAMILY } from '../theme/typography';
import { IdiomRow } from './IdiomRow';

const PAGE_SIZE = 25;
const FREE_LEVELS = new Set(['A1', 'A2']);
const isLevelLocked = (level: string | undefined, subscribed: boolean) =>
  !subscribed && !!level && !FREE_LEVELS.has(level.toUpperCase());

export const IdiomList: React.FC<{ focusPhrases?: string[] }> = ({ focusPhrases }) => {
  const navigation = useNavigation<any>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { has, add, remove } = useVocab();
  const toast = useToast();
  const rtl = language === 'fa';

  const [isSubscribed, setIsSubscribed] = useState(user?.role === 'admin');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [query, setQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (user?.role === 'admin') { setIsSubscribed(true); return; }
      getSubscriptionStatus().then((s) => setIsSubscribed(Boolean(s?.active))).catch(() => setIsSubscribed(false));
    }, [user?.role]),
  );

  const { data: myLevel } = useQuery({ queryKey: ['myLevel'], queryFn: getMyLevel });
  const myCefr = SCENE_LEVEL_TO_CEFR[myLevel?.scene_level || 'starter'] || 'A1';

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch, isRefetching } = useInfiniteQuery({
    queryKey: ['idioms_paged', selectedLevel],
    queryFn: ({ pageParam = 0 }) => listIdioms({ limit: PAGE_SIZE, offset: pageParam, level: selectedLevel === 'all' ? undefined : selectedLevel }),
    getNextPageParam: (lastPage, allPages) => (!lastPage || lastPage.length < PAGE_SIZE ? undefined : allPages.length * PAGE_SIZE),
    initialPageParam: 0,
    staleTime: 5 * 60 * 1000,
  });

  const idioms = useMemo(() => {
    const all = data?.pages.flatMap((page) => page) ?? [];
    const wanted = (focusPhrases || []).map((x) => x.trim().toLowerCase());
    const q = query.trim().toLowerCase();
    let list = all;
    if (q) {
      list = list.filter(
        (i) => i.phrase.toLowerCase().includes(q) || (i.meaning_fa || '').includes(q),
      );
    }
    if (wanted.length > 0 && !q) {
      const focused = list.filter((i) => wanted.includes(i.phrase.trim().toLowerCase()));
      const rest = list.filter((i) => !wanted.includes(i.phrase.trim().toLowerCase()));
      return [...focused, ...rest];
    }
    return list;
  }, [data, focusPhrases, query]);

  const handleSelectLevel = (lvl: string) => {
    if (lvl !== 'all' && isLevelLocked(lvl, isSubscribed)) {
      navigation.navigate('Paywall');
      return;
    }
    setSelectedLevel(lvl);
  };

  const handleToggleLeitner = useCallback((item: Idiom, saved: boolean) => {
    if (saved) { remove(item.phrase); toast.info(rtl ? 'از جعبه لایتنر حذف شد' : 'Removed from Leitner'); }
    else { add({ word: item.phrase, meaning: item.meaning_fa, example: item.example_en }); toast.success(rtl ? 'به جعبه لایتنر اضافه شد' : 'Added to Leitner'); }
  }, [add, remove, rtl, toast]);

  const renderItem = useCallback(({ item }: { item: Idiom }) => {
    const saved = has(item.phrase);
    return <IdiomRow idiom={item} saved={saved} locked={isLevelLocked(item.level, isSubscribed)} rtl={rtl} onToggleLeitner={() => handleToggleLeitner(item, saved)} onUnlock={() => navigation.navigate('Paywall')} />;
  }, [has, handleToggleLeitner, isSubscribed, rtl, navigation]);

  if (isLoading && idioms.length === 0) {
    return <ActivityIndicator color="#F24E1E" style={styles.loader} />;
  }

  return (
    <FlatList
      data={idioms}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
      onEndReached={() => { if (!query.trim() && hasNextPage && !isFetchingNextPage) fetchNextPage(); }}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#F24E1E" />}
      ListHeaderComponent={
        <View style={styles.headerWrap}>
          <View style={[styles.searchBox, rtl && styles.rowReverse]}>
            <Search size={16} color="#78716C" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={rtl ? 'جست‌وجوی اصطلاح یا معنی...' : 'Search idiom or meaning...'}
              placeholderTextColor="#A39D96"
              style={[styles.searchInput, rtl && styles.textRight]}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {!!query && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
                <X size={16} color="#78716C" />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <TouchableOpacity
              style={[styles.pill, selectedLevel === 'all' && styles.pillActive]}
              onPress={() => handleSelectLevel('all')}
              activeOpacity={0.8}
            >
              <Text style={[styles.pillText, selectedLevel === 'all' && styles.pillTextActive]}>{t('all')}</Text>
            </TouchableOpacity>

            {CEFR_ORDER.map((lvl) => {
              const active = selectedLevel === lvl;
              const locked = isLevelLocked(lvl, isSubscribed);
              const isMine = lvl === myCefr;
              return (
                <TouchableOpacity
                  key={lvl}
                  style={[styles.pill, active && styles.pillActive, locked && styles.pillLocked]}
                  onPress={() => handleSelectLevel(lvl)}
                  activeOpacity={0.8}
                >
                  {locked && <Lock size={11} color="#C2410C" strokeWidth={2.4} />}
                  <Text style={[styles.pillText, active && styles.pillTextActive, locked && styles.pillTextLocked]}>
                    {isMine ? `${lvl} •` : lvl}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      }
      ListEmptyComponent={!isLoading ? <Text style={styles.empty}>{rtl ? 'اصطلاحی پیدا نشد.' : 'No idioms found.'}</Text> : null}
      ListFooterComponent={isFetchingNextPage ? <ActivityIndicator color="#F24E1E" style={styles.footerLoader} /> : <View style={styles.footerSpace} />}
    />
  );
};

const styles = StyleSheet.create({
  list: { gap: 10, paddingBottom: 32 },
  loader: { marginTop: 40 },
  footerLoader: { marginVertical: 16 },
  footerSpace: { height: 24 },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  headerWrap: { gap: 10, marginBottom: 4 },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF',
    borderRadius: 16, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 13, height: 46,
  },
  searchInput: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#181615', paddingVertical: 0 },
  filterRow: { gap: 8, paddingVertical: 2 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 34, paddingHorizontal: 13,
    borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC',
  },
  pillActive: { backgroundColor: '#181615', borderColor: '#181615' },
  pillLocked: { backgroundColor: '#FFF5F0', borderColor: '#FFD6C4' },
  pillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#57534E' },
  pillTextActive: { color: '#FFFFFF' },
  pillTextLocked: { color: '#C2410C' },
  empty: { color: '#6B6560', fontFamily: FONT_FAMILY.medium, textAlign: 'center', marginTop: 32 },
});
