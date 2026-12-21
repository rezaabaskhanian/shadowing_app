import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator, FlatList, RefreshControl, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Lock, Search, X } from 'lucide-react-native';

import { listVerbs, type VerbListItem } from '../api/verbs';
import { useLanguage } from '../data/i18n';
import { useSubscription } from '../data/SubscriptionContext';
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
  showDivider: boolean;
  onPress: () => void;
}

const VerbRow: React.FC<VerbRowProps> = React.memo(({ item, rtl, locked, showDivider, onPress }) => {
  const countLabel = rtl
    ? `${toFa(item.learned_count)} از ${toFa(item.meaning_count)} معنا`
    : `${item.learned_count} of ${item.meaning_count}`;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <>
      {showDivider && <View style={styles.hairline} />}
      <TouchableOpacity style={[styles.row, rtl && styles.rowReverse]} activeOpacity={0.76} onPress={onPress}>
        <Text style={styles.lemma}>{item.lemma}</Text>
        <View style={[styles.metaRight, rtl && styles.rowReverse]}>
          <Text style={styles.sub}>{countLabel}</Text>
          {locked ? <Lock size={15} color="#C2410C" /> : <Chevron size={16} color="#78716C" />}
        </View>
      </TouchableOpacity>
    </>
  );
});

export const VerbList: React.FC = () => {
  const navigation = useNavigation<any>();
  const { t, language } = useLanguage();
  const { isSubscribed, refreshSubscription } = useSubscription();
  const rtl = language === 'fa';
  const [query, setQuery] = useState('');

  useFocusEffect(useCallback(() => { refreshSubscription(); }, [refreshSubscription]));

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch, isRefetching } = useInfiniteQuery({
    queryKey: verbKeys.list,
    queryFn: ({ pageParam = 0 }) => listVerbs({ limit: PAGE_SIZE, offset: pageParam }),
    getNextPageParam: (lastPage, allPages) => (!lastPage || lastPage.length < PAGE_SIZE ? undefined : allPages.length * PAGE_SIZE),
    initialPageParam: 0,
    staleTime: 5 * 60 * 1000,
  });

  const verbs = useMemo(() => {
    const all = data?.pages.flatMap((page) => page) ?? [];
    const q = query.trim().toLowerCase();
    return q ? all.filter((v) => v.lemma.toLowerCase().includes(q)) : all;
  }, [data, query]);

  const renderItem = useCallback(
    ({ item, index }: { item: VerbListItem; index: number }) => (
      <VerbRow
        item={item}
        rtl={rtl}
        locked={!isSubscribed}
        showDivider={index > 0}
        onPress={() => (isSubscribed ? navigation.navigate('VerbDetail', { verbId: item.id }) : navigation.navigate('Paywall'))}
      />
    ),
    [navigation, rtl, isSubscribed],
  );

  if (isLoading && verbs.length === 0) {
    return <ActivityIndicator color="#FF440A" style={styles.loader} />;
  }

  return (
    <FlatList
      data={verbs}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
      onEndReached={() => { if (!query.trim() && hasNextPage && !isFetchingNextPage) fetchNextPage(); }}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#FF440A" />}
      ListHeaderComponent={
        <View style={[styles.searchBox, rtl && styles.rowReverse]}>
          <Search size={16} color="#78716C" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={rtl ? 'جست‌وجوی فعل...' : 'Search a verb...'}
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
      ListFooterComponent={isFetchingNextPage ? <ActivityIndicator color="#FF440A" style={styles.footerLoader} /> : <View style={styles.footerSpace} />}
    />
  );
};

const styles = StyleSheet.create({
  list: { paddingBottom: 32 },
  loader: { marginTop: 40 },
  footerLoader: { marginVertical: 16 },
  footerSpace: { height: 24 },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF',
    borderRadius: 999, borderWidth: 1, borderColor: '#EAE5DC', paddingHorizontal: 16, height: 46, marginBottom: 10,
  },
  searchInput: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#181615', paddingVertical: 0 },
  empty: { color: '#6B6560', fontFamily: FONT_FAMILY.medium, textAlign: 'center', marginTop: 32 },
  hairline: { height: 1, backgroundColor: '#EFECE6' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 18, paddingHorizontal: 4 },
  lemma: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 19, writingDirection: 'ltr' },
  metaRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sub: { color: '#78716C', fontFamily: FONT_FAMILY.medium, fontSize: 12.5 },
});
