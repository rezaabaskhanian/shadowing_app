import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookmarkPlus, Check } from 'lucide-react-native';

import { addWord } from '../../api/leitner';
import { countSpokenWords } from '../../data/spokenVolume';
import { FONT_FAMILY } from '../../theme/typography';

export interface SummaryMessageItem {
  role: 'user' | 'assistant';
  text: string;
  grammarCorrection?: string;
  grammarExplanation?: string;
}

interface ConversationSummaryCardProps {
  messages: SummaryMessageItem[];
  rtl: boolean;
  canRetry: boolean;
  retryLabel: string;
  doneLabel: string;
  onRetry?: () => void;
  onDone: () => void;
  extraSlot?: React.ReactNode;
}

const toFa = (n: number | string) =>
  String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const ConversationSummaryCard: React.FC<ConversationSummaryCardProps> = ({
  messages, rtl, canRetry, retryLabel, doneLabel, onRetry, onDone, extraSlot,
}) => {
  const [savedText, setSavedText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const rr = rtl ? styles.rowReverse : undefined;

  const summary = useMemo(() => {
    const userMsgs = messages.filter((m) => m.role === 'user' && m.text.trim().length > 0);
    const wordCount = userMsgs.reduce((acc, m) => acc + countSpokenWords(m.text), 0);
    const cleanMsgs = userMsgs.filter(
      (m) =>
        !m.grammarCorrection ||
        m.grammarCorrection.trim().toLowerCase() === m.text.trim().toLowerCase()
    );
    const bestClean = [...cleanMsgs].sort(
      (a, b) => countSpokenWords(b.text) - countSpokenWords(a.text)
    )[0];
    const mainFix = userMsgs.find(
      (m) =>
        !!m.grammarCorrection &&
        m.grammarCorrection.trim().length > 0 &&
        m.grammarCorrection.trim().toLowerCase() !== m.text.trim().toLowerCase()
    );
    return { sentenceCount: userMsgs.length, wordCount, cleanCount: cleanMsgs.length, bestClean, mainFix };
  }, [messages]);

  const handleSave = async (sentence: string, meaning: string) => {
    if (saving || savedText === sentence) return;
    setSaving(true);
    try {
      await addWord(sentence, meaning);
      setSavedText(sentence);
    } catch {
      // silent failure keeps report usable
    } finally {
      setSaving(false);
    }
  };

  const countBadge = rtl
    ? `${toFa(summary.sentenceCount)} جمله · ${toFa(summary.wordCount)} کلمه`
    : `${summary.sentenceCount} lines · ${summary.wordCount} words`;

  const saveTarget = summary.mainFix?.grammarCorrection?.trim() || summary.bestClean?.text?.trim() || '';
  const saveMeaning =
    summary.mainFix?.grammarExplanation?.trim() ||
    (rtl ? 'جمله برتر مکالمه AI' : 'Top line from AI chat');

  return (
    <View style={styles.card}>
      <View style={[styles.headerRow, rr]}>
        <Text style={styles.title}>{rtl ? 'کارنامه مکالمه' : 'Conversation Summary'}</Text>
        <View style={styles.countPill}>
          <Text style={styles.countText}>{countBadge}</Text>
        </View>
      </View>

      <View style={styles.strengthBox}>
        <View style={[styles.strengthHeader, rr]}>
          <Check size={15} color="#059669" strokeWidth={2.6} />
          <Text style={styles.strengthTitle}>
            {summary.cleanCount > 0
              ? rtl
                ? `${toFa(summary.cleanCount)} جمله روان و بدون خطای مهم`
                : `${summary.cleanCount} clear sentences with no major errors`
              : rtl
                ? 'تمام نوبت‌های مکالمه را کامل گفتی'
                : 'You completed every speaking turn'}
          </Text>
        </View>
        {!!summary.bestClean && (
          <Text style={styles.quoteEn} numberOfLines={2}>
            {summary.bestClean.text}
          </Text>
        )}
      </View>

      <View style={styles.tipBox}>
        {summary.mainFix ? (
          <>
            <Text style={[styles.tipLabel, rtl && styles.textRight]}>
              {rtl ? 'مهم‌ترین اصلاح و نسخه طبیعی‌تر' : 'Key correction'}
            </Text>
            <Text style={styles.originalEn} numberOfLines={2}>
              {summary.mainFix.text}
            </Text>
            <Text style={styles.correctedEn} numberOfLines={2}>
              {summary.mainFix.grammarCorrection}
            </Text>
            {!!summary.mainFix.grammarExplanation && (
              <Text style={[styles.explanationFa, rtl && styles.textRight]}>
                {summary.mainFix.grammarExplanation}
              </Text>
            )}
          </>
        ) : (
          <Text style={[styles.noErrorText, rtl && styles.textRight]}>
            {rtl ? 'بدون خطای گرامری مهم!' : 'No major grammar errors!'}
          </Text>
        )}

        {!!saveTarget && (
          <TouchableOpacity
            style={[styles.saveBtn, savedText === saveTarget && styles.saveBtnDone, rr]}
            onPress={() => handleSave(saveTarget, saveMeaning)}
            activeOpacity={0.82}
          >
            {savedText === saveTarget ? (
              <Check size={14} color="#059669" strokeWidth={2.5} />
            ) : (
              <BookmarkPlus size={14} color="#C2410C" />
            )}
            <Text style={[styles.saveText, savedText === saveTarget && styles.saveTextDone]}>
              {savedText === saveTarget
                ? (rtl ? 'ذخیره شد' : 'Saved')
                : summary.mainFix
                  ? (rtl ? 'ذخیره اصلاح در لایتنر' : 'Save correction')
                  : (rtl ? 'ذخیره جمله برتر در لایتنر' : 'Save top sentence')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {extraSlot}

      <View style={styles.actions}>
        {canRetry && onRetry && (
          <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.85}>
            <Text style={styles.retryText}>{retryLabel}</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.doneBtn} onPress={onDone} activeOpacity={0.88}>
          <Text style={styles.doneText}>{doneLabel}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 16, margin: 14, gap: 11 },
  rowReverse: { flexDirection: 'row-reverse' }, textRight: { textAlign: 'right' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 16.5, color: '#181615' },
  countPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#FFF1EC' },
  countText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#C2410C' },
  strengthBox: { backgroundColor: '#ECFDF5', borderRadius: 14, padding: 12, gap: 5 },
  strengthHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  strengthTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#065F46', flex: 1 },
  quoteEn: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#047857', writingDirection: 'ltr', textAlign: 'left' },
  tipBox: { backgroundColor: '#FAF8F5', borderRadius: 14, borderWidth: 1, borderColor: '#EFECE6', padding: 12, gap: 5 },
  tipLabel: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#78716C' },
  originalEn: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#78716C', textDecorationLine: 'line-through', writingDirection: 'ltr', textAlign: 'left' },
  correctedEn: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  explanationFa: { fontFamily: FONT_FAMILY.regular, fontSize: 12, lineHeight: 19, color: '#57534E' },
  noErrorText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#059669' },
  saveBtn: { marginTop: 4, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, backgroundColor: '#FFF1EC' },
  saveBtnDone: { backgroundColor: '#DCFCE7' },
  saveText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#C2410C' },
  saveTextDone: { color: '#059669' },
  actions: { gap: 8, marginTop: 2 },
  retryBtn: { minHeight: 44, borderRadius: 999, backgroundColor: '#F4F1EC', alignItems: 'center', justifyContent: 'center' },
  retryText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#181615' },
  doneBtn: { height: 50, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  doneText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
});
