import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as RNFS from '@dr.pogodin/react-native-fs';
import Sound from 'react-native-nitro-sound';
import { Check, Mic, Square, Volume2, X } from 'lucide-react-native';

import { evaluateRecording } from '../../api/shadowing';
import { MicPulseRing } from '../../components/ListeningPulse';
import { recordSpokenSrsResult } from '../../data/spokenSrs';
import { useScenes } from '../../data/ScenesContext';
import { useLanguage } from '../../data/i18n';
import { ensureMicPermission } from '../../services/micPermission';
import { ttsStopThenSpeak } from '../SceneScreen/sceneTts';
import { buildProgressCheckSession, saveProgressCheckHistory, type ProgressCheckSession } from './buildProgressCheck';
import { ProgressCheckResult, type SpeakingCheckResult } from './ProgressCheckResult';
import { checkStyles as styles } from './progressCheckStyles';

type Phase = 'loading' | 'empty' | 'vocab' | 'speaking' | 'scoring' | 'result';
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const ProgressCheckScreen: React.FC = () => {
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { scenes } = useScenes();
  const completedScenesCount = scenes.filter((s) => s.isCompleted).length;

  const [session, setSession] = useState<ProgressCheckSession | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [knownVocab, setKnownVocab] = useState(0);
  const [speakingResults, setSpeakingResults] = useState<SpeakingCheckResult[]>([]);
  const [recording, setRecording] = useState(false);
  const recStartRef = useRef(0);
  const recPathRef = useRef('');

  const load = useCallback(async () => {
    setPhase('loading'); setIdx(0); setRevealed(false); setKnownVocab(0); setSpeakingResults([]);
    const data = await buildProgressCheckSession();
    setSession(data);
    if (data.vocab.length > 0) setPhase('vocab');
    else if (data.speaking.length > 0) setPhase('speaking');
    else setPhase('empty');
  }, []);

  useEffect(() => { load(); return () => { Sound.stopRecorder().catch(() => {}); }; }, [load]);

  const totalSteps = (session?.vocab.length ?? 0) + (session?.speaking.length ?? 0);
  const currentStep = phase === 'vocab' ? idx + 1 : phase === 'speaking' ? (session?.vocab.length ?? 0) + idx + 1 : totalSteps;
  const pct = totalSteps > 0 ? Math.min(100, (currentStep / totalSteps) * 100) : 0;

  const answerVocab = (knewIt: boolean) => {
    if (!session) return;
    if (knewIt) setKnownVocab((n) => n + 1);
    setRevealed(false);
    if (idx + 1 < session.vocab.length) setIdx(idx + 1);
    else if (session.speaking.length > 0) { setIdx(0); setPhase('speaking'); }
    else setPhase('result');
  };

  const toggleRecord = async () => {
    if (!session) return;
    const item = session.speaking[idx];
    if (!recording) {
      if (!(await ensureMicPermission())) return;
      const path = `${RNFS.CachesDirectoryPath}/pcheck_${Date.now()}.m4a`;
      recPathRef.current = path;
      recStartRef.current = Date.now();
      await Sound.startRecorder(path, undefined, false).catch(() => {});
      setRecording(true);
      return;
    }

    setRecording(false);
    setPhase('scoring');
    const duration = Math.max(1, (Date.now() - recStartRef.current) / 1000);
    let score = 70;
    try {
      const path = await Sound.stopRecorder();
      const res = await evaluateRecording({
        filePath: path || recPathRef.current,
        targetText: item.sentence,
        duration,
        expectedDuration: Math.max(1.5, item.sentence.split(/\s+/).length * 0.45),
      });
      score = Math.round(res.overall_score || 0);
    } catch {}
    recordSpokenSrsResult(item.id, score >= 70, score).catch(() => {});
    const nextResults = [...speakingResults, { sentence: item.sentence, sceneTitle: item.sceneTitle, score }];
    setSpeakingResults(nextResults);

    if (idx + 1 < session.speaking.length) {
      setIdx(idx + 1);
      setPhase('speaking');
    } else {
      const avg = nextResults.reduce((a, r) => a + r.score, 0) / nextResults.length;
      await saveProgressCheckHistory(avg);
      setPhase('result');
    }
  };

  if (phase === 'result' && session) {
    return (
      <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) }]}>
        <ProgressCheckResult
          rtl={rtl} knownVocab={knownVocab} totalVocab={session.vocab.length}
          completedScenesCount={completedScenesCount}
          speakingResults={speakingResults} previousAvg={session.previousAvg}
          bottomInset={insets.bottom} onRetry={load} onDone={() => navigation.goBack()}
        />
      </View>
    );
  }

  const vocabItem = phase === 'vocab' ? session?.vocab[idx] : undefined;
  const speakItem = phase === 'speaking' ? session?.speaking[idx] : undefined;

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 6, paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={[styles.header, rr]}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
          <X size={20} color="#181615" strokeWidth={2.2} />
        </TouchableOpacity>
        <View style={styles.progressWrap}>
          <View style={styles.track}><View style={[styles.fill, { width: `${pct}%` }]} /></View>
          {totalSteps > 0 && (
            <Text style={styles.stepText}>
              {rtl ? `سؤال ${toFa(currentStep)} از ${toFa(totalSteps)}` : `${currentStep} of ${totalSteps}`}
            </Text>
          )}
        </View>
        <View style={styles.spacer} />
      </View>

      {phase === 'loading' || phase === 'scoring' ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#F24E1E" />
          <Text style={styles.muted}>{phase === 'scoring' ? (rtl ? 'در حال بررسی تلفظ...' : 'Scoring...') : (rtl ? 'در حال ساخت آزمون از تمرین‌هایت...' : 'Building your check...')}</Text>
        </View>
      ) : phase === 'empty' ? (
        <View style={styles.center}>
          <Text style={styles.title}>{rtl ? 'هنوز تمرینی ثبت نشده' : 'No practiced items yet'}</Text>
          <Text style={styles.muted}>{rtl ? 'اول یک صحنه شادوینگ را کامل کن تا آزمون پیشرفت دقیقاً از روی تمرین‌های خودت ساخته شود.' : 'Complete one shadowing scene first so we can build a check from your own practice.'}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.goBack()} activeOpacity={0.86}>
            <Text style={styles.primaryText}>{rtl ? 'برگشت و شروع صحنه' : 'Back to scenes'}</Text>
          </TouchableOpacity>
        </View>
      ) : vocabItem ? (
        <View style={styles.body}>
          <View style={styles.badge}><Text style={styles.badgeText}>{rtl ? 'مرور واژه تمرین‌شده' : 'Vocab check'}</Text></View>
          <View style={styles.card}>
            <Text style={styles.bigWord}>{vocabItem.word}</Text>
            {revealed && <Text style={styles.meaning}>{vocabItem.meaning}</Text>}
          </View>
          {!revealed ? (
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setRevealed(true)} activeOpacity={0.86}>
              <Text style={styles.primaryText}>{rtl ? 'نمایش معنی' : 'Show meaning'}</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.ansRow, rr]}>
              <TouchableOpacity style={[styles.ansBtn, styles.ansGood, rr]} onPress={() => answerVocab(true)} activeOpacity={0.84}>
                <Check size={17} color="#0E7C5B" strokeWidth={2.6} /><Text style={styles.ansGoodText}>{rtl ? 'بلد بودم' : 'Knew it'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.ansBtn, styles.ansWarn]} onPress={() => answerVocab(false)} activeOpacity={0.84}>
                <Text style={styles.ansWarnText}>{rtl ? 'یادآوری لازم است' : 'Need review'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : speakItem ? (
        <View style={styles.body}>
          <View style={styles.badge}><Text style={styles.badgeText}>{rtl ? `گوش بده و بگو · ${speakItem.sceneTitle}` : `Repeat · ${speakItem.sceneTitle}`}</Text></View>
          <View style={styles.card}>
            <Text style={styles.speakSentence}>{speakItem.sentence}</Text>
            {!!speakItem.translation && <Text style={styles.meaning}>{speakItem.translation}</Text>}
            <TouchableOpacity style={[styles.playPill, rr]} onPress={() => ttsStopThenSpeak(speakItem.sentence)} activeOpacity={0.8}>
              <Volume2 size={15} color="#181615" /><Text style={styles.playText}>{rtl ? 'پخش جمله' : 'Play line'}</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.micBlock}>
            <View style={styles.micWrap}>
              <MicPulseRing active={recording} size={74} color="#F24E1E" />
              <TouchableOpacity style={styles.micBtn} onPress={toggleRecord} activeOpacity={0.86}>
                {recording ? <Square size={22} color="#181615" strokeWidth={2.4} /> : <Mic size={26} color="#181615" strokeWidth={2.2} />}
              </TouchableOpacity>
            </View>
            <Text style={styles.muted}>{recording ? (rtl ? 'در حال ضبط · برای پایان ضربه بزن' : 'Recording · Tap to finish') : (rtl ? 'برای ضبط صدای خودت بزن' : 'Tap to record')}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};
