import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Lock } from 'lucide-react-native';

import {
  extractKeywordsHint,
  type DiaryMode,
} from '../../services/videoDiaryStorage';
import { FONT_FAMILY } from '../../theme/typography';

export type ScrollSpeed = 0.75 | 1 | 1.35;

interface TeleprompterOverlayProps {
  lines: string[];
  mode: DiaryMode;
  isRecording: boolean;
  speed: ScrollSpeed;
  rtl: boolean;
}

export const TeleprompterOverlay: React.FC<TeleprompterOverlayProps> = ({
  lines,
  mode,
  isRecording,
  speed,
  rtl,
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const offsetRef = useRef(0);
  const maxScrollRef = useRef(0);

  useEffect(() => {
    if (!isRecording) {
      offsetRef.current = 0;
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      return;
    }

    offsetRef.current = 0;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const stepPx = 1.15 * speed;

    const timer = setInterval(() => {
      if (maxScrollRef.current <= 0) return;
      const next = offsetRef.current + stepPx;
      if (next <= maxScrollRef.current + 12) {
        offsetRef.current = next;
        scrollRef.current?.scrollTo({ y: next, animated: false });
      }
    }, 50);

    return () => clearInterval(timer);
  }, [isRecording, speed]);

  const displayedLines = lines.map((line) =>
    mode === 'keywords' ? extractKeywordsHint(line) : line
  );

  return (
    <View style={styles.card}>
      <View style={[styles.headerRow, rtl && styles.rowReverse]}>
        <Text style={styles.modeTag}>
          {mode === 'full'
            ? rtl
              ? 'راهنمای متن کامل'
              : 'Full script'
            : rtl
              ? 'حالت کلیدواژه'
              : 'Keyword recall'}
        </Text>
        <View style={[styles.lensHintWrap, rtl && styles.rowReverse]}>
          <Text style={styles.lensHint}>
            {rtl ? 'به لنز بالا نگاه کن' : 'Look at the lens'}
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(_w, h) => {
          maxScrollRef.current = Math.max(0, h - 146);
        }}
      >
        {displayedLines.map((text, idx) => (
          <Text key={`${idx}-${text.slice(0, 8)}`} style={styles.lineText}>
            {text}
          </Text>
        ))}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {!isRecording && (
        <View style={[styles.privacyRow, rtl && styles.rowReverse]}>
          <Lock size={12} color="#86EFAC" />
          <Text style={styles.privacyText}>
            {rtl
              ? 'ویدیو فقط روی گوشی خودت ذخیره می‌شود'
              : 'Video is saved locally on your phone only'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  card: {
    marginHorizontal: 14,
    marginTop: 8,
    backgroundColor: 'rgba(24, 22, 21, 0.74)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    maxHeight: 224,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modeTag: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#FDBA74',
  },
  lensHintWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lensHint: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: 'rgba(255,255,255,0.68)',
  },
  scroll: {
    maxHeight: 146,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 8,
  },
  lineText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 19,
    lineHeight: 28,
    color: '#FFFFFF',
    textAlign: 'left',
  },
  bottomSpacer: {
    height: 36,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  privacyText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#BBF7D0',
  },
});

