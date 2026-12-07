import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, hexToRgba } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { WordTimingEntry } from '../../../data/scenarios';
import { usePracticeSettings } from '../../../data/PracticeSettingsContext';
import { analyzeProsody, type ProsodyToken } from '../../../utils/prosody';

function activeWordIndex(timings: WordTimingEntry[], currentTimeSeconds: number): number {
  let idx = -1;
  for (let i = 0; i < timings.length; i++) {
    if (currentTimeSeconds >= timings[i].start) idx = i;
    else break;
  }
  return idx;
}

export const ProsodyAnnotatedText: React.FC<{
  text: string;
  wordTimings?: WordTimingEntry[];
  currentTimeSeconds?: number;
  compact?: boolean;
}> = ({ text, wordTimings, currentTimeSeconds = 0, compact }) => {
  const { highlightColor } = usePracticeSettings();

  const analysis = useMemo(() => analyzeProsody(text), [text]);
  const tokens = analysis.tokens;

  const canHighlight = !!wordTimings && wordTimings.length > 0 && wordTimings.length === tokens.length;

  const activeIdx = useMemo(() => {
    if (canHighlight) {
      return activeWordIndex(wordTimings!, currentTimeSeconds);
    }
    if (currentTimeSeconds <= 0 || tokens.length === 0) return -1;
    const estimatedTotalSeconds = Math.max(1.5, tokens.length * 0.38);
    const progress = Math.min(1, Math.max(0, currentTimeSeconds / estimatedTotalSeconds));
    const rawIdx = Math.floor(progress * tokens.length);
    return Math.min(tokens.length - 1, rawIdx);
  }, [canHighlight, wordTimings, currentTimeSeconds, tokens.length]);

  return (
    <View style={styles.container}>
      <Text style={[styles.dialogueText, compact && styles.dialogueTextCompact]}>
        {tokens.map((token: ProsodyToken, idx: number) => {
          const isActive = idx === activeIdx;

          // استایل کلمه: اگر استرس داشته باشد پررنگ‌تر و باصلابت‌تر است
          const wordStyle = [
            styles.baseWord,
            token.isStressed ? styles.stressedWord : styles.unstressedWord,
            isActive && [
              styles.activeWord,
              { color: '#FF4D15', backgroundColor: '#FFF0EB' },
            ],
          ];

          return (
            <React.Fragment key={idx}>
              {token.prefixPunct ? <Text style={styles.punct}>{token.prefixPunct}</Text> : null}

              <Text style={wordStyle}>
                {token.cleanWord}
              </Text>

              {token.suffixPunct ? <Text style={styles.punct}>{token.suffixPunct}</Text> : null}

              {/* نماد اتصال آوایی کلمات (Connected Speech) */}
              {token.linksToNext ? (
                <Text style={styles.linkingSymbol}>‿</Text>
              ) : (
                ' '
              )}

              {/* نماد مکث طبیعی بین عبارات فکری */}
              {token.hasPauseAfter && idx < tokens.length - 1 ? (
                <Text style={styles.pauseSymbol}> / </Text>
              ) : null}
            </React.Fragment>
          );
        })}

        {/* نماد افت‌وخیز لحن در انتهای جمله */}
        <Text
          style={[
            styles.intonationBadge,
            analysis.intonation === 'rising' ? styles.risingBadge : styles.fallingBadge,
          ]}
        >
          {` ${analysis.intonationSymbol}`}
        </Text>
      </Text>

      {/* راهنمای بصری زیر جمله در حالت غیرفشرده */}
      {!compact && (
        <Text style={styles.legendLine}>
          <Text style={styles.legendLinkIcon}>‿</Text>
          {' اتصال صداها • پررنگ: تکیه • '}
          <Text style={styles.legendIntonationIcon}>{analysis.intonationSymbol}</Text>
          {analysis.intonation === 'rising' ? ' خیز لحن' : ' افت لحن'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'stretch',
    width: '100%',
  },
  dialogueText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 17,
    lineHeight: 28,
    textAlign: 'left',
    writingDirection: 'ltr',
    marginBottom: 8,
    color: '#181615',
  },
  dialogueTextCompact: {
    fontSize: 14.5,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 0,
  },
  baseWord: {
    borderRadius: 6,
  },
  // کلمات دارای استرس: پررنگ و برجسته
  stressedWord: {
    fontFamily: FONT_FAMILY.bold,
    color: '#181615',
  },
  // کلمات گرامری کم‌اهمیت‌تر: خوانا و یکدست
  unstressedWord: {
    fontFamily: FONT_FAMILY.medium,
    color: '#181615',
  },
  activeWord: {
    fontFamily: FONT_FAMILY.bold,
    borderRadius: 8,
  },
  punct: {
    color: '#181615',
    fontFamily: FONT_FAMILY.semiBold,
  },
  // علامت اتصال صوتی
  linkingSymbol: {
    color: '#FF4D15',
    fontWeight: '900',
    fontSize: 16,
  },
  // علامت مکث
  pauseSymbol: {
    color: '#8E877F',
    fontWeight: '700',
    fontSize: 15,
  },
  // فلش لحن صدا
  intonationBadge: {
    fontWeight: '900',
    fontSize: 17,
  },
  risingBadge: {
    color: '#0E7C5B',
  },
  fallingBadge: {
    color: '#FF4D15',
  },
  legendLine: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#6B6560',
    textAlign: 'right',
    marginTop: 2,
  },
  legendLinkIcon: {
    color: '#6B6560',
    fontWeight: '900',
    fontSize: 12,
  },
  legendIntonationIcon: {
    color: '#6B6560',
    fontWeight: '900',
    fontSize: 12,
  },
});

