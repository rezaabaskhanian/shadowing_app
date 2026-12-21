import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, X } from 'lucide-react-native';

import type { VerbSpeakResult } from '../../api/verbs';
import { FONT_FAMILY } from '../../theme/typography';

export type VerbSpeakPhase = 'idle' | 'recording' | 'checking' | 'result' | 'error' | 'no_subscription' | 'quota';

interface VerbSpeakResultCardProps {
  phase: VerbSpeakPhase;
  result: VerbSpeakResult | null;
  rtl: boolean;
  t: (k: string) => string;
  onOpenPaywall: () => void;
  onOpenTopup: () => void;
}

const CheckChip: React.FC<{ ok: boolean; label: string; rtl: boolean }> = ({ ok, label, rtl }) => (
  <View style={[styles.chip, ok ? styles.chipOk : styles.chipFail, rtl && styles.rowReverse]}>
    {ok ? <Check size={12} color="#0E7C5B" strokeWidth={2.6} /> : <X size={12} color="#A5364A" strokeWidth={2.6} />}
    <Text style={[styles.chipText, { color: ok ? '#0E7C5B' : '#A5364A' }]}>{label}</Text>
  </View>
);

export const VerbSpeakResultCard: React.FC<VerbSpeakResultCardProps> = ({
  phase,
  result,
  rtl,
  t,
  onOpenPaywall,
  onOpenTopup,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  if (phase === 'idle' || phase === 'recording') {
    return (
      <View style={styles.dashedBox}>
        <Text style={styles.placeholderText}>
          {phase === 'recording'
            ? rtl ? 'در حال گوش دادن به جمله شما...' : 'Listening to your sentence...'
            : rtl ? 'پاسخ انگلیسی شما اینجا نمایش داده می‌شود' : 'Your English answer will appear here'}
        </Text>
      </View>
    );
  }

  if (phase === 'checking') {
    return (
      <View style={styles.dashedBox}>
        <ActivityIndicator color="#FF440A" />
        <Text style={styles.placeholderText}>{rtl ? 'در حال بررسی جمله...' : 'Checking your sentence...'}</Text>
      </View>
    );
  }

  if (phase === 'error') {
    return (
      <View style={styles.resultCard}>
        <Text style={[styles.errorText, ta]}>
          {rtl ? 'بررسی صدا انجام نشد؛ دوباره تلاش کن.' : 'Could not check your audio. Please try again.'}
        </Text>
      </View>
    );
  }

  if (phase === 'no_subscription' || phase === 'quota') {
    const isQuota = phase === 'quota';
    return (
      <View style={styles.resultCard}>
        <Text style={[styles.blockedText, ta]}>
          {isQuota ? t('verbSpeakQuotaReached') : t('verbSpeakSubscriptionOnly')}
        </Text>
        <TouchableOpacity style={styles.blockedBtn} onPress={isQuota ? onOpenTopup : onOpenPaywall} activeOpacity={0.86}>
          <Text style={styles.blockedBtnText}>{isQuota ? t('tokenTopupTitle') : t('aiConversationSubscribeBtn')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!result) return null;

  return (
    <View style={[styles.resultCard, result.passed ? styles.resultPass : styles.resultRetry]}>
      {!!result.transcript && (
        <Text style={styles.transcript}>“{result.transcript}”</Text>
      )}
      <View style={[styles.chipsRow, rr]}>
        <CheckChip ok={result.used_verb} label={rtl ? 'کاربرد فعل' : 'Verb'} rtl={rtl} />
        <CheckChip ok={result.correct_meaning} label={rtl ? 'معنا' : 'Meaning'} rtl={rtl} />
        <CheckChip ok={result.grammatical} label={rtl ? 'گرامر' : 'Grammar'} rtl={rtl} />
      </View>
      {!!result.feedback_fa && <Text style={[styles.feedbackText, ta]}>{result.feedback_fa}</Text>}
      {!!result.better_sentence && (
        <View style={styles.betterBox}>
          <Text style={[styles.betterLabel, ta]}>{rtl ? 'نسخه طبیعی‌تر:' : 'More natural:'}</Text>
          <Text style={styles.betterSentence}>{result.better_sentence}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  dashedBox: {
    minHeight: 112, borderRadius: 22, borderWidth: 1, borderStyle: 'dashed', borderColor: '#DED8CE',
    backgroundColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20, gap: 10,
  },
  placeholderText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560', textAlign: 'center' },
  resultCard: {
    borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6', backgroundColor: '#FFFFFF', padding: 18, gap: 12,
  },
  resultPass: { borderColor: '#B8DDD1' },
  resultRetry: { borderColor: '#EACAD2' },
  transcript: { fontFamily: FONT_FAMILY.bold, fontSize: 17, lineHeight: 25, color: '#181615', textAlign: 'center', writingDirection: 'ltr' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  chipOk: { backgroundColor: '#E7F0EE' },
  chipFail: { backgroundColor: '#F6E8EC' },
  chipText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5 },
  feedbackText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 21, color: '#3F3B37' },
  betterBox: { backgroundColor: '#FAF8F5', borderRadius: 14, padding: 12, gap: 3 },
  betterLabel: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#78716C' },
  betterSentence: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, lineHeight: 21, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#A5364A', textAlign: 'center' },
  blockedText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, lineHeight: 22, color: '#3F3B37', textAlign: 'center' },
  blockedBtn: { height: 46, borderRadius: 999, backgroundColor: '#FF440A', alignItems: 'center', justifyContent: 'center' },
  blockedBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615' },
});

