import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Volume2 } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import { CEFR_LEVELS, type CefrLevel, type ListenTestItem } from '../../api/assessment';
import { AudioPlayer } from '../../components/AudioPlayer';
import { useLanguage } from '../../data/i18n';
import { FONT_FAMILY } from '../../theme/typography';

const MAX_PLAYS = 2;
const START_LEVEL: CefrLevel = 'A2';
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface Props {
  items: ListenTestItem[];
  onDone: (answers: { item_id: string; choice: number }[]) => void;
}

export const PlacementListeningScreen: React.FC<Props> = ({ items, onDone }) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const insets = useSafeAreaInsets();

  const byLevel = useMemo(() => {
    const m: Record<string, ListenTestItem[]> = {};
    for (const it of items) (m[it.cefr] ||= []).push(it);
    return m;
  }, [items]);
  const available = useMemo(() => CEFR_LEVELS.filter((l) => byLevel[l]?.length), [byLevel]);
  const firstLevel = available.includes(START_LEVEL) ? START_LEVEL : available[0];

  const [level, setLevel] = useState<CefrLevel>(firstLevel);
  const [index, setIndex] = useState(0);
  const [levelCorrect, setLevelCorrect] = useState(0);
  const [direction, setDirection] = useState<'up' | 'down' | null>(null);
  const [answers, setAnswers] = useState<{ item_id: string; choice: number }[]>([]);
  const [plays, setPlays] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [uri, setUri] = useState<string | null>(null);
  const [actionCommand, setActionCommand] = useState<'none' | 'play_original'>('none');
  const [actionNonce, setActionNonce] = useState(0);
  const [playback, setPlayback] = useState<'idle' | 'loading' | 'playing'>('idle');

  const levelItems = byLevel[level] || [];
  const current = levelItems[index];

  const play = useCallback(() => {
    if (!current || plays >= MAX_PLAYS) return;
    setPlays((n) => n + 1);
    setUri(absUrl(current.audio_url));
    setActionCommand('play_original');
    setActionNonce((n) => n + 1);
  }, [current, plays]);

  const handleStatus = useCallback((s: 'loading' | 'playing' | 'paused' | 'finished' | 'error' | 'no_audio') => {
    setPlayback(s === 'playing' ? 'playing' : s === 'loading' ? 'loading' : 'idle');
  }, []);

  const confirm = () => {
    if (!current || selected === null) return;
    const next = [...answers, { item_id: current.id, choice: selected }];
    const correct = levelCorrect + (selected === current.correct_index ? 1 : 0);
    setAnswers(next); setSelected(null); setPlays(0); setUri(null); setActionCommand('none');

    if (index + 1 < levelItems.length) {
      setIndex(index + 1); setLevelCorrect(correct); return;
    }
    const passed = correct / levelItems.length >= 2 / 3 - 1e-9;
    const pos = available.indexOf(level);
    let nextLevel: CefrLevel | null = null;
    if (passed && direction !== 'down' && pos + 1 < available.length) { nextLevel = available[pos + 1]; setDirection('up'); }
    else if (!passed && direction !== 'up' && pos > 0) { nextLevel = available[pos - 1]; setDirection('down'); }
    if (!nextLevel) { onDone(next); return; }
    setLevel(nextLevel); setIndex(0); setLevelCorrect(0);
  };

  if (!current) return null;
  const stepCur = available.indexOf(level) + 1;
  const stepTot = available.length;

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
      <AudioPlayer uri={uri} shouldPlay={false} actionCommand={actionCommand} actionNonce={actionNonce} onPlaybackStatusUpdate={handleStatus} />

      <View style={styles.header}>
        <View style={[styles.topRow, rr]}>
          <View style={styles.spacer} />
          <View style={[styles.segTrack, rr]}>
            <View style={[styles.seg, styles.segActive]} />
            <View style={[styles.seg, styles.segActive]} />
            <View style={styles.seg} />
          </View>
          <Text style={styles.counter}>{rtl ? `${toFa(stepCur)} از ${toFa(stepTot)}` : `${stepCur}/${stepTot}`}</Text>
        </View>
        <Text style={styles.kicker}>{rtl ? 'بخش ۲ از ۳ · شنیدن' : 'Part 2 of 3 · Listening'}</Text>
      </View>

      <View style={styles.body}>
        <View style={styles.card}>
          <TouchableOpacity
            style={[styles.playBtn, plays >= MAX_PLAYS && styles.playDisabled]}
            onPress={play}
            disabled={plays >= MAX_PLAYS || playback === 'loading'}
            activeOpacity={0.86}
          >
            <Volume2 size={28} color="#181615" strokeWidth={2.2} />
          </TouchableOpacity>
          <Text style={styles.prompt}>{current.prompt || t('placementV2ListenPrompt')}</Text>
          <Text style={styles.playHint}>
            {playback === 'playing'
              ? t('placementV2Playing')
              : rtl
                ? `برای شنیدن بزن (${toFa(MAX_PLAYS - plays)} بار باقی مانده)`
                : `Tap to listen (${MAX_PLAYS - plays} left)`}
          </Text>
        </View>

        <View style={styles.options}>
          {current.options.map((opt, i) => {
            const active = selected === i;
            return (
              <TouchableOpacity
                key={i}
                style={[styles.optRow, active && styles.optActive, rr]}
                onPress={() => setSelected(i)}
                disabled={plays === 0}
                activeOpacity={0.82}
              >
                <View style={[styles.letterBox, active && styles.letterActive]}>
                  <Text style={[styles.letterText, active && styles.letterTextActive]}>{String.fromCharCode(65 + i)}</Text>
                </View>
                <Text style={[styles.optText, ta, plays === 0 && styles.dimmed]}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <TouchableOpacity
        style={[styles.confirmBtn, selected === null && styles.confirmDisabled]}
        onPress={confirm}
        disabled={selected === null}
        activeOpacity={0.86}
      >
        <Text style={[styles.confirmText, selected === null && styles.confirmTextDisabled]}>
          {t('placementConfirmNextBtn')}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 18, justifyContent: 'space-between' },
  header: { gap: 10, alignItems: 'center' },
  topRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10 },
  spacer: { width: 34 },
  segTrack: { flex: 1, flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 999, backgroundColor: '#EAE5DC' },
  segActive: { backgroundColor: '#F24E1E' },
  counter: { minWidth: 38, fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560', textAlign: 'center' },
  kicker: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#B8320A' },
  body: { gap: 18 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', paddingVertical: 26, paddingHorizontal: 20, alignItems: 'center', gap: 10 },
  playBtn: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  playDisabled: { backgroundColor: '#E5DFD6' },
  prompt: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615', textAlign: 'center' },
  playHint: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  options: { gap: 10 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1.5, borderColor: '#EFECE6', padding: 14 },
  optActive: { borderColor: '#F24E1E', backgroundColor: '#FFF8F5' },
  letterBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  letterActive: { backgroundColor: '#FCEEE8' },
  letterText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#3F3B37' },
  letterTextActive: { color: '#B8320A' },
  optText: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615' },
  dimmed: { opacity: 0.45 },
  confirmBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  confirmDisabled: { backgroundColor: '#EFECE6' },
  confirmText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  confirmTextDisabled: { color: '#6B6560' },
});
