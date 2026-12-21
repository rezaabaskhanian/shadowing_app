import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Lock, Search, X } from 'lucide-react-native';

import { getSubscriptionStatus } from '../api/billing';
import { listVerbs, type VerbListItem } from '../api/verbs';
import { useAuth } from '../data/AuthContext';
import { useLanguage } from '../data/i18n';
import { FONT_FAMILY } from '../theme/typography';

export const verbKeys = {
  list: ['verbs'] as const,
  detail: (id: string) => ['verbs', id] as const,
};

const PAGE_SIZE = 20;
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface VerbRowProps {
  item: VerbListItem;
  rtl: boolean;
  locked: boolean;
  onPress: () => void;
}

const VerbRow: React.FC<VerbRowProps> = React.memo(({ item, rtl, locked, onPress }) => {
  const total = item.meaning_count;
  const learned = item.learned_count;
  const percent = total > 0 ? Math.min(100, (learned / total) * 100) : 0;
  const countLabel = rtl ? `${toFa(learned)} از ${toFa(total)} معنا` : `${learned} of ${total}`;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <TouchableOpacity style={[styles.row, rtl && styles.rowReverse]} activeOpacity={0.8} onPress={onPress}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{rtl ? toFa(total) : total}</Text>
      </View>

      <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
        <View style={[styles.titleRow, rtl && styles.rowReverse]}>
          <Text style={styles.lemma}>{item.lemma}</Text>
          <Text style={styles.sub}>{countLabel}</Text>
        </View>
        <View style={[styles.track, rtl && styles.trackRtl]}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      </View>

      {locked ? <Lock size={16} color="#C2410C" /> : <Chevron size={17} color="#A39D96" />}
    </TouchableOpacity>
  );
});

export const VerbList: React.FC = () => {
  const navigation = useNavigation<any>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const rtl = language === 'fa';
  const [query, setQuery] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(user?.role === 'admin');

  useFocusEffect(
    useCallback(() => {
      if (user?.role === 'admin') { setIsSubscribed(true); return; }
      getSubscriptionStatus().then((s) => setIsSubscribed(Boolean(s?.active))).catch(() => setIsSubscribed(false));
    }, [user?.role]),
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useInfiniteQuery({
    queryKey: verbKeys.list,
    queryFn: ({ pageParam = 0 }) => listVerbs({ limit: PAGE_SIZE, offset: pageParam }),
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
    initialPageParam: 0,
    staleTime: 5 * 60 * 1000,
  });

  const verbs = useMemo(() => {
    const all = data?.pages.flatMap((page) => page) ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((v) => v.lemma.toLowerCase().includes(q));
  }, [data, query]);

  const handleEndReached = useCallback(() => {
    if (!query.trim() && hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [query, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: VerbListItem }) => (
      <VerbRow
        item={item}
        rtl={rtl}
        locked={!isSubscribed}
        onPress={() => (isSubscribed ? navigation.navigate('VerbDetail', { verbId: item.id }) : navigation.navigate('Paywall'))}
      />
    ),
    [navigation, rtl, isSubscribed],
  );

  if (isLoading && verbs.length === 0) {
    return <ActivityIndicator color="#F24E1E" style={styles.loader} />;
  }

  return (
    <FlatList
      data={verbs}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
      onEndReached={handleEndReached}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#F24E1E" />}
      ListHeaderComponent={
        <View style={[styles.searchBox, rtl && styles.rowReverse]}>
          <Search size={16} color="#78716C" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={rtl ? 'جست‌وجوی فعل (مثلاً get یا take)...' : 'Search a verb (e.g. get, take)...'}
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
      }
      ListEmptyComponent={!isLoading ? <Text style={styles.empty}>{t('verbsEmpty')}</Text> : null}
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
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF',
    borderRadius: 16, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 13, height: 46, marginBottom: 6,
  },
  searchInput: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#181615', paddingVertical: 0 },
  empty: { color: '#6B6560', fontFamily: FONT_FAMILY.medium, textAlign: 'center', marginTop: 32 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF',
    borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', padding: 14,
  },
  badge: {
    width: 40, height: 40, borderRadius: 13, backgroundColor: '#FFF0EB',
    alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#F24E1E' },
  textCol: { flex: 1, gap: 7 },
  titleRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  lemma: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 17, writingDirection: 'ltr' },
  sub: { color: '#78716C', fontFamily: FONT_FAMILY.medium, fontSize: 11.5 },
  track: { alignSelf: 'stretch', height: 5, borderRadius: 999, backgroundColor: '#F2EFEA', overflow: 'hidden' },
  trackRtl: { flexDirection: 'row-reverse' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#F24E1E' },
});
