import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookOpen, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

type SubtitleMode = 'en' | 'fa' | 'off';

interface VideoClipWatchViewProps {
  speaker?: string;
  enText?: string;
  faText?: string;
  subtitleMode: SubtitleMode;
  summary?: string;
  quizCount: number;
  rtl: boolean;
  onChangeSubtitle: (mode: SubtitleMode) => void;
  onOpenQuiz: () => void;
}

export const VideoClipWatchView: React.FC<VideoClipWatchViewProps> = ({
  speaker,
  enText,
  faText,
  subtitleMode,
  summary,
  quizCount,
  rtl,
  onChangeSubtitle,
  onOpenQuiz,
}) => {
  const [summaryOpen, setSummaryOpen] = useState(false);
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  const hasSub = subtitleMode !== 'off' && (subtitleMode === 'en' ? Boolean(enText) : Boolean(faText || enText));

  return (
    <View style={styles.wrap}>
      <View style={styles.lineCard}>
        <View style={[styles.lineTop, rr]}>
          <Text style={styles.lineLabel}>{rtl ? 'جمله‌ی جاری' : 'Current line'}</Text>
          {!!speaker && <Text style={styles.speaker}>{speaker}</Text>}
        </View>
        {hasSub ? (
          subtitleMode === 'en' ? (
            <Text style={styles.enText}>{enText}</Text>
          ) : (
            <Text style={[styles.faText, ta]}>{faText || enText}</Text>
          )
        ) : (
          <Text style={[styles.muted, ta]}>
            {subtitleMode === 'off'
              ? rtl
                ? 'زیرنویس مخفی است'
                : 'Subtitles are hidden'
              : rtl
                ? 'برای دیدن جمله، ویدیو را پخش کنید'
                : 'Play the video to see subtitles'}
          </Text>
        )}
      </View>

      <View style={styles.segment}>
        {(['off', 'fa', 'en'] as SubtitleMode[]).map((mode) => {
          const active = subtitleMode === mode;
          const label =
            mode === 'en'
              ? rtl
                ? 'انگلیسی'
                : 'English'
              : mode === 'fa'
                ? rtl
                  ? 'فارسی'
                  : 'Persian'
                : rtl
                  ? 'بدون زیرنویس'
                  : 'Off';
          return (
            <TouchableOpacity
              key={mode}
              style={[styles.segBtn, active && styles.segActive]}
              onPress={() => onChangeSubtitle(mode)}
              activeOpacity={0.82}
            >
              <Text style={[styles.segText, active && styles.segTextActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.rowsWrap}>
        {quizCount > 0 && (
          <TouchableOpacity style={[styles.row, rr]} onPress={onOpenQuiz} activeOpacity={0.76}>
            <View style={[styles.rowLeft, rr]}>
              <HelpCircle size={18} color="#3F3B37" strokeWidth={1.9} />
              <Text style={styles.rowTitle}>
                {rtl ? 'سؤال‌های درک مطلب (اختیاری)' : 'Comprehension quiz (optional)'}
              </Text>
            </View>
            <Chevron size={17} color="#78716C" />
          </TouchableOpacity>
        )}

        {!!summary && (
          <>
            <TouchableOpacity
              style={[styles.row, quizCount > 0 && styles.hairline, rr]}
              onPress={() => setSummaryOpen((v) => !v)}
              activeOpacity={0.76}
            >
              <View style={[styles.rowLeft, rr]}>
                <BookOpen size={18} color="#3F3B37" strokeWidth={1.9} />
                <Text style={styles.rowTitle}>
                  {rtl ? 'خلاصه و لغات این قسمت' : 'Summary & vocabulary'}
                </Text>
              </View>
              <Chevron size={17} color="#78716C" />
            </TouchableOpacity>
            {summaryOpen && <Text style={[styles.summaryBody, ta]}>{summary}</Text>}
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { gap: 14, paddingTop: 4 },
  lineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 18,
    minHeight: 112,
    gap: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  lineTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lineLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  speaker: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#B8320A', writingDirection: 'ltr' },
  enText: { fontFamily: FONT_FAMILY.bold, fontSize: 20, lineHeight: 30, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  faText: { fontFamily: FONT_FAMILY.bold, fontSize: 17, lineHeight: 27, color: '#181615' },
  muted: { fontFamily: FONT_FAMILY.regular, fontSize: 14, color: '#8A837C' },
  segment: { flexDirection: 'row', backgroundColor: '#ECE8E1', borderRadius: 999, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: '#FFFFFF' },
  segText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#57534E' },
  segTextActive: { fontFamily: FONT_FAMILY.bold, color: '#181615' },
  rowsWrap: { marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15 },
  hairline: { borderTopWidth: 1, borderTopColor: '#ECE7DF' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14.5, color: '#181615' },
  summaryBody: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#57534E', paddingBottom: 14 },
});

