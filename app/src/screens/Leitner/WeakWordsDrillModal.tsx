import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CheckCircle2, ChevronRight, Mic, RotateCcw, Square, Volume2, X } from 'lucide-react-native';

import { AnimatedProgressFill } from '../../components/AnimatedProgressFill';
import { AudioPlayer } from '../../components/AudioPlayer';
import { ListeningWaveStrip, MicPulseRing } from '../../components/ListeningPulse';
import { evaluateRecording } from '../../api/shadowing';
import { recordSpokenUtterance } from '../../data/spokenVolume';
import { recordWeakWordDrillResult, type WeakWordEntry } from '../../data/weakWords';
import { ensureMicPermission } from '../../services/micPermission';
import { FONT_FAMILY } from '../../theme/typography';
import { ttsStop, ttsStopThenSpeak } from '../SceneScreen/sceneTts';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface WeakWordsDrillModalProps {
  visible: boolean;
  items: WeakWordEntry[];
  rtl: boolean;
  onClose: () => void;
}

export const WeakWordsDrillModal: React.FC<WeakWordsDrillModalProps> = ({
  visible, items, rtl, onClose,
}) => {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [checking, setChecking] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [errorFa, setErrorFa] = useState('');
  const [done, setDone] = useState(false);
  const [audioCmd, setAudioCmd] = useState<'none' | 'start_record' | 'stop_record'>('none');
  const [audioNonce, setAudioNonce] = useState(0);
  const recStartRef = useRef(0);

  const current = items[index];
  const pct = items.length > 0 ? ((done ? items.length : index + 1) / items.length) * 100 : 100;

  const resetCard = useCallback(() => {
    setRecording(false); setChecking(false); setScore(null); setErrorFa('');
  }, []);

  useEffect(() => {
    if (!visible) { ttsStop(); setAudioCmd('none'); return; }
    setIndex(0); setDone(items.length === 0); resetCard();
  }, [visible, items, resetCard]);

  useEffect(() => {
    if (visible && !done && current) ttsStopThenSpeak(current.word);
  }, [visible, done, index, current]);

  const replay = () => { if (current) ttsStopThenSpeak(current.word); };

  const toggleRecord = async () => {
    if (checking || !current) return;
    if (recording) { setAudioCmd('stop_record'); setAudioNonce((n) => n + 1); return; }
    if (!(await ensureMicPermission())) return;
    ttsStop(); resetCard(); recStartRef.current = Date.now();
    setAudioCmd('start_record'); setAudioNonce((n) => n + 1);
  };

  const onRecStatus = (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
    if (status === 'recording') { setRecording(true); return; }
    if (status === 'error') { setRecording(false); setErrorFa(rtl ? 'خطا در ضبط صدا؛ دوباره تلاش کن' : 'Recording error'); return; }
    if (status !== 'stopped' || !filePath || !current) return;
    setRecording(false); setChecking(true);
    const duration = Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000));
    evaluateRecording({ filePath, mimeType, targetText: current.word, duration })
      .then(async (res) => {
        const s = Math.round(res.overall_score ?? 0);
        await recordWeakWordDrillResult(current.word, s >= 65, s);
        recordSpokenUtterance(current.word).catch(() => {});
        setScore(s);
      })
      .catch(() => setErrorFa(rtl ? 'بررسی صدا انجام نشد؛ دوباره امتحان کن' : 'Could not score audio'))
      .finally(() => { setChecking(false); setAudioCmd('none'); });
  };

  const next = () => {
    ttsStop(); resetCard();
    if (index + 1 < items.length) setIndex(index + 1);
    else setDone(true);
  };

  const isPass = score !== null && score >= 75;
  const isClose = score !== null && score >= 50 && score < 75;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <AudioPlayer uri={null} shouldPlay={false} actionCommand={audioCmd} actionNonce={audioNonce} onRecordingStatusUpdate={onRecStatus} />

        <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity style={styles.circleBtn} onPress={onClose} activeOpacity={0.8}><X size={20} color="#181615" /></TouchableOpacity>
          <View style={styles.progressCol}>
            <View style={styles.track}><AnimatedProgressFill percent={Math.max(8, pct)} style={styles.fill} /></View>
            <Text style={styles.progressLabel}>
              {done ? (rtl ? 'پایان تمرین' : 'Done') : rtl ? `کلمات ضعیف · ${toFa(index + 1)} از ${toFa(items.length)}` : `Weak words · ${index + 1} / ${items.length}`}
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.center}>
          {done ? (
            <View style={styles.doneCard}>
              <View style={styles.doneIcon}><CheckCircle2 size={36} color="#0E7C5B" /></View>
              <Text style={styles.doneTitle}>{rtl ? 'تمرین ۶۰ ثانیه‌ای تمام شد!' : '60-second drill complete!'}</Text>
              <Text style={styles.doneSub}>{rtl ? 'کلماتی که درست گفتی از فهرست ضعف‌ها حذف شدند.' : 'Mastered words were cleared from your weak list.'}</Text>
              <TouchableOpacity style={styles.doneBtn} onPress={onClose}><Text style={styles.doneBtnText}>{rtl ? 'بستن' : 'Done'}</Text></TouchableOpacity>
            </View>
          ) : current ? (
            <View style={[styles.card, score !== null && (isPass ? styles.cardPass : isClose ? styles.cardClose : styles.cardFail)]}>
              <View style={styles.cardTop}>
                <View style={styles.missPill}><Text style={styles.missText}>{rtl ? `${toFa(current.missCount)} بار خطا` : `${current.missCount} misses`}</Text></View>
                <TouchableOpacity style={styles.listenPill} onPress={replay} activeOpacity={0.8}>
                  <Volume2 size={15} color="#181615" /><Text style={styles.listenText}>{rtl ? 'پخش' : 'Listen'}</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.wordText}>{current.word}</Text>
              {!!current.contextSentence && <Text style={styles.ctxText}>{current.contextSentence}</Text>}
              {checking && <View style={styles.scoringRow}><ActivityIndicator size="small" color="#F24E1E" /><Text style={styles.scoringText}>{rtl ? 'در حال بررسی...' : 'Scoring...'}</Text></View>}
              {!!errorFa && <Text style={styles.errText}>{errorFa}</Text>}
              {score !== null && (
                <View style={[styles.fbPill, isPass ? styles.fbPass : isClose ? styles.fbClose : styles.fbFail]}>
                  {isPass && <Check size={16} color="#0E7C5B" strokeWidth={2.6} />}
                  <Text style={[styles.fbText, { color: isPass ? '#0E7C5B' : isClose ? '#B45309' : '#DC2626' }]}>
                    {isPass ? (rtl ? `عالی! نمره ${toFa(score)}٪` : `Great! ${score}%`) : isClose ? (rtl ? `نزدیک بود (${toFa(score)}٪) · دوباره بگو` : `Close (${score}%)`) : (rtl ? `دوباره گوش بده و بگو (${toFa(score)}٪)` : `Try again (${score}%)`)}
                  </Text>
                </View>
              )}
            </View>
          ) : null}
        </View>

        {!done && (
          <View style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
            <ListeningWaveStrip active={recording} />
            <View style={styles.dock}>
              <TouchableOpacity style={styles.sideBtn} onPress={replay}><RotateCcw size={20} color="#181615" /></TouchableOpacity>
              <View style={styles.micWrap}>
                <MicPulseRing active={recording} size={74} color="#DC2626" />
                <TouchableOpacity style={[styles.micBtn, recording && styles.micBtnRec]} onPress={toggleRecord} activeOpacity={0.86}>
                  {recording ? <Square size={22} color="#FFFFFF" fill="#FFFFFF" /> : <Mic size={28} color="#FFFFFF" />}
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.sideBtn} onPress={next}><ChevronRight size={20} color="#181615" /></TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 18 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  circleBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  progressCol: { flex: 1, gap: 6 },
  track: { height: 6, borderRadius: 999, backgroundColor: '#EFECE6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#F24E1E' },
  progressLabel: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#6B6560', textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 26, borderWidth: 1.5, borderColor: '#EFECE6', padding: 22, alignItems: 'center', gap: 16 },
  cardPass: { borderColor: '#86EFAC' }, cardClose: { borderColor: '#FCD34D' }, cardFail: { borderColor: '#FCA5A5' },
  cardTop: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  missPill: { backgroundColor: '#FFF0EB', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  missText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#C2410C' },
  listenPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#F2EFEA', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  listenText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#181615' },
  wordText: { fontFamily: FONT_FAMILY.bold, fontSize: 36, color: '#181615', textAlign: 'center', writingDirection: 'ltr', paddingVertical: 8 },
  ctxText: { fontFamily: FONT_FAMILY.regular, fontSize: 14, lineHeight: 22, color: '#6B6560', textAlign: 'center', writingDirection: 'ltr' },
  scoringRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scoringText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#F24E1E' },
  errText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#DC2626' },
  fbPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  fbPass: { backgroundColor: '#DCFCE7' }, fbClose: { backgroundColor: '#FEF3C7' }, fbFail: { backgroundColor: '#FEE2E2' },
  fbText: { fontFamily: FONT_FAMILY.bold, fontSize: 13 },
  dock: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 },
  micWrap: { alignItems: 'center', justifyContent: 'center' },
  sideBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  micBtn: { width: 74, height: 74, borderRadius: 37, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  micBtnRec: { backgroundColor: '#DC2626' },
  doneCard: { backgroundColor: '#FFFFFF', borderRadius: 26, borderWidth: 1, borderColor: '#EFECE6', padding: 26, alignItems: 'center', gap: 12 },
  doneIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center' },
  doneTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615', textAlign: 'center' },
  doneSub: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#6B6560', textAlign: 'center' },
  doneBtn: { marginTop: 6, alignSelf: 'stretch', height: 48, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  doneBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#FFFFFF' },
});

