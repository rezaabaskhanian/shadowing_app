import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, ChevronDown, Search, X } from 'lucide-react-native';

import { is4000WordsItem } from '../../api/scenes';
import { useLanguage } from '../../data/i18n';
import type { Scenario } from '../../data/scenarios';
import { useScenes } from '../../data/ScenesContext';
import { useSubscription } from '../../data/SubscriptionContext';
import { FONT_FAMILY } from '../../theme/typography';
import { SceneLibraryRow } from './SceneLibraryRow';

const LEVELS = [
  { id: 'all', fa: 'همه سطوح', en: 'All' },
  { id: 'Starter', fa: 'شروع', en: 'Starter' },
  { id: 'Beginner', fa: 'مبتدی', en: 'Beginner' },
  { id: 'Intermediate', fa: 'متوسط', en: 'Intermediate' },
  { id: 'Advanced', fa: 'پیشرفته', en: 'Advanced' },
  { id: 'Proficient', fa: 'تسلط کامل', en: 'Proficient' },
];
const LEVEL_RANK: Record<string, number> = { Starter: 0, Beginner: 1, Intermediate: 2, Advanced: 3, Proficient: 4 };
const FREE_SCENES_PER_LEVEL = 5;
const PAGE_SIZE = 20;
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const CurriculumMapScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const { scenes, reload } = useScenes();
  const { isSubscribed, refreshSubscription } = useSubscription();

  const [level, setLevel] = useState<string>(route.params?.focusLevel || 'all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useFocusEffect(useCallback(() => { reload(); refreshSubscription(); }, [reload, refreshSubscription]));
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [level, query]);

  const ordered = useMemo(() => {
    const base = scenes.filter((s) => !is4000WordsItem(s));
    return [...base].sort((a, b) => (LEVEL_RANK[a.level] ?? 99) - (LEVEL_RANK[b.level] ?? 99) || (a.order ?? 0) - (b.order ?? 0));
  }, [scenes]);

  const levelIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    const counts: Record<string, number> = {};
    ordered.forEach((s) => {
      const idx = counts[s.level] ?? 0;
      map.set(s.id, idx);
      counts[s.level] = idx + 1;
    });
    return map;
  }, [ordered]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ordered.filter((s) => (level === 'all' || s.level === level) && (!q || s.title.toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q)));
  }, [ordered, level, query]);

  const paged = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);
  const remaining = Math.max(0, filtered.length - paged.length);
  const BackIcon = rtl ? ArrowRight : ArrowLeft;

  const isLocked = (s: Scenario) => {
    if (isSubscribed) return false;
    return s.isLocked || (levelIndexMap.get(s.id) ?? 0) >= FREE_SCENES_PER_LEVEL;
  };

  const openScene = (s: Scenario) => {
    if (isLocked(s)) navigation.navigate('Paywall');
    else navigation.navigate('Shadowing', { scenarioId: s.id, returnTo: 'CurriculumMap' });
  };

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
      <View style={[styles.header, rr]}>
        <View style={[styles.headerRight, rr]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <BackIcon size={19} color="#181615" strokeWidth={2.2} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.title, rtl && styles.textRight]}>
              {rtl ? 'کتابخانه صحنه‌ها' : 'Scene library'}
            </Text>
            <Text style={[styles.countSub, rtl && styles.textRight]}>
              {rtl ? `${toFa(filtered.length)} صحنه` : `${filtered.length} scenes`}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.searchBox, rr]}>
        <Search size={17} color="#78716C" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={rtl ? 'جستجو در صحنه‌ها...' : 'Search scenes...'}
          placeholderTextColor="#9A9288"
          style={[styles.searchInput, rtl ? styles.textRight : styles.textLeft]}
        />
        {!!query && (
          <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
            <X size={16} color="#78716C" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.pillsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.pillsRow, rr]}>
          {LEVELS.map((lv) => {
            const active = level === lv.id;
            return (
              <TouchableOpacity
                key={lv.id}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => setLevel(lv.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {rtl ? lv.fa : lv.en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom + 24, 36) }]}
      >
        {paged.map((s, i) => (
          <SceneLibraryRow
            key={s.id}
            scenario={s}
            index={i}
            locked={isLocked(s)}
            rtl={rtl}
            showDivider={i > 0}
            onPress={() => openScene(s)}
          />
        ))}

        {filtered.length === 0 && (
          <Text style={styles.emptyText}>
            {rtl ? 'صحنه‌ای با این فیلتر پیدا نشد.' : 'No scenes match this filter.'}
          </Text>
        )}

        {remaining > 0 && (
          <TouchableOpacity style={[styles.moreBtn, rr]} onPress={() => setVisibleCount((c) => c + PAGE_SIZE)} activeOpacity={0.82}>
            <Text style={styles.moreText}>
              {rtl ? `نمایش ${toFa(Math.min(PAGE_SIZE, remaining))} صحنه دیگر` : `Load ${Math.min(PAGE_SIZE, remaining)} more`}
            </Text>
            <ChevronDown size={16} color="#B8320A" strokeWidth={2.3} />
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, marginBottom: 14 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615' },
  countSub: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  searchBox: {
    marginHorizontal: 18, marginBottom: 12, height: 44, borderRadius: 14,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E3DC',
    paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  searchInput: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#181615', paddingVertical: 0 },
  pillsWrap: { marginBottom: 8 },
  pillsRow: { paddingHorizontal: 18, gap: 8 },
  pill: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  pillActive: { backgroundColor: '#FCEEE8' },
  pillText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#57534E' },
  pillTextActive: { fontFamily: FONT_FAMILY.bold, color: '#B8320A' },
  list: { paddingHorizontal: 18 },
  emptyText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560', textAlign: 'center', paddingVertical: 40 },
  moreBtn: {
    alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10, marginTop: 14,
  },
  moreText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#B8320A' },
});
