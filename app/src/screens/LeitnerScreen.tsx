import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, BookOpen, Check, Eye, MoreHorizontal, Trash2, X } from 'lucide-react-native';

import { Celebration } from '../components/Celebration';
import { ConfirmModal } from '../components/ConfirmModal';
import { IdiomList } from '../components/IdiomList';
import { VerbList } from '../components/VerbList';
import { useLanguage } from '../data/i18n';
import { isDue, useVocab, type BoxWord } from '../data/VocabContext';
import { LeitnerFlashcard } from './Leitner/LeitnerFlashcard';
import { leitnerStyles as styles } from './Leitner/leitnerStyles';
import type { LeitnerTabKey } from './Leitner/LeitnerTabsBar';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const LeitnerScreen = () => {
  const { box, promote, demote, remove } = useVocab();
  const { t, language } = useLanguage();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;

  const [activeTab, setActiveTab] = useState<LeitnerTabKey>('today');
  const [focusPhrases, setFocusPhrases] = useState<string[]>([]);
  const [sessionWords, setSessionWords] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const initialTab = route.params?.initialTab;
  useEffect(() => {
    if (initialTab === 'idioms' || initialTab === 'verbs') {
      setActiveTab(initialTab);
      setFocusPhrases(Array.isArray(route.params?.idiomPhrases) ? route.params.idiomPhrases : []);
      navigation.setParams({ initialTab: undefined, idiomPhrases: undefined });
    }
  }, [initialTab, navigation, route.params?.idiomPhrases]);

  const buildSnapshot = useCallback((tab: LeitnerTabKey) => {
    const filtered = (tab === 'today' ? box.filter(isDue) : box)
      .slice()
      .sort((a, b) => a.level - b.level || a.nextReview - b.nextReview);
    return filtered.map((item) => item.word);
  }, [box]);

  // Freeze the active deck when entering a tab so promote/demote never skips cards.
  useEffect(() => {
    if (activeTab === 'today' || activeTab === 'all') {
      setSessionWords(buildSnapshot(activeTab));
      setIndex(0);
      setRevealed(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  useEffect(() => {
    if ((activeTab === 'today' || activeTab === 'all') && sessionWords.length === 0 && box.length > 0 && index === 0) {
      setSessionWords(buildSnapshot(activeTab));
    }
  }, [activeTab, box.length, buildSnapshot, index, sessionWords.length]);

  useEffect(() => { setRevealed(false); }, [index]);

  const wordMap = useMemo(() => {
    const map = new Map<string, BoxWord>();
    box.forEach((item) => map.set(item.word, item));
    return map;
  }, [box]);

  const dueCount = box.filter(isDue).length;
  const list = useMemo(
    () => sessionWords.map((w) => wordMap.get(w)).filter((item): item is BoxWord => Boolean(item)),
    [sessionWords, wordMap],
  );
  const current = list[index];
  const isDone = list.length > 0 && index >= list.length;
  const progressPct = list.length > 0 ? Math.min(100, Math.round((Math.min(index + 1, list.length) / list.length) * 100)) : 0;

  const handleAdvance = (direction: 'know' | 'forgot') => {
    if (!current || advancing) return;
    setAdvancing(true);
    if (direction === 'know') promote(current.word); else demote(current.word);
    setRevealed(false);
    setTimeout(() => { setIndex((i) => i + 1); setAdvancing(false); }, 260);
  };

  const handleRestart = () => {
    setSessionWords(buildSnapshot(activeTab));
    setIndex(0);
    setRevealed(false);
  };

  const BackIcon = rtl ? ArrowRight : ArrowLeft;
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('ReviewHub'));
  const isCardsMode = activeTab === 'today' || activeTab === 'all';
  const headerTitle = activeTab === 'verbs' ? t('verbsTab') : activeTab === 'idioms' ? t('idiomsTab') : t('leitnerBoxTitle');

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <View style={styles.body}>
        <View style={[styles.header, rr]}>
          <TouchableOpacity style={styles.headerBtn} onPress={goBack} activeOpacity={0.8}><BackIcon size={20} color="#181615" strokeWidth={2.2} /></TouchableOpacity>
          <Text style={styles.headerTitle}>{headerTitle}</Text>
          {isCardsMode && dueCount > 0 ? (
            <TouchableOpacity style={styles.duePill} activeOpacity={0.8} onPress={() => setActiveTab(activeTab === 'today' ? 'all' : 'today')}>
              <Text style={styles.duePillText}>{activeTab === 'today' ? (rtl ? `امروز · ${toFa(dueCount)}` : `Today · ${dueCount}`) : (rtl ? `همه · ${toFa(box.length)}` : `All · ${box.length}`)}</Text>
            </TouchableOpacity>
          ) : <View style={styles.headerBtn} />}
        </View>

        {activeTab === 'idioms' ? (
          <IdiomList focusPhrases={focusPhrases} />
        ) : activeTab === 'verbs' ? (
          <VerbList />
        ) : box.length === 0 ? (
          <EmptyState icon={<BookOpen size={40} color="#78716C" />} title={t('leitnerEmptyTitle')} text={t('leitnerEmptyText')} />
        ) : list.length === 0 ? (
          <EmptyState icon={<Check size={40} color="#0E7C5B" strokeWidth={2.5} />} title={t('leitnerNoDueTitle')} text={t('leitnerNoDueText')} />
        ) : isDone ? (
          <View style={styles.doneWrap}>
            <EmptyState icon={<Celebration kind="reviewDone" size={116} />} title={t('leitnerDoneTitle')} text={t('leitnerDoneText')} />
            <TouchableOpacity style={styles.reviewAgainBtn} onPress={handleRestart} activeOpacity={0.86}>
              <Text style={styles.reviewAgainText}>{t('reviewAgain')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.reviewArea}>
            <View style={[styles.progressRow, rr]}>
              <Text style={styles.progressCount}>
                {rtl ? `${toFa(index + 1)} از ${toFa(list.length)}` : `${index + 1} / ${list.length}`}
              </Text>
              <View style={[styles.track, rr]}>
                <View style={[styles.fill, { width: `${progressPct}%` }]} />
              </View>
              <TouchableOpacity style={styles.moreBtn} hitSlop={8} onPress={() => setConfirmRemove(true)}>
                <MoreHorizontal color="#6B6560" size={19} />
              </TouchableOpacity>
            </View>

            <View style={styles.cardSlot}>
              <LeitnerFlashcard
                key={current.word}
                item={current}
                flipped={revealed}
                rtl={rtl}
                labels={{ knewIt: t('knewIt'), forgotIt: t('forgotIt'), level: t('level'), tapToReveal: t('tapToReveal') }}
                onFlip={() => setRevealed((r) => !r)}
                onSwipeKnow={() => handleAdvance('know')}
                onSwipeForgot={() => handleAdvance('forgot')}
              />
            </View>

            {!revealed ? (
              <TouchableOpacity style={[styles.revealBtn, rr]} onPress={() => setRevealed(true)} activeOpacity={0.86}>
                <Eye color="#FFFFFF" size={18} />
                <Text style={styles.revealText}>{t('leitnerShowAnswer')}</Text>
              </TouchableOpacity>
            ) : (
              <View style={[styles.actionsRow, rr]}>
                <TouchableOpacity style={[styles.actionBtn, styles.forgotBtn, rr]} onPress={() => handleAdvance('forgot')} activeOpacity={0.85}>
                  <X color="#DC2626" size={18} strokeWidth={2.4} />
                  <Text style={styles.forgotText}>{t('forgotIt')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, styles.knewBtn, rr]} onPress={() => handleAdvance('know')} activeOpacity={0.85}>
                  <Check color="#FFFFFF" size={18} strokeWidth={2.6} />
                  <Text style={styles.knewText}>{t('knewIt')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>

      <ConfirmModal
        visible={confirmRemove && !!current}
        icon={<Trash2 size={24} color="#FFFFFF" />} color="#DC2626"
        title={t('removeWord')} body={current?.word} confirmLabel={t('removeWord')} cancelLabel={t('cancel')}
        onConfirm={() => {
          if (current) {
            remove(current.word);
            setSessionWords((prev) => prev.filter((w) => w !== current.word));
          }
          setConfirmRemove(false);
        }}
        onCancel={() => setConfirmRemove(false)}
      />
    </View>
  );
};

const EmptyState = ({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) => (
  <View style={styles.emptyWrap}><View style={styles.emptyIcon}>{icon}</View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyText}>{text}</Text></View>
);
