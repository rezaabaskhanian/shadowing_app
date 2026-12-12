import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { COLORS, hexToRgba } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { WordScore } from '../../../api/shadowing';
import { usePracticeSettings } from '../../../data/PracticeSettingsContext';
import { useLanguage } from '../../../data/i18n';

/**
 * جمله‌ی هدف با رنگ‌بندی کلمه‌به‌کلمه از روی نتیجه‌ی نمره‌دهی تلفظ.
 * کلمات زرد و قرمز قابل لمس هستند تا دلیل خطا و نکته‌ی اصلاحی کوتاه را نمایش دهند.
 */
export const ScoredDialogueText: React.FC<{ words: WordScore[]; currentTimeSeconds?: number }> = ({
  words,
  currentTimeSeconds,
}) => {
  const { highlightColor } = usePracticeSettings();
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const [selectedWord, setSelectedWord] = useState<WordScore | null>(null);

  let activeIndex = -1;
  if (currentTimeSeconds !== undefined) {
    for (const w of words) {
      if (w.start !== undefined && currentTimeSeconds >= w.start) activeIndex = w.index;
      else if (w.start !== undefined) break;
    }
  }

  const getWordTip = (w: WordScore): string => {
    if (w.status === 'missing' && w.heard) {
      return rtl
        ? `به جای «${w.word}»، صدای «${w.heard}» شنیده شد — به حروف صدادار و پایان کلمه دقت کن.`
        : `Heard "${w.heard}" instead of "${w.word}" — check vowel & ending sound.`;
    }
    if (w.status === 'missing') {
      return rtl
        ? `کلمه‌ی «${w.word}» شنیده نشد — بدون مکث یا حذف، واضح‌تر بگو.`
        : `"${w.word}" was missed — try articulating it clearly without skipping.`;
    }
    return rtl
      ? `تلفظ «${w.word}» کمی مبهم بود — با تکیه و وضوح بیشتر تکرار کن.`
      : `"${w.word}" sounded unclear — stress and enunciate it a bit more.`;
  };

  return (
    <View>
      <View style={styles.scoredWordsWrap}>
        {words.map((w) => {
          const wrongWord = w.status === 'missing';
          const weak = w.status === 'weak';
          const tappable = wrongWord || weak;
          const isSelected = selectedWord?.index === w.index;

          const content = (
            <View style={styles.scoredWordCol}>
              <Text
                style={[
                  styles.scoredWord,
                  wrongWord ? styles.scoredWordMissing : weak ? styles.scoredWordWeak : styles.scoredWordOk,
                  w.index === activeIndex && [styles.scoredWordActive, { backgroundColor: hexToRgba(highlightColor, 0.15) }],
                  isSelected && styles.scoredWordSelected,
                ]}
              >
                {w.word}
              </Text>
              {wrongWord && !!w.heard && <Text style={styles.scoredWordHeard}>{w.heard}</Text>}
            </View>
          );

          if (!tappable) {
            return <View key={w.index}>{content}</View>;
          }

          return (
            <TouchableOpacity
              key={w.index}
              activeOpacity={0.75}
              onPress={() => setSelectedWord(isSelected ? null : w)}
            >
              {content}
            </TouchableOpacity>
          );
        })}
      </View>

      {selectedWord && (
        <View style={styles.tipBanner}>
          <Text style={[styles.tipText, rtl && styles.tipTextRtl]}>
            💡 {getWordTip(selectedWord)}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  scoredWordsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    direction: 'ltr',
  },
  scoredWordCol: {
    alignItems: 'center',
    marginHorizontal: 3,
    marginVertical: 2,
  },
  scoredWord: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
  },
  scoredWordOk: {
    color: COLORS.tertiary,
  },
  scoredWordWeak: {
    color: COLORS.warningDeep,
  },
  scoredWordMissing: {
    color: COLORS.error,
    textDecorationLine: 'line-through',
  },
  scoredWordActive: {
    fontWeight: '800',
    borderRadius: 4,
    paddingHorizontal: 2,
  },
  scoredWordSelected: {
    backgroundColor: '#FFF0EB',
    borderRadius: 6,
    paddingHorizontal: 3,
  },
  scoredWordHeard: {
    color: COLORS.muted,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 10,
    fontStyle: 'italic',
  },
  tipBanner: {
    marginTop: 8,
    backgroundColor: '#FFF0EB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD6C9',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  tipText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    lineHeight: 18,
    color: '#181615',
    textAlign: 'left',
  },
  tipTextRtl: {
    textAlign: 'right',
  },
});
