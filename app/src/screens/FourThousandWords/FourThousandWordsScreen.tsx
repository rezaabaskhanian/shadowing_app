import React, { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, Search, X } from 'lucide-react-native';

import { WordDictionaryModal } from '../../components/WordDictionaryModal';
import { useLanguage } from '../../data/i18n';
import { FONT_FAMILY } from '../../theme/typography';
import { unitSceneId } from './booksConfig';
import { BookSelectorBar } from './BookSelectorBar';
import { UnitCard } from './UnitCard';
import { UnitVocabModal } from './UnitVocabModal';
import { useFourThousandWords } from './useFourThousandWords';
import { categorizeUnitVocab } from './vocabCategorizer';

export const FourThousandWordsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const [dictWord, setDictWord] = useState<string | null>(null);
  const w = useFourThousandWords(rtl);

  const handleClose = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Home');
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.circleBtn} onPress={handleClose} activeOpacity={0.8}>
          <X size={19} color="#181615" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>{rtl ? '۴۰۰۰ واژه ضروری' : '4000 Essential Words'}</Text>
        <View style={styles.cefrPill}>
          <Text style={styles.cefrText}>{w.currentBook.cefr}</Text>
        </View>
      </View>

      <BookSelectorBar selectedBookId={w.selectedBook} onSelectBook={w.setSelectedBook} rtl={rtl} />

      {!w.currentBook.ready ? (
        <View style={styles.stateCard}>
          <BookOpen size={28} color="#78716C" />
          <Text style={styles.stateTitle}>
            {rtl ? `${w.currentBook.titleFa} در حال آماده‌سازی است` : `${w.currentBook.titleEn} is coming soon`}
          </Text>
          <Text style={styles.stateSub}>
            {rtl
              ? 'محتوای واقعی، همایندها و فایل‌های صوتی این سطح به‌زودی منتشر می‌شوند.'
              : 'Real stories, collocations, and audio for this level are on the way.'}
          </Text>
          <TouchableOpacity style={styles.stateBtn} onPress={() => w.setSelectedBook(1)} activeOpacity={0.85}>
            <Text style={styles.stateBtnText}>{rtl ? 'بازگشت به کتاب ۱' : 'Back to Book 1'}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={[styles.searchBox, rr]}>
            <Search size={17} color="#78716C" />
            <TextInput
              style={[styles.searchInput, rtl && styles.textRight]}
              value={w.searchQuery}
              onChangeText={w.setSearchQuery}
              placeholder={rtl ? 'جستجو در نام درس یا واژه...' : 'Search units or words...'}
              placeholderTextColor="#9A948E"
            />
            {!!w.searchQuery && (
              <TouchableOpacity onPress={() => w.setSearchQuery('')}>
                <X size={16} color="#78716C" />
              </TouchableOpacity>
            )}
          </View>

          {w.loading ? (
            <View style={styles.center}>
              <ActivityIndicator color="#F24E1E" />
            </View>
          ) : w.loadError ? (
            <View style={styles.center}>
              <Text style={styles.stateSub}>
                {rtl ? 'دریافت درس‌ها ناموفق بود.' : 'Could not load units.'}
              </Text>
              <TouchableOpacity onPress={() => w.loadData(w.selectedBook)}>
                <Text style={styles.retryText}>{rtl ? 'تلاش دوباره' : 'Retry'}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={w.filteredEpisodes}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: Math.max(insets.bottom, 16) + 20 },
              ]}
              ListEmptyComponent={
                <Text style={styles.emptyText}>{rtl ? 'درسی پیدا نشد.' : 'No matching units.'}</Text>
              }
              renderItem={({ item, index }) => {
                const unitNo = item.episode_no || index + 1;
                const locked = w.isUnitLocked(index);
                const vocab = categorizeUnitVocab(item.vocabulary || [], w.leitnerMap);
                return (
                  <UnitCard
                    unitNo={unitNo}
                    title={item.title}
                    subtitle={item.description_fa}
                    vocab={vocab}
                    isLocked={locked}
                    rtl={rtl}
                    onStartShadowing={() =>
                      locked
                        ? navigation.navigate('Paywall')
                        : navigation.navigate('Shadowing', {
                            scenarioId: unitSceneId(w.selectedBook, unitNo, item.scene_id),
                            returnTo: 'FourThousandWords',
                          })
                    }
                    onOpenPodcast={() =>
                      locked
                        ? navigation.navigate('Paywall')
                        : navigation.navigate('Podcast', { podcastId: item.id, openedAt: Date.now() })
                    }
                    onOpenVocab={() =>
                      locked ? navigation.navigate('Paywall') : w.setVocabModalUnit(item)
                    }
                  />
                );
              }}
            />
          )}
        </>
      )}

      <UnitVocabModal
        visible={!!w.vocabModalUnit}
        unitTitle={w.vocabModalUnit?.title || ''}
        vocab={w.modalVocab}
        addingBatch={w.addingBatch}
        addingWord={w.addingWord}
        rtl={rtl}
        onClose={() => w.setVocabModalUnit(null)}
        onPressWord={setDictWord}
        onAddSingle={w.handleAddSingle}
        onAddAllNew={w.handleAddAllNew}
      />

      <WordDictionaryModal
        word={dictWord}
        defaultShowPersian={w.selectedBook === 1}
        rtl={rtl}
        onClose={() => setDictWord(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 12 },
  circleBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615' },
  cefrPill: { minWidth: 42, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center' },
  cefrText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#7A422E' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 18, marginBottom: 12, backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#EAE5DC', paddingHorizontal: 12, minHeight: 44 },
  searchInput: { flex: 1, fontFamily: FONT_FAMILY.regular, fontSize: 13.5, color: '#181615', paddingVertical: 8 },
  listContent: { paddingHorizontal: 18 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, color: '#78716C', textAlign: 'center', marginTop: 28 },
  retryText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#C2410C' },
  stateCard: { margin: 18, backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 24, alignItems: 'center', gap: 10 },
  stateTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: '#181615', textAlign: 'center' },
  stateSub: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#6B6560', textAlign: 'center', lineHeight: 21 },
  stateBtn: { marginTop: 6, minHeight: 44, paddingHorizontal: 22, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  stateBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
});
