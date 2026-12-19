import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, Check, Eye, MoreHorizontal, Trash2, X } from 'lucide-react-native';

import { Celebration } from '../components/Celebration';
import { ConfirmModal } from '../components/ConfirmModal';
import { useFeedbackPop } from '../components/FeedbackPop';
import { IdiomList } from '../components/IdiomList';
import { VerbList } from '../components/VerbList';
import { useLanguage } from '../data/i18n';
import { isDue, MAX_LEVEL, useVocab } from '../data/VocabContext';
import { FONT_FAMILY } from '../theme/typography';
import { LeitnerFlashcard } from './Leitner/LeitnerFlashcard';
import { LeitnerTabsBar, type LeitnerTabKey } from './Leitner/LeitnerTabsBar';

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
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const feedback = useFeedbackPop(80);

  const initialTab = route.params?.initialTab;
  useEffect(() => {
    if (initialTab === 'idioms' || initialTab === 'verbs') {
      setActiveTab(initialTab);
      setFocusPhrases(Array.isArray(route.params?.idiomPhrases) ? route.params.idiomPhrases : []);
      navigation.setParams({ initialTab: undefined, idiomPhrases: undefined });
    }
  }, [initialTab, navigation, route.params?.idiomPhrases]);

  useEffect(() => setRevealed(false), [index]);
  useEffect(() => setIndex(0), [activeTab, box.length]);

  const dueOnly = activeTab === 'today';
  const dueCount = box.filter(isDue).length;
  const list = (dueOnly ? box.filter(isDue) : box).sort(
    (a, b) => a.level - b.level || a.nextReview - b.nextReview
  );
  const current = list[index];
  const isDone = list.length > 0 && index >= list.length;
  const progressPct = list.length > 0 ? Math.min(100, Math.round(((index + 1) / list.length) * 100)) : 0;

  const handleAdvance = (direction: 'know' | 'forgot') => {
    if (!current) return;
    if (direction === 'know') {
      promote(current.word);
      feedback.show('correct', t('leitnerFeedbackKnew'), t('leitnerFeedbackKnewSub').replace('{word}', current.word).replace('{level}', String(Math.min(MAX_LEVEL, current.level + 1))));
    } else {
      demote(current.word);
      feedback.show('wrong', t('leitnerFeedbackForgot'), t('leitnerFeedbackForgotSub').replace('{word}', current.word));
    }
    setIndex((i) => i + 1);
  };

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <View style={styles.body}>
        <View style={[styles.header, rr]}>
          <Text style={styles.headerTitle}>{t('leitnerBoxTitle')}</Text>
          {dueCount > 0 && <View style={styles.duePill}><Text style={styles.duePillText}>{rtl ? `${toFa(dueCount)} مرور امروز` : `${dueCount} due`}</Text></View>}
        </View>

        <LeitnerTabsBar
          activeTab={activeTab} dueCount={dueCount} totalCount={box.length} rtl={rtl}
          labels={{ today: t('today'), all: t('all'), verbs: t('verbsTab'), idioms: t('idiomsTab') }}
          onSelect={setActiveTab}
        />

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
            <TouchableOpacity style={styles.reviewAgainBtn} onPress={() => setIndex(0)} activeOpacity={0.86}>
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

            <LeitnerFlashcard
              key={current.word}
              item={current}
              flipped={revealed}
              rtl={rtl}
              labels={{ knewIt: t('knewIt'), forgotIt: t('forgotIt'), level: t('level'), tapToReveal: t('tapToReveal') }}
              onFlip={() => setRevealed(true)}
              onSwipeKnow={() => handleAdvance('know')}
              onSwipeForgot={() => handleAdvance('forgot')}
            />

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

      {feedback.element}
      <ConfirmModal
        visible={confirmRemove && !!current}
        icon={<Trash2 size={24} color="#FFFFFF" />}
        color="#DC2626"
        title={t('removeWord')}
        body={current?.word}
        confirmLabel={t('removeWord')}
        cancelLabel={t('cancel')}
        onConfirm={() => {
          if (current) remove(current.word);
          setIndex((i) => Math.min(i, Math.max(0, list.length - 2)));
          setConfirmRemove(false);
        }}
        onCancel={() => setConfirmRemove(false)}
      />
    </View>
  );
};

const EmptyState = ({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) => (
  <View style={styles.emptyWrap}>
    <View style={styles.emptyIcon}>{icon}</View>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyText}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' }, body: { flex: 1, paddingHorizontal: 18, paddingBottom: 112 },
  rowReverse: { flexDirection: 'row-reverse' }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 21, color: '#181615' },
  duePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#FFF1EC' },
  duePillText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#C2410C' },
  reviewArea: { flex: 1, gap: 14 }, progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressCount: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#6B6560' },
  track: { flex: 1, flexDirection: 'row', height: 6, borderRadius: 999, backgroundColor: '#EFECE6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#F24E1E' },
  moreBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', justifyContent: 'center' },
  revealBtn: { height: 52, borderRadius: 999, backgroundColor: '#181615', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  revealText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' }, actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, height: 52, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  forgotBtn: { backgroundColor: '#FEE2E2' }, forgotText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#DC2626' },
  knewBtn: { backgroundColor: '#0E7C5B' }, knewText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#FFFFFF' },
  doneWrap: { flex: 1, justifyContent: 'center', gap: 14 },
  reviewAgainBtn: { height: 50, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, alignSelf: 'center' },
  reviewAgainText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 8 },
  emptyIcon: { marginBottom: 6 }, emptyTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615', textAlign: 'center' },
  emptyText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#6B6560', textAlign: 'center' },
});
