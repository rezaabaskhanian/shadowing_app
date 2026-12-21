import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookOpen, Check, Layers, Plus } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import { useVocab } from '../../../data/VocabContext';
import type { WordEntry } from '../../../data/scenarios';
import { WordDictionaryModal } from '../../../components/WordDictionaryModal';

/**
 * لغت‌های همین جمله (که از API می‌آیند) را زیر جمله نشان می‌دهد: هر چیپ شامل
 * خود واژه و معنی‌اش است و با زدن روی آن، واژه به جعبه‌ی لایتنر اضافه (یا در
 * صورت وجود، از آن حذف) می‌شود.
 */
export const DialogueVocabChips: React.FC<{
  words?: WordEntry[];
  contextSentence?: string;
  onOpenLeitner: () => void;
  /** رنگ اختصاصیِ مرحله‌ی فعلی. */
  accentColor: string;
  accentLightColor: string;
  rtl?: boolean;
  t: (key: string) => string;
}> = ({ words, contextSentence, onOpenLeitner, accentColor: _accentColor, accentLightColor: _accentLightColor, rtl = false, t }) => {
  const row = rtl && styles.rowReverse;
  const { has, add, remove, box } = useVocab();
  const [lookupWord, setLookupWord] = useState<string | null>(null);

  if (!words || words.length === 0) return null;

  return (
    <View style={styles.vocabBlock}>
      <View style={[styles.vocabChipsRow, row]}>
        {words.map((w, idx) => {
          const added = has(w.word);
          return (
            <View
              key={`${w.word}-${idx}`}
              style={[styles.vocabChip, row, added ? styles.vocabChipAdded : null]}
            >
              <TouchableOpacity
                activeOpacity={0.75}
                hitSlop={6}
                onPress={() => (added ? remove(w.word) : add({ ...w, example: contextSentence }))}
                style={styles.leitnerToggleBtn}
              >
                {added ? (
                  <Check size={12} color="#0E7C5B" />
                ) : (
                  <Plus size={12} color="#181615" />
                )}
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.75}
                style={[styles.vocabWordBtn, row]}
                onPress={() => setLookupWord(w.word)}
              >
                <BookOpen size={11} color="#FF4D15" />
                <Text style={[styles.vocabChipWord, added ? styles.vocabChipWordAdded : null]}>
                  {w.word}
                </Text>
                <Text style={styles.vocabChipDot}>·</Text>
                <Text style={styles.vocabChipMeaning}>{w.meaning}</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>

      <WordDictionaryModal
        word={lookupWord}
        contextSentence={contextSentence}
        defaultShowPersian={false}
        rtl={rtl}
        onClose={() => setLookupWord(null)}
      />

      {/* میان‌بر به جعبه‌ی لایتنر */}
      <TouchableOpacity
        style={[
          styles.leitnerBoxLink,
          row,
          { alignSelf: 'center' },
        ]}
        onPress={onOpenLeitner}
      >
        <Layers size={14} color="#0E7C5B" />
        <Text style={styles.leitnerBoxLinkText}>
          {t('leitnerBoxTitle')} ({box.length})
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  vocabBlock: {
    alignItems: 'stretch',
    alignSelf: 'stretch',
    marginTop: 6,
  },
  leitnerBoxLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E9F7F1',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 2,
  },
  leitnerBoxLinkText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#0E7C5B',
  },
  vocabChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },
  vocabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0ECE3',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  leitnerToggleBtn: {
    padding: 2,
  },
  vocabWordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  vocabChipDot: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#6B6560',
  },
  vocabChipAdded: {
    backgroundColor: COLORS.tertiaryLight,
    borderColor: COLORS.tertiary,
  },
  vocabChipWord: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
  },
  vocabChipWordAdded: {
    color: COLORS.tertiary,
  },
  vocabChipMeaning: {
    color: COLORS.textSecondary,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
  },
});
