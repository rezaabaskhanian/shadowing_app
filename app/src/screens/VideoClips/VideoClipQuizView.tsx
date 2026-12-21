import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, CircleCheck, CircleX, Mic, RotateCcw } from 'lucide-react-native';

import type { VideoClipQuestion } from '../../api/videoClips';
import { ProgressRing } from '../../components/ProgressRing';
import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { OPTION_LETTERS_EN, OPTION_LETTERS_FA } from './videoClipHelpers';

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface VideoClipQuizViewProps {
  question?: VideoClipQuestion;
  chosen: number | null;
  selected: number | null;
  correctCount: number;
  quizTotal: number;
  rtl: boolean;
  onSelect: (idx: number) => void;
}

export const VideoClipQuizView: React.FC<VideoClipQuizViewProps> = ({
  question,
  chosen,
  selected,
  correctCount,
  quizTotal,
  rtl,
  onSelect,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const letters = rtl ? OPTION_LETTERS_FA : OPTION_LETTERS_EN;

  if (!question) {
    const pct = quizTotal ? Math.round((correctCount / quizTotal) * 100) : 0;
    return (
      <View style={styles.doneCard}>
        <ProgressRing percent={pct} size={124} strokeWidth={10} trackColor="#FCEEE8">
          <Text style={styles.ringBig}>{`${toFa(correctCount)} / ${toFa(quizTotal)}`}</Text>
          <Text style={styles.ringSub}>{rtl ? 'پاسخ درست' : 'Correct'}</Text>
        </ProgressRing>
        <Text style={styles.doneTitle}>
          {correctCount === quizTotal ? (rtl ? 'عالی! همه درست بود' : 'Perfect score!') : rtl ? 'سؤال‌ها تمام شد' : 'Quiz done'}
        </Text>
        <Text style={styles.doneSub}>{rtl ? `دقت: ${toFa(pct)}٪` : `Accuracy: ${pct}%`}</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.qCard}>
        <Text style={[styles.qBadge, ta]}>{rtl ? 'درک مطلب' : 'Comprehension'}</Text>
        <Text style={[styles.qText, ta]}>{question.question_fa}</Text>
      </View>

      {question.options.map((opt, i) => {
        const revealed = chosen !== null;
        const isAnswer = i === question.answer_index;
        const active = revealed ? i === chosen || isAnswer : i === selected;
        return (
          <TouchableOpacity
            key={i}
            style={[
              styles.opt,
              rr,
              active && styles.optActive,
              revealed && isAnswer && styles.optRight,
              revealed && i === chosen && !isAnswer && styles.optWrong,
            ]}
            onPress={() => onSelect(i)}
            disabled={revealed}
            activeOpacity={0.82}
          >
            <View style={[styles.letter, active && styles.letterActive]}>
              <Text style={[styles.letterText, active && styles.letterTextActive]}>{letters[i] ?? i + 1}</Text>
            </View>
            <Text style={[styles.optText, ta]}>{opt}</Text>
            {revealed && isAnswer ? (
              <CircleCheck size={20} color="#0E7C5B" />
            ) : revealed && i === chosen ? (
              <CircleX size={20} color="#DC2626" />
            ) : (
              <View style={[styles.radio, i === selected && styles.radioOn]} />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

interface VideoClipQuizFooterProps {
  hasQuestion: boolean;
  chosen: number | null;
  selected: number | null;
  bottomInset: number;
  rtl: boolean;
  onCheckOrNext: () => void;
  onSkip: () => void;
  onToPick: () => void;
  onWatchAgain: () => void;
}

export const VideoClipQuizFooter: React.FC<VideoClipQuizFooterProps> = ({
  hasQuestion, chosen, selected, bottomInset, rtl, onCheckOrNext, onSkip, onToPick, onWatchAgain,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const pad = { paddingBottom: Math.max(bottomInset, 14) + 8 };

  if (!hasQuestion) {
    return (
      <View style={[styles.footer, pad]}>
        <TouchableOpacity style={[styles.primaryBtn, rr]} onPress={onToPick} activeOpacity={0.86}>
          <Mic size={18} color="#FFFFFF" />
          <Text style={styles.primaryText}>{rtl ? 'انتخاب نقش و صحبت' : 'Pick a role & speak'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.secondaryBtn, rr]} onPress={onWatchAgain} activeOpacity={0.82}>
          <RotateCcw size={16} color="#181615" />
          <Text style={styles.secondaryText}>{rtl ? 'تماشای دوباره' : 'Watch again'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.footer, pad]}>
      <TouchableOpacity
        style={[styles.primaryBtn, rr, chosen === null && selected === null && styles.disabled]}
        disabled={chosen === null && selected === null}
        onPress={onCheckOrNext}
        activeOpacity={0.86}
      >
        <Text style={styles.primaryText}>{chosen === null ? (rtl ? 'بررسی پاسخ' : 'Check') : rtl ? 'بعدی' : 'Next'}</Text>
        <ArrowLeft size={17} color="#FFFFFF" />
      </TouchableOpacity>
      {chosen === null && (
        <TouchableOpacity onPress={onSkip} hitSlop={8}>
          <Text style={styles.skipText}>{rtl ? 'رد کردن سؤال' : 'Skip question'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { gap: 12, paddingTop: 10 },
  qCard: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6', padding: 18, gap: 8 },
  qBadge: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  qText: { fontFamily: FONT_FAMILY.bold, fontSize: 17, lineHeight: 27, color: '#181615' },
  opt: {
    flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF',
    borderRadius: 18, borderWidth: 1.5, borderColor: '#EFECE6', padding: 14,
  },
  optActive: { borderColor: COLORS.primary, backgroundColor: '#FFF7F4' },
  optRight: { borderColor: '#0E7C5B', backgroundColor: '#F0F9F5' },
  optWrong: { borderColor: '#DC2626', backgroundColor: '#FEF2F2' },
  letter: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  letterActive: { backgroundColor: '#FCEEE8' },
  letterText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#3F3B37' },
  letterTextActive: { color: '#B8320A' },
  optText: { flex: 1, fontFamily: FONT_FAMILY.semiBold, fontSize: 14.5, color: '#181615' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.8, borderColor: '#CFC9BF' },
  radioOn: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  doneCard: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 28, alignItems: 'center', gap: 12, marginTop: 18 },
  ringBig: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615' },
  ringSub: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#6B6560' },
  doneTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: '#181615' },
  doneSub: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#0E7C5B' },
  footer: { backgroundColor: '#FAF8F5', paddingHorizontal: 18, paddingTop: 12, gap: 10 },
  primaryBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  secondaryBtn: { height: 48, borderRadius: 999, backgroundColor: '#F2EFEA', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615' },
  skipText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560', textAlign: 'center', paddingVertical: 4 },
  disabled: { opacity: 0.45 },
});

