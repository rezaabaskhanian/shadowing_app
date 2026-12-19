import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookOpen, Pause, Volume2 } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { Scenario } from '../../../data/scenarios';

function splitMixedExplanation(text: string): Array<{ kind: 'fa' | 'en'; value: string }> {
  const enSentenceRe = /([A-Za-z][A-Za-z0-9'’,\-?!;]*(?:\s+[A-Za-z0-9'’,\-?!;]+){2,}[.!?]?)/g;
  const parts: Array<{ kind: 'fa' | 'en'; value: string }> = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = enSentenceRe.exec(text)) !== null) {
    const before = text.slice(lastIdx, match.index).trim();
    if (before) parts.push({ kind: 'fa', value: before });
    const enVal = match[1].trim();
    if (enVal) parts.push({ kind: 'en', value: enVal });
    lastIdx = match.index + match[0].length;
  }
  const rest = text.slice(lastIdx).trim();
  if (rest) parts.push({ kind: 'fa', value: rest });

  return parts.length > 0 ? parts : [{ kind: 'fa', value: text }];
}

interface SceneIntroGrammarTabProps {
  grammarNote: Scenario['grammarNote'];
  audioPlaying: boolean;
  onToggleAudio: () => void;
  isVocabScene?: boolean;
  rtl: boolean;
  t: (key: string) => string;
}

export const SceneIntroGrammarTab: React.FC<SceneIntroGrammarTabProps> = ({
  grammarNote,
  audioPlaying,
  onToggleAudio,
  isVocabScene = false,
  rtl,
  t,
}) => {
  const row = rtl && styles.rowReverse;
  const tr = rtl && styles.textRight;

  if (!grammarNote) {
    return (
      <View style={styles.card}>
        <Text style={[styles.emptyText, tr]}>
          {isVocabScene
            ? (rtl ? 'همایندهای کاربردی این درس به‌زودی اضافه می‌شود.' : 'Collocations for this unit are coming soon.')
            : (rtl ? 'برای این صحنه نکته گرامری ثبت نشده است.' : 'No grammar note is available for this scene yet.')}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={[styles.header, row]}>
        <View style={styles.iconCircle}>
          <BookOpen size={16} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.title, tr]}>
            {isVocabScene
              ? (rtl ? 'همایندها و کاربرد واژگان' : 'Collocations & Usage')
              : t('sceneGrammarTitle')}
          </Text>
          {!!grammarNote.topic && (
            <View style={[styles.topicPill, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]}>
              <Text style={styles.topicText}>{grammarNote.topic}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.body}>
        {!!grammarNote.explanation && (
          <View style={[styles.explanationBox, row]}>
            <View style={{ flex: 1, gap: 8 }}>
              {splitMixedExplanation(grammarNote.explanation).map((seg, idx) =>
                seg.kind === 'en' ? (
                  <View key={idx} style={styles.inlineEnBox}>
                    <Text style={styles.inlineEnText}>{seg.value}</Text>
                  </View>
                ) : (
                  <Text key={idx} style={[styles.explanationText, tr]}>
                    {seg.value}
                  </Text>
                )
              )}
            </View>
            {!!grammarNote.audioUrl && (
              <TouchableOpacity activeOpacity={0.8} style={styles.audioBtn} onPress={onToggleAudio}>
                {audioPlaying ? (
                  <Pause size={16} color={COLORS.primary} />
                ) : (
                  <Volume2 size={16} color={COLORS.primary} />
                )}
              </TouchableOpacity>
            )}
          </View>
        )}

        {grammarNote.examples.length > 0 && (
          <View style={styles.examplesWrap}>
            <Text style={[styles.examplesLabel, tr]}>{t('sceneGrammarExamples')}</Text>
            {grammarNote.examples.map((ex, i) => (
              <View key={i} style={styles.exampleCard}>
                <Text style={styles.exampleEn}>{ex.text}</Text>
                {!!ex.translation && (
                  <Text style={[styles.exampleFa, tr]}>{ex.translation}</Text>
                )}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6',
    padding: 16, marginBottom: 16, shadowColor: '#181615', shadowOpacity: 0.04,
    shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  emptyText: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#6B6560' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  topicPill: {
    backgroundColor: '#FFF3EE', borderWidth: 1, borderColor: '#F6CDBE',
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginTop: 2,
  },
  topicText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#FF4D15', writingDirection: 'ltr' },
  body: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F2EDE4', gap: 12 },
  explanationBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: '#FAF8F4', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10,
  },
  inlineEnBox: {
    backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#EDE7DC',
    paddingHorizontal: 10, paddingVertical: 7,
  },
  inlineEnText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5, lineHeight: 20, color: '#191C21', writingDirection: 'ltr' },
  explanationText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 24, color: '#2B303A' },
  audioBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF1EB', alignItems: 'center', justifyContent: 'center' },
  examplesWrap: { gap: 8 },
  examplesLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#8E95A5' },
  exampleCard: {
    backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1, borderColor: '#EFECE6', borderLeftWidth: 3, borderLeftColor: '#FF4D15', gap: 4,
  },
  exampleEn: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, lineHeight: 21, color: '#191C21', writingDirection: 'ltr' },
  exampleFa: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, lineHeight: 20, color: '#697082' },
});

