import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  NativeModules,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { BookmarkPlus, Check, Eye, Volume2, X } from 'lucide-react-native';

import { COLORS } from '../theme/colors';
import { FONT_FAMILY } from '../theme/typography';
import { lookupDictionaryWord, type DictionaryEntry } from '../api/dictionary';
import { useVocab } from '../data/VocabContext';

const { SystemTts } = NativeModules;

interface WordDictionaryModalProps {
  word: string | null;
  contextSentence?: string;
  /** True for starter/beginner levels; false = English-first, Persian on tap */
  defaultShowPersian?: boolean;
  rtl?: boolean;
  onClose: () => void;
}

export const WordDictionaryModal: React.FC<WordDictionaryModalProps> = ({
  word,
  contextSentence,
  defaultShowPersian = false,
  rtl = true,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entry, setEntry] = useState<DictionaryEntry | null>(null);
  const [showPersian, setShowPersian] = useState(defaultShowPersian);
  const [savingLeitner, setSavingLeitner] = useState(false);
  const [savedLeitner, setSavedLeitner] = useState(false);
  const { add: addToVocab, has: hasInVocab } = useVocab();

  const memoryCacheRef = useRef<Record<string, DictionaryEntry>>({});

  useEffect(() => {
    if (!word) return;
    const clean = word.trim().toLowerCase().replace(/^[^a-zA-Z']+|[^a-zA-Z']+$/g, '');
    if (!clean) return;

    setShowPersian(defaultShowPersian);
    setSavedLeitner(hasInVocab(clean));
    setError('');

    const cached = memoryCacheRef.current[clean];
    if (cached) {
      setEntry(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setEntry(null);

    lookupDictionaryWord(clean, contextSentence)
      .then((res) => {
        if (cancelled) return;
        memoryCacheRef.current[clean] = res;
        setEntry(res);
      })
      .catch(() => {
        if (cancelled) return;
        setError(rtl ? 'خطا در دریافت معنی کلمه' : 'Could not look up word');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [word, contextSentence, defaultShowPersian, rtl]);

  const handleSpeak = () => {
    const target = entry?.word || word;
    if (!target) return;
    if (SystemTts && typeof SystemTts.speak === 'function') {
      SystemTts.speak(target).catch(() => {});
    }
  };

  const handleAddLeitner = () => {
    if (!entry || savingLeitner || savedLeitner) return;
    setSavingLeitner(true);
    try {
      const meaning = entry.meaning_fa || entry.definition_en;
      addToVocab({ word: entry.word, meaning });
      setSavedLeitner(true);
    } finally {
      setSavingLeitner(false);
    }
  };

  return (
    <Modal
      visible={!!word}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              <View style={[styles.topRow, rtl && styles.rowReverse]}>
                <View style={[styles.wordHeader, rtl && styles.rowReverse]}>
                  <Text style={styles.wordText}>{entry?.word || word}</Text>
                  {!!entry?.part_of_speech && (
                    <View style={styles.posBadge}>
                      <Text style={styles.posText}>{entry.part_of_speech}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.headerActions}>
                  <TouchableOpacity style={styles.iconBtn} onPress={handleSpeak} activeOpacity={0.75}>
                    <Volume2 color={COLORS.primary} size={18} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.iconBtn} onPress={onClose} activeOpacity={0.75}>
                    <X color={COLORS.textSecondary} size={18} />
                  </TouchableOpacity>
                </View>
              </View>

              {!!entry?.phonetic && (
                <Text style={styles.phoneticText}>{entry.phonetic}</Text>
              )}

              {loading ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator color={COLORS.primary} />
                </View>
              ) : error ? (
                <Text style={styles.errorText}>{error}</Text>
              ) : entry ? (
                <View style={styles.body}>
                  <View style={styles.defBox}>
                    <Text style={styles.defLabel}>English Definition</Text>
                    <Text style={styles.defText}>{entry.definition_en}</Text>
                    {!!entry.example_en && (
                      <Text style={styles.exampleText}>“{entry.example_en}”</Text>
                    )}
                  </View>

                  {!!entry.meaning_fa && (
                    showPersian ? (
                      <View style={styles.faBox}>
                        <Text style={styles.faLabel}>{rtl ? 'معنی فارسی' : 'Persian'}</Text>
                        <Text style={styles.faText}>{entry.meaning_fa}</Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.revealBtn}
                        onPress={() => setShowPersian(true)}
                        activeOpacity={0.8}
                      >
                        <Eye color={COLORS.primary} size={16} />
                        <Text style={styles.revealBtnText}>
                          {rtl ? 'نمایش معنی فارسی' : 'Show Persian meaning'}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}

                  <TouchableOpacity
                    style={[styles.leitnerBtn, savedLeitner && styles.leitnerBtnDone]}
                    onPress={handleAddLeitner}
                    disabled={savingLeitner || savedLeitner}
                    activeOpacity={0.82}
                  >
                    {savedLeitner ? (
                      <Check color={COLORS.white} size={16} />
                    ) : (
                      <BookmarkPlus color={COLORS.white} size={16} />
                    )}
                    <Text style={styles.leitnerBtnText}>
                      {savedLeitner
                        ? rtl
                          ? 'به جعبه لایتنر اضافه شد'
                          : 'Added to Leitner'
                        : rtl
                        ? 'افزودن به جعبه لایتنر'
                        : 'Add to Leitner'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 18,
    gap: 10,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  wordHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wordText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 20,
    color: COLORS.text,
  },
  posBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  posText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#4F46E5',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#F3F6FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneticText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  centerBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  errorText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: '#DC2626',
    textAlign: 'center',
    paddingVertical: 14,
  },
  body: {
    gap: 12,
  },
  defBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  defLabel: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  defText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14.5,
    color: COLORS.text,
    lineHeight: 22,
  },
  exampleText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  faBox: {
    backgroundColor: '#FFF7ED',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FED7AA',
    gap: 4,
  },
  faLabel: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#C2410C',
    textAlign: 'right',
  },
  faText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: COLORS.text,
    textAlign: 'right',
  },
  revealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#FFF0E8',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  revealBtnText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: COLORS.primary,
  },
  leitnerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 12,
  },
  leitnerBtnDone: {
    backgroundColor: COLORS.success,
  },
  leitnerBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: COLORS.white,
  },
});

