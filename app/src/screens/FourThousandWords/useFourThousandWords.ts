import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { getSubscriptionStatus, type SubscriptionStatus } from '../../api/billing';
import { addWord, addWordsBatch, listWords, type BackendLeitnerWord } from '../../api/leitner';
import { getPodcastSeriesDetail, type Podcast, type PodcastSeries } from '../../api/podcasts';
import { useAuth } from '../../data/AuthContext';
import { useToast } from '../../data/ToastContext';
import { BOOKS, toFa } from './booksConfig';
import { buildLeitnerMap, categorizeUnitVocab, type CategorizedVocab } from './vocabCategorizer';

export function useFourThousandWords(rtl: boolean) {
  const { user } = useAuth();
  const toast = useToast();

  const [selectedBook, setSelectedBook] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [seriesData, setSeriesData] = useState<PodcastSeries | null>(null);
  const [leitnerWords, setLeitnerWords] = useState<BackendLeitnerWord[]>([]);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [vocabModalUnit, setVocabModalUnit] = useState<Podcast | null>(null);
  const [addingBatch, setAddingBatch] = useState(false);
  const [addingWord, setAddingWord] = useState<string | null>(null);

  const currentBook = BOOKS.find((b) => b.id === selectedBook) || BOOKS[0];
  const leitnerMap = useMemo(() => buildLeitnerMap(leitnerWords), [leitnerWords]);

  const loadData = useCallback(async (bookId: number) => {
    const book = BOOKS.find((b) => b.id === bookId);
    if (!book || !book.ready) {
      setSeriesData(null);
      setLoadError(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(false);
    try {
      const [detail, lWords] = await Promise.all([
        getPodcastSeriesDetail(book.seriesId),
        listWords().catch(() => [] as BackendLeitnerWord[]),
      ]);
      setSeriesData(detail);
      setLeitnerWords(lWords);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (user?.role === 'admin') setIsSubscribed(true);
      else {
        getSubscriptionStatus()
          .then((s: SubscriptionStatus) => setIsSubscribed(!!s?.active))
          .catch(() => setIsSubscribed(false));
      }
      loadData(selectedBook);
    }, [selectedBook, loadData, user?.role])
  );

  const isUnitLocked = useCallback(
    (index: number) => !isSubscribed && (selectedBook > 1 || index >= 2),
    [isSubscribed, selectedBook]
  );

  const filteredEpisodes = useMemo(() => {
    const episodes = seriesData?.episodes || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return episodes;
    return episodes.filter((ep) => {
      const titleHit = ep.title.toLowerCase().includes(q) || (ep.description_fa || '').includes(q);
      const vocabHit = ep.vocabulary?.some(
        (v) => v.word.toLowerCase().includes(q) || v.meaning_fa.includes(q)
      );
      return titleHit || vocabHit;
    });
  }, [seriesData?.episodes, searchQuery]);

  const refreshLeitner = async () => {
    const updated = await listWords().catch(() => null);
    if (updated) setLeitnerWords(updated);
  };

  const handleAddSingle = async (item: CategorizedVocab) => {
    setAddingWord(item.word);
    try {
      await addWord(item.word, item.meaning_fa);
      await refreshLeitner();
      toast.success(rtl ? `«${item.word}» به لایتنر اضافه شد` : `Added "${item.word}"`);
    } catch {
      toast.error(rtl ? 'خطا در افزودن واژه' : 'Failed to add word');
    } finally {
      setAddingWord(null);
    }
  };

  const handleAddAllNew = async (items: CategorizedVocab[]) => {
    if (items.length === 0) return;
    setAddingBatch(true);
    try {
      await addWordsBatch(items.map((v) => ({ word: v.word, meaning: v.meaning_fa })));
      await refreshLeitner();
      toast.success(
        rtl ? `${toFa(items.length)} واژه جدید به لایتنر اضافه شد` : `Added ${items.length} new words`
      );
    } catch {
      toast.error(rtl ? 'خطا در ثبت واژگان' : 'Failed to add words');
    } finally {
      setAddingBatch(false);
    }
  };

  const modalVocab = useMemo(
    () => (vocabModalUnit ? categorizeUnitVocab(vocabModalUnit.vocabulary || [], leitnerMap) : []),
    [vocabModalUnit, leitnerMap]
  );

  return {
    selectedBook, setSelectedBook, currentBook, searchQuery, setSearchQuery,
    loading, loadError, loadData, filteredEpisodes, leitnerMap, isUnitLocked,
    vocabModalUnit, setVocabModalUnit, modalVocab, addingBatch, addingWord,
    handleAddSingle, handleAddAllNew,
  };
}

