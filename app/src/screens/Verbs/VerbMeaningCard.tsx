import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bookmark, Check, ChevronLeft, ChevronRight, Mic, Play } from 'lucide-react-native';

import type { VerbMeaningView } from '../../api/verbs';
import { FONT_FAMILY } from '../../theme/typography';
import { extractVerbPattern } from './extractVerbPattern';
import { SentenceWithForm } from './SentenceWithForm';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface VerbMeaningCardProps {
  meaning: VerbMeaningView;
  index: number;
  lemma: string;
  rtl: boolean;
  hasScene: (sceneId: string) => boolean;
  onPlay: (url: string) => void;
  onOpenLesson: (sceneId: string) => void;
  onAddLeitner: (m: VerbMeaningView) => void;
  onPracticeSpeak: (m: VerbMeaningView) => void;
  t: (k: string) => string;
}

export const VerbMeaningCard: React.FC<VerbMeaningCardProps> = ({
  meaning: m,
  index,
  lemma,
  rtl,
  hasScene,
  onPlay,
  onOpenLesson,
  onAddLeitner,
  onPracticeSpeak,
  t,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const examples = m.examples.slice(0, 2);
  const firstEx = examples[0];
  const pattern = extractVerbPattern(
    lemma,
    firstEx?.sentence || m.fallback_example || '',
    firstEx?.form,
  );

  return (
    <View style={styles.card}>
      <View style={[styles.header, rr]}>
        <View style={styles.indexCircle}>
          <Text style={styles.indexText}>{rtl ? toFa(index + 1) : index + 1}</Text>
        </View>
        <Text style={[styles.meaningText, ta]}>{m.meaning_fa}</Text>
        {m.learned && (
          <View style={[styles.learnedPill, rr]}>
            <Check size={12} color="#0E7C5B" strokeWidth={2.6} />
            <Text style={styles.learnedText}>{t('verbStatusLearned')}</Text>
          </View>
        )}
      </View>

      {!!pattern && (
        <View style={[styles.patternRow, rr]}>
          <View style={styles.patternPill}>
            <Text style={styles.patternText}>{pattern}</Text>
          </View>
        </View>
      )}

      {!!m.explanation_fa && <Text style={[styles.explanation, ta]}>{m.explanation_fa}</Text>}

      {examples.length > 0 ? (
        examples.map((ex, i) => (
          <View key={i} style={styles.exampleBox}>
            <View style={styles.exampleTop}>
              <SentenceWithForm sentence={ex.sentence} form={ex.form} style={styles.sentence} />
              {!!ex.audio_url && (
                <TouchableOpacity style={styles.playBtn} onPress={() => onPlay(ex.audio_url)} activeOpacity={0.8} hitSlop={8}>
                  <Play size={13} color="#F24E1E" fill="#F24E1E" />
                </TouchableOpacity>
              )}
            </View>
            {!!ex.translation && <Text style={[styles.translation, ta]}>{ex.translation}</Text>}
            {hasScene(ex.scene_id) && (
              <TouchableOpacity style={[styles.sceneLink, rr]} onPress={() => onOpenLesson(ex.scene_id)} activeOpacity={0.78}>
                <Text style={styles.sceneLinkText} numberOfLines={1}>{ex.scene_title}</Text>
                <Chevron size={13} color="#C2410C" />
              </TouchableOpacity>
            )}
          </View>
        ))
      ) : m.fallback_example ? (
        <View style={styles.exampleBox}>
          <SentenceWithForm sentence={m.fallback_example} form={lemma} style={styles.sentence} />
        </View>
      ) : null}

      <View style={[styles.actionsRow, rr]}>
        <TouchableOpacity
          style={[styles.actionBtn, rr, m.in_leitner && styles.actionBtnMuted]}
          disabled={m.in_leitner}
          onPress={() => onAddLeitner(m)}
          activeOpacity={0.8}
        >
          {m.in_leitner ? <Check size={14} color="#0E7C5B" strokeWidth={2.5} /> : <Bookmark size={14} color="#181615" />}
          <Text style={[styles.actionText, m.in_leitner && styles.actionTextDone]}>
            {m.in_leitner ? t('verbInLeitner') : t('verbAddToLeitner')}
          </Text>
        </TouchableOpacity>

        {!!m.practice_prompt_fa && (
          <TouchableOpacity style={[styles.actionBtn, styles.speakBtn, rr]} onPress={() => onPracticeSpeak(m)} activeOpacity={0.8}>
            <Mic size={14} color="#C2410C" />
            <Text style={[styles.actionText, styles.speakText]}>{t('verbSpeakPractice')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6',
    padding: 15, marginBottom: 12, gap: 10,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  indexCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  indexText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#F24E1E' },
  meaningText: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
  learnedPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#E9F7F1', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  learnedText: { fontFamily: FONT_FAMILY.bold, fontSize: 10.5, color: '#0E7C5B' },
  patternRow: { flexDirection: 'row', alignItems: 'center' },
  patternPill: { backgroundColor: '#FFF5F0', borderWidth: 1, borderColor: '#FFD6C4', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  patternText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#C2410C', writingDirection: 'ltr' },
  explanation: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, lineHeight: 19, color: '#6B6560' },
  exampleBox: { backgroundColor: '#FAF8F5', borderRadius: 14, padding: 12, gap: 5 },
  exampleTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sentence: { flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 14, lineHeight: 21, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  playBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  translation: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, lineHeight: 19, color: '#6B6560' },
  sceneLink: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2, alignSelf: 'flex-start' },
  sceneLinkText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#C2410C' },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  actionBtn: {
    flex: 1, height: 40, borderRadius: 999, backgroundColor: '#F5F2EC',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  actionBtnMuted: { backgroundColor: '#E9F7F1' },
  actionText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#181615' },
  actionTextDone: { color: '#0E7C5B' },
  speakBtn: { backgroundColor: '#FFF0EB' },
  speakText: { color: '#C2410C' },
});

