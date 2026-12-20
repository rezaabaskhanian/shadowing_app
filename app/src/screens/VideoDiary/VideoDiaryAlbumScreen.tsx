import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Lock, Plus, TrendingUp, Video } from 'lucide-react-native';

import { useLanguage } from '../../data/i18n';
import { deleteVideoDiaryEntry, listVideoDiaryEntries, type VideoDiaryEntry } from '../../services/videoDiaryStorage';
import { FONT_FAMILY } from '../../theme/typography';
import { formatNum } from '../Path/pathHelpers';
import { VideoDiaryPlayerModal } from './VideoDiaryPlayerModal';

const formatDate = (ts: number, rtl: boolean) => {
  try { return new Date(ts).toLocaleDateString(rtl ? 'fa-IR' : 'en-US', { month: 'short', day: 'numeric' }); }
  catch { return ''; }
};

const chipColors = (status: 'ok' | 'weak' | 'missing') =>
  status === 'ok' ? ['#DCFCE7', '#0E7C5B'] : status === 'weak' ? ['#FEF3C7', '#B45309'] : ['#FEE2E2', '#DC2626'];

export const VideoDiaryAlbumScreen: React.FC = () => {
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const [entries, setEntries] = useState<VideoDiaryEntry[]>([]);
  const [selected, setSelected] = useState<VideoDiaryEntry | null>(null);

  const load = useCallback(() => {
    listVideoDiaryEntries().then((items) => {
      setEntries(items);
      const targetId = route.params?.selectedId;
      if (targetId) {
        const found = items.find((it) => it.id === targetId);
        if (found) {
          setSelected(found);
          navigation.setParams({ selectedId: undefined });
        }
      }
    });
  }, [navigation, route.params?.selectedId]);

  useFocusEffect(load);

  const scored = [...entries].filter((e) => e.evaluation).sort((a, b) => a.createdAt - b.createdAt);
  const firstScore = scored[0]?.evaluation?.overallScore ?? null;
  const lastScore = scored[scored.length - 1]?.evaluation?.overallScore ?? null;
  const delta = firstScore !== null && lastScore !== null ? lastScore - firstScore : null;
  const openRecorder = () => navigation.navigate('VideoDiaryRecord', { openedAt: Date.now() });

  const handleUpdated = (updated: VideoDiaryEntry) => {
    setEntries((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
    setSelected(updated);
  };

  const handleDelete = async (id: string) => {
    await deleteVideoDiaryEntry(id);
    setEntries((prev) => prev.filter((it) => it.id !== id));
    setSelected(null);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={[styles.header, rtl && styles.rowReverse]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home'))}>
          {rtl ? <ArrowRight size={19} color="#181615" /> : <ArrowLeft size={19} color="#181615" />}
        </TouchableOpacity>
        <Text style={styles.title}>{rtl ? 'آلبوم رشد من' : 'My Growth Album'}</Text>
        <TouchableOpacity style={[styles.addBtn, rtl && styles.rowReverse]} onPress={openRecorder}>
          <Plus size={15} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{rtl ? 'ضبط' : 'Record'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 28 }]}>
        <View style={styles.summaryCard}>
          <View style={[styles.summaryTop, rtl && styles.rowReverse]}>
            <View style={[styles.privacyPill, rtl && styles.rowReverse]}>
              <Lock size={12} color="#0E7C5B" />
              <Text style={styles.privacyText}>{rtl ? 'ذخیره فقط روی گوشی' : 'Local storage only'}</Text>
            </View>
            <Text style={styles.countText}>{rtl ? `${formatNum(entries.length, true)} ویدیو` : `${entries.length} videos`}</Text>
          </View>
          {scored.length >= 2 && firstScore !== null && lastScore !== null && delta !== null && (
            <View style={[styles.compareRow, rtl && styles.rowReverse]}>
              <TrendingUp size={18} color="#0E7C5B" />
              <Text style={styles.compareText}>
                {rtl
                  ? `شروع: ${formatNum(firstScore, true)}٪ ← آخرین: ${formatNum(lastScore, true)}٪`
                  : `Start: ${firstScore}% to Latest: ${lastScore}%`}
              </Text>
              <View style={[styles.deltaBadge, delta < 0 && styles.deltaNeg]}>
                <Text style={[styles.deltaText, delta < 0 && styles.deltaNegText]}>
                  {delta >= 0 ? `+${formatNum(delta, rtl)}٪` : `${formatNum(delta, rtl)}٪`}
                </Text>
              </View>
            </View>
          )}
        </View>

        {entries.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}><Video size={26} color="#F24E1E" /></View>
            <Text style={styles.emptyTitle}>{rtl ? 'اولین ویدیوی رشدت را ضبط کن' : 'Record your first video'}</Text>
            <Text style={styles.emptySub}>
              {rtl
                ? 'متن راهنما بالای صفحه کنار لنز ظاهر می‌شود. ویدیو فقط روی گوشی ذخیره می‌شود و کلماتت سبز و قرمز تحلیل می‌شوند.'
                : 'A teleprompter sits near the lens. Videos stay on your phone with green/red word feedback.'}
            </Text>
            <TouchableOpacity style={styles.emptyCta} onPress={openRecorder}>
              <Text style={styles.emptyCtaText}>{rtl ? 'ضبط اولین ویدیو' : 'Record first video'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          entries.map((entry) => {
            const ev = entry.evaluation;
            return (
              <TouchableOpacity key={entry.id} style={styles.entryCard} activeOpacity={0.84} onPress={() => setSelected(entry)}>
                <View style={[styles.entryTop, rtl && styles.rowReverse]}>
                  <View style={styles.weekPill}>
                    <Text style={styles.weekPillText}>{rtl ? `هفته ${formatNum(entry.weekNumber, true)}` : `Week ${entry.weekNumber}`}</Text>
                  </View>
                  <Text style={styles.dateText}>{`${formatDate(entry.createdAt, rtl)} · ${formatNum(entry.durationSec, rtl)}s`}</Text>
                  <View style={styles.scorePill}>
                    <Text style={styles.scorePillText}>{ev ? `${formatNum(ev.overallScore, rtl)}٪` : rtl ? 'جدید' : 'New'}</Text>
                  </View>
                </View>
                <Text style={[styles.entryTitle, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>{entry.weekTitle}</Text>
                <Text style={[styles.entryMeta, rtl ? styles.textRight : styles.textLeft]}>
                  {entry.mode === 'full' ? (rtl ? 'متن کامل' : 'Full script') : rtl ? 'فقط کلیدواژه' : 'Keywords'}
                </Text>
                {ev?.words && ev.words.length > 0 && (
                  <View style={styles.previewChips}>
                    {ev.words.slice(0, 8).map((w, idx) => {
                      const [bg, fg] = chipColors(w.status);
                      return (
                        <View key={`${entry.id}-${idx}`} style={[styles.dotChip, { backgroundColor: bg }]}>
                          <Text style={{ fontSize: 11, color: fg }}>{w.word}</Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <VideoDiaryPlayerModal entry={selected} rtl={rtl} onClose={() => setSelected(null)} onUpdated={handleUpdated} onDelete={handleDelete} />
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  container: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F24E1E', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  addBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#FFFFFF' },
  scroll: { gap: 12 },
  summaryCard: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#EFECE6', padding: 14, gap: 10 },
  summaryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  privacyPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#E9F7F1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  privacyText: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#0E7C5B' },
  countText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#57534E' },
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F4F1EC' },
  compareText: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
  deltaBadge: { backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  deltaNeg: { backgroundColor: '#FEE2E2' },
  deltaText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#0E7C5B' },
  deltaNegText: { color: '#DC2626' },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6', padding: 24, alignItems: 'center', gap: 10, marginTop: 12 },
  emptyIconWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: '#181615' },
  emptySub: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#78716C', textAlign: 'center', lineHeight: 20 },
  emptyCta: { marginTop: 6, backgroundColor: '#F24E1E', borderRadius: 14, paddingHorizontal: 22, paddingVertical: 12 },
  emptyCtaText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#FFFFFF' },
  entryCard: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#EFECE6', padding: 14, gap: 6 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  weekPill: { backgroundColor: '#FFF0EB', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  weekPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#C2410C' },
  dateText: { flex: 1, fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#78716C' },
  scorePill: { backgroundColor: '#E9F7F1', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  scorePillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#0E7C5B' },
  entryTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  entryMeta: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#78716C' },
  previewChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 4 },
  dotChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
});
