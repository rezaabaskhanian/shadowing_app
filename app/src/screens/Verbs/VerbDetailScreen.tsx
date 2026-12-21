import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Target } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import { getVerb, type VerbMeaningView } from '../../api/verbs';
import { AudioPlayer } from '../../components/AudioPlayer';
import { verbKeys } from '../../components/VerbList';
import { useLanguage } from '../../data/i18n';
import { useScenes } from '../../data/ScenesContext';
import { useVocab } from '../../data/VocabContext';
import { FONT_FAMILY } from '../../theme/typography';
import type { AudioActionCommand } from '../SceneScreen/types';
import { VerbMeaningCard } from './VerbMeaningCard';

export { SentenceWithForm } from './SentenceWithForm';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const VerbDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const verbId: string = route.params?.verbId;
  const { t, language } = useLanguage();
  const { scenes } = useScenes();
  const { add } = useVocab();
  const queryClient = useQueryClient();

  const { data: verb, isLoading, refetch } = useQuery({
    queryKey: verbKeys.detail(verbId),
    queryFn: () => getVerb(verbId),
    enabled: !!verbId,
  });

  useFocusEffect(useCallback(() => { if (verbId) refetch(); }, [verbId, refetch]));

  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [actionCommand, setActionCommand] = useState<AudioActionCommand>('none');
  const [actionNonce, setActionNonce] = useState(0);

  const play = (url: string) => {
    setAudioUri(absUrl(url));
    setActionCommand('play_original');
    setActionNonce((n) => n + 1);
  };

  const openLesson = (sceneId: string) => {
    const scene = scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    if (scene.isLocked) navigation.navigate('Paywall');
    else navigation.navigate('Shadowing', { scenarioId: sceneId, returnTo: 'VerbDetail', returnParams: route.params });
  };

  const addToLeitner = (m: VerbMeaningView) => {
    const example = m.examples[0]?.sentence || m.fallback_example;
    if (!verb) return;
    // Store the verb itself as the flashcard word and the real sentence as back-side example.
    add({ word: verb.lemma, meaning: m.meaning_fa, verbMeaningId: m.id, example });
    setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: verbKeys.detail(verbId) });
      queryClient.invalidateQueries({ queryKey: verbKeys.list });
    }, 800);
  };

  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const BackIcon = rtl ? ArrowRight : ArrowLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  const learnedCount = verb ? verb.meanings.filter((m) => m.learned).length : 0;
  const total = verb ? verb.meanings.length : 0;
  const progressPct = total > 0 ? (learnedCount / total) * 100 : 0;

  return (
    <View style={styles.screen}>
      <AudioPlayer uri={audioUri} shouldPlay={false} actionCommand={actionCommand} actionNonce={actionNonce} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: Math.max(insets.bottom, 16) + 28 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.topBar, rr]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('ReviewHub'))} activeOpacity={0.8}>
            <BackIcon size={18} color="#181615" strokeWidth={2.2} />
          </TouchableOpacity>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t('verbBadge')}</Text>
          </View>
          <View style={styles.topSpacer} />
        </View>

        {isLoading || !verb ? (
          <ActivityIndicator color="#F24E1E" style={styles.loader} />
        ) : (
          <>
            <Text style={[styles.lemma, ta]}>{verb.lemma}</Text>
            <View style={[styles.progressRow, rr]}>
              <Text style={styles.progressText}>
                {rtl ? `${toFa(learnedCount)} از ${toFa(total)} معنا یاد گرفته شده` : `${learnedCount} of ${total} meanings learned`}
              </Text>
              <View style={[styles.track, rtl && styles.rowReverse]}>
                <View style={[styles.fill, { width: `${progressPct}%` }]} />
              </View>
            </View>

            <TouchableOpacity style={[styles.quizBtn, rr]} activeOpacity={0.88} onPress={() => navigation.navigate('VerbQuiz', { verbId, lemma: verb.lemma })}>
              <Target size={18} color="#FFFFFF" />
              <Text style={styles.quizText}>{t('verbStartQuiz')}</Text>
              <Chevron size={18} color="#FFFFFF" />
            </TouchableOpacity>

            <Text style={[styles.sectionTitle, ta]}>{t('verbMeaningsTitle')}</Text>
            {verb.meanings.map((m, idx) => (
              <VerbMeaningCard
                key={m.id}
                meaning={m}
                index={idx}
                lemma={verb.lemma}
                rtl={rtl}
                hasScene={(id) => scenes.some((s) => s.id === id)}
                onPlay={play}
                onOpenLesson={openLesson}
                onAddLeitner={addToLeitner}
                onPracticeSpeak={(item) => navigation.navigate('VerbSpeak', { meaningId: item.id, lemma: verb.lemma, meaningFa: item.meaning_fa, promptFa: item.practice_prompt_fa })}
                t={t}
              />
            ))}
          </>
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
  content: { paddingHorizontal: 18 },
  loader: { marginTop: 48 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  topSpacer: { width: 38 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: '#EFECE6', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  badgeText: { color: '#6B6560', fontFamily: FONT_FAMILY.semiBold, fontSize: 11 },
  lemma: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 40, lineHeight: 50, writingDirection: 'ltr' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  progressText: { color: '#6B6560', fontFamily: FONT_FAMILY.medium, fontSize: 12 },
  track: { flex: 1, flexDirection: 'row', height: 6, borderRadius: 999, backgroundColor: '#EFECE6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#F24E1E' },
  quizBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: '#F24E1E', borderRadius: 999, height: 52, paddingHorizontal: 20, marginTop: 18,
  },
  quizText: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#FFFFFF', textAlign: 'center' },
  sectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#6B6560', marginTop: 22, marginBottom: 10, paddingHorizontal: 4 },
});
