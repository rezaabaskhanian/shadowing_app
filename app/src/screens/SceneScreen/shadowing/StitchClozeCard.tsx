import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BookmarkPlus, Check, Ear, Headphones, Mic, RotateCcw, Volume2, XCircle } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import type { WordScore } from '../../../api/shadowing';
import type { MaskedToken } from './clozeMask';
import { StitchWordFeedback } from './StitchWordFeedback';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface StitchClozeCardProps {
  rtl: boolean; tokens: MaskedToken[]; fullText: string; translation?: string;
  showMeaning: boolean; recording?: boolean;
  evalState: 'idle' | 'scoring' | 'done' | 'error'; evalError?: string | null; resultFeedback: 'none' | 'pass' | 'fail';
  words?: WordScore[]; isEstimated?: boolean; pronunciationScore?: number; fluencyScore?: number;
  playbackRate: number; hasRecording: boolean;
  onInspectWord?: () => void; onToggleSpeed: () => void; onPlayMyRecording: () => void;
  onListenAgain: () => void; onRetry: () => void; onNext: () => void;
}

export const StitchClozeCard: React.FC<StitchClozeCardProps> = ({
  rtl, tokens, fullText, translation, showMeaning, recording = false,
  evalState, resultFeedback, words, isEstimated, pronunciationScore,
  fluencyScore, playbackRate, hasRecording,
  onInspectWord, onToggleSpeed, onPlayMyRecording, onListenAgain, onRetry, onNext,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const hasWordFeedback = resultFeedback !== 'none' && !isEstimated && Array.isArray(words) && words.length > 0;
  const scoreTag = !isEstimated && typeof pronunciationScore === 'number'
    ? (rtl ? `${toFa(Math.round(pronunciationScore))}٪` : `${Math.round(pronunciationScore)}%`)
    : '';
  const speedLabel = `${Number(playbackRate.toFixed(2))}x`;

  return (
    <View style={styles.wrap}>
      <View style={[styles.topRow, rr]}>
        <View style={[styles.statusPill, recording && styles.recPill, rr]}>
          {recording ? <Ear size={13} color="#DC2626" /> : <Mic size={13} color="#B8320A" strokeWidth={2.2} />}
          <Text style={[styles.statusText, recording && styles.recText]}>
            {recording ? (rtl ? 'در حال ضبط...' : 'Recording...') : (rtl ? 'جمله را کامل بگو' : 'Say the full sentence')}
          </Text>
        </View>
        <TouchableOpacity style={styles.speedPill} onPress={() => { onInspectWord?.(); onToggleSpeed(); }} activeOpacity={0.8}>
          <Text style={styles.speedText}>{speedLabel}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, resultFeedback === 'pass' && styles.cardPass, resultFeedback === 'fail' && styles.cardFail]}>
        {evalState === 'scoring' && (
          <View style={styles.badgePill}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.statusText}>{rtl ? 'در حال بررسی...' : 'Checking...'}</Text>
          </View>
        )}
        {evalState === 'error' && resultFeedback === 'none' && (
          <View style={[styles.badgePill, styles.pillFail]}>
            <XCircle size={14} color="#DC2626" />
            <Text style={styles.recText}>{rtl ? 'خطا در بررسی صدا — دوباره ضبط کن' : 'Could not score — try again'}</Text>
          </View>
        )}
        {resultFeedback === 'pass' && (
          <View style={[styles.badgePill, styles.pillPass]}>
            <Check size={14} color="#0E7C5B" strokeWidth={2.8} />
            <Text style={styles.passText}>{rtl ? (scoreTag ? `عالی! · ${scoreTag}` : 'عالی!') : (scoreTag ? `Great! · ${scoreTag}` : 'Great!')}</Text>
          </View>
        )}
        {resultFeedback === 'fail' && (
          <View style={[styles.badgePill, styles.pillFail]}>
            <XCircle size={14} color="#DC2626" />
            <BookmarkPlus size={13} color="#DC2626" />
            <Text style={styles.recText}>{rtl ? (scoreTag ? `${scoreTag} · رفت به لایتنر` : 'رفت به لایتنر') : (scoreTag ? `${scoreTag} · Saved` : 'Saved')}</Text>
          </View>
        )}

        {resultFeedback !== 'none' ? (
          hasWordFeedback ? (
            <StitchWordFeedback words={words} rtl={rtl} fluencyScore={fluencyScore} onInspectWord={onInspectWord} />
          ) : (
            <Text style={[styles.wordText, styles.centerText, resultFeedback === 'pass' ? styles.passText : styles.recText]}>{fullText}</Text>
          )
        ) : (
          <View style={styles.wordsFlow}>
            {tokens.map((tok, i) =>
              tok.hidden ? (
                <View key={i} style={styles.blankWrap}>
                  <View style={[styles.blankSlot, { width: Math.min(96, Math.max(54, tok.cleanLen * 13)) }]}>
                    <Text style={styles.dotsText}>••••</Text>
                  </View>
                  {!!tok.punct && <Text style={styles.wordText}>{tok.punct}</Text>}
                </View>
              ) : (
                <Text key={i} style={styles.wordText}>{tok.word}{tok.punct}</Text>
              )
            )}
          </View>
        )}

        {showMeaning && !!translation && <Text style={[styles.meaningText, rtl && styles.textRight]}>{translation}</Text>}

        {resultFeedback === 'fail' && (
          <View style={[styles.retryRow, rr]}>
            <TouchableOpacity style={[styles.retryBtn, rr]} onPress={onRetry} activeOpacity={0.84}>
              <RotateCcw size={14} color="#B8320A" />
              <Text style={styles.statusText}>{rtl ? 'تکرار دوباره' : 'Retry'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.nextBtn} onPress={onNext} activeOpacity={0.84}>
              <Text style={styles.speedText}>{rtl ? 'بعدی' : 'Next'}</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.cardFooter, rr]}>
          <View style={[styles.footerPills, rr]}>
            <TouchableOpacity style={[styles.playPill, rr]} onPress={onListenAgain} activeOpacity={0.8}>
              <Volume2 size={15} color="#181615" strokeWidth={2.2} />
              <Text style={styles.playPillText}>{rtl ? 'پخش صوت' : 'Play'}</Text>
            </TouchableOpacity>
            {hasRecording && resultFeedback !== 'none' && (
              <TouchableOpacity style={[styles.playPill, rr]} onPress={() => { onInspectWord?.(); onPlayMyRecording(); }} activeOpacity={0.8}>
                <Headphones size={14} color="#181615" />
                <Text style={styles.playPillText}>{rtl ? 'صدای من' : 'My voice'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  centerText: { textAlign: 'center' },
  wrap: { gap: 12, width: '100%' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  recPill: { backgroundColor: '#FEE2E2' },
  statusText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  recText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#DC2626' },
  passText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#0E7C5B' },
  speedPill: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  speedText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#181615' },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 20, gap: 16,
    shadowColor: '#181615', shadowOpacity: 0.03, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  cardPass: { borderColor: '#BBF7D0' },
  cardFail: { borderColor: '#FECACA' },
  badgePill: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F2EFEA', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  pillPass: { backgroundColor: '#E7F0EE' },
  pillFail: { backgroundColor: '#FEE2E2' },
  wordsFlow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 8, rowGap: 12, direction: 'ltr' },
  wordText: { fontFamily: FONT_FAMILY.bold, fontSize: 23, lineHeight: 35, color: '#181615' },
  blankWrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  blankSlot: { height: 34, borderRadius: 8, backgroundColor: '#F2EFEA', borderBottomWidth: 2, borderBottomColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  dotsText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#78716C', letterSpacing: 1 },
  meaningText: { fontFamily: FONT_FAMILY.regular, fontSize: 14, lineHeight: 22, color: '#57534E' },
  retryRow: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  retryBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  nextBtn: { backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4, gap: 8 },
  footerPills: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  playPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F2EFEA', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 },
  playPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#181615' },
});
