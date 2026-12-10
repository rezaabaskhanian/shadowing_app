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
  }, [word, contextSentence, defaultShowPersian, rtl, hasInVocab]);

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
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View style={styles.card}>
              <View style={styles.dragHandle} />
              <View style={[styles.topRow, rtl && styles.rowReverse]}>
                <View style={[styles.wordHeader, rtl && styles.rowReverse]}>
                  <Text style={styles.wordText}>{entry?.word || word}</Text>
                  <TouchableOpacity style={styles.speakerCircleBtn} onPress={handleSpeak} activeOpacity={0.75}>
                    <Volume2 color="#FF4D15" size={16} />
                  </TouchableOpacity>
                  {!!entry?.part_of_speech && (
                    <View style={styles.posBadge}>
                      <Text style={styles.posText}>{entry.part_of_speech}</Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity style={styles.iconBtn} onPress={onClose} activeOpacity={0.75}>
                  <X color="#181615" size={17} />
                </TouchableOpacity>
              </View>

              {!!entry?.phonetic && (
                <Text style={[styles.phoneticText, rtl && { textAlign: 'right' }]}>{entry.phonetic}</Text>
              )}

              {loading ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator color="#FF4D15" />
                </View>
              ) : error ? (
                <Text style={styles.errorText}>{error}</Text>
              ) : entry ? (
                <View style={styles.body}>
                  <View style={styles.defBox}>
                    <Text style={[styles.defLabel, rtl && { textAlign: 'right' }]}>
                      {rtl ? 'تعریف ساده لانگ‌من' : 'Longman Definition'}
                    </Text>
                    <Text style={styles.defText}>{entry.definition_en}</Text>
                  </View>

                  {!!entry.example_en && (
                    <View style={styles.exampleBox}>
                      <Text style={[styles.exampleLabel, rtl && { textAlign: 'right' }]}>
                        {rtl ? 'مثال کاربردی در مکالمه:' : 'Example in context:'}
                      </Text>
                      <Text style={styles.exampleText}>“{entry.example_en}”</Text>
                    </View>
                  )}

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
                        <Eye color="#FF4D15" size={16} />
                        <Text style={styles.revealBtnText}>
                          {rtl ? 'نمایش معنی فارسی' : 'Show Persian meaning'}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}

                  <View style={[styles.bottomActionsRow, rtl && styles.rowReverse]}>
                    <TouchableOpacity
                      style={[styles.leitnerBtn, savedLeitner && styles.leitnerBtnDone]}
                      onPress={handleAddLeitner}
                      disabled={savingLeitner || savedLeitner}
                      activeOpacity={0.82}
                    >
                      {savedLeitner ? (
                        <Check color="#FFFFFF" size={16} />
                      ) : (
                        <BookmarkPlus color="#FFFFFF" size={16} />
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
                    <TouchableOpacity style={styles.backSheetBtn} onPress={onClose} activeOpacity={0.8}>
                      <Text style={styles.backSheetBtnText}>{rtl ? 'بازگشت' : 'Back'}</Text>
                    </TouchableOpacity>
                  </View>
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
    backgroundColor: 'rgba(24, 22, 21, 0.58)',
    justifyContent: 'flex-end',
  },
  card: {
    width: '100%',
    backgroundColor: '#F9F7F4',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
    gap: 10,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DED8CE',
    alignSelf: 'center',
    marginBottom: 4,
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
    fontSize: 22,
    color: '#181615',
  },
  speakerCircleBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posBadge: {
    backgroundColor: '#E9F7F1',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  posText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#0E7C5B',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneticText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: '#6B6560',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 6,
  },
  defLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FF4D15',
  },
  defText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
    lineHeight: 22,
  },
  exampleBox: {
    backgroundColor: '#F2EFE9',
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },
  exampleLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#6B6560',
  },
  exampleText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13.5,
    color: '#181615',
    lineHeight: 20,
  },
  faBox: {
    backgroundColor: '#FFF0EB',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFCCBC',
    gap: 4,
  },
  faLabel: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#FF4D15',
    textAlign: 'right',
  },
  faText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
    textAlign: 'right',
  },
  revealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: '#FFF0EB',
    borderWidth: 1,
    borderColor: '#FFCCBC',
  },
  revealBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#FF4D15',
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  backSheetBtn: {
    backgroundColor: '#EFECE6',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backSheetBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  leitnerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF4D15',
    borderRadius: 999,
    paddingVertical: 13,
  },
  leitnerBtnDone: {
    backgroundColor: '#0E7C5B',
  },
  leitnerBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
});

