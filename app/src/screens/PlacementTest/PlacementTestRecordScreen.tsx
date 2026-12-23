import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, CheckCircle2, CircleX, Headphones, Mic, Play, RotateCcw, Square, Volume2 } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import { submitAssessment, type AssessmentItem, type SubmitAssessmentItem, type SubmitAssessmentResult } from '../../api/assessment';
import { AudioPlayer } from '../../components/AudioPlayer';
import { MicPulseRing } from '../../components/ListeningPulse';
import { useLanguage } from '../../data/i18n';
import { ensureMicPermission } from '../../services/micPermission';
import { recStyles as styles } from './PlacementRecordStyles';

interface PlacementTestRecordScreenProps {
  items: AssessmentItem[];
  onSubmitted?: (result: SubmitAssessmentResult) => void;
  onCollected?: (answers: SubmitAssessmentItem[]) => void;
  allowSkip?: boolean;
  maxReferencePlays?: number;
}

const MAX_RECORD_SECONDS = 10;
const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const fmtClock = (sec: number, rtl: boolean) => { const s = `0:${String(Math.min(MAX_RECORD_SECONDS, Math.max(0, sec))).padStart(2, '0')}`; return rtl ? toFa(s) : s; };

export const PlacementTestRecordScreen: React.FC<PlacementTestRecordScreenProps> = ({
  items, onSubmitted, onCollected, allowSkip = false, maxReferencePlays = 0,
}) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const insets = useSafeAreaInsets();
  const NextArrow = rtl ? ArrowLeft : ArrowRight;

  const [currentIndex, setCurrentIndex] = useState(0); const [answers, setAnswers] = useState<SubmitAssessmentItem[]>([]);
  const [itemPhase, setItemPhase] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [recordedPath, setRecordedPath] = useState<string | null>(null);
  const [recordedMime, setRecordedMime] = useState<string | undefined>(undefined);
  const [recordedDuration, setRecordedDuration] = useState(0); const [micError, setMicError] = useState<string | null>(null);
  const [playbackState, setPlaybackState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [actionCommand, setActionCommand] = useState<'none' | 'start_record' | 'stop_record' | 'play_recording' | 'play_original' | 'resume'>('none');
  const [actionNonce, setActionNonce] = useState(0); const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitPhase, setSubmitPhase] = useState<'recording' | 'submitting' | 'submit_error'>('recording');
  const [finalAnswers, setFinalAnswers] = useState<SubmitAssessmentItem[] | null>(null);
  const [activeReferenceUri, setActiveReferenceUri] = useState<string | null>(null); const [referencePlays, setReferencePlays] = useState(0);

  const recordStartedAtRef = useRef(0); const stopRequestedRef = useRef(false);
  const currentItem = items[currentIndex];
  const playsLeft = maxReferencePlays > 0 ? Math.max(0, maxReferencePlays - referencePlays) : Infinity;
  const bump = (cmd: typeof actionCommand) => { setActionCommand(cmd); setActionNonce((n) => n + 1); };

  useEffect(() => {
    if (itemPhase !== 'recording') { setElapsedSeconds(0); return; }
    const id = setInterval(() => {
      if (!recordStartedAtRef.current) return;
      const elapsed = (Date.now() - recordStartedAtRef.current) / 1000;
      setElapsedSeconds(Math.min(MAX_RECORD_SECONDS, Math.floor(elapsed)));
      if (elapsed >= MAX_RECORD_SECONDS && !stopRequestedRef.current) { stopRequestedRef.current = true; bump('stop_record'); }
    }, 200);
    return () => clearInterval(id);
  }, [itemPhase]);

  const handleStartRecord = useCallback(async () => {
    setMicError(null);
    if (!(await ensureMicPermission())) { setMicError(t('placementMicDenied')); return; }
    setRecordedPath(null); setRecordedMime(undefined); setRecordedDuration(0); bump('start_record');
  }, [t]);

  const handleStopRecord = useCallback(() => { stopRequestedRef.current = true; bump('stop_record'); }, []);
  const handlePlayReference = useCallback(() => {
    if (currentItem.kind !== 'shadow' || playsLeft <= 0) return;
    setReferencePlays((n) => n + 1); setActiveReferenceUri(absUrl(currentItem.audio_url)); bump('play_original');
  }, [currentItem, playsLeft]);

  const handleRecordingStatus = useCallback((status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
    if (status === 'recording') { recordStartedAtRef.current = Date.now(); stopRequestedRef.current = false; setItemPhase('recording'); return; }
    if (status === 'error') { setMicError(t('placementMicDenied')); setItemPhase('idle'); setActionCommand('none'); return; }
    if (status !== 'stopped' || !filePath) return;
    const dur = Math.min(MAX_RECORD_SECONDS, Math.max(1, Math.round((recordStartedAtRef.current ? (Date.now() - recordStartedAtRef.current) / 1000 : 0) || 1)));
    setRecordedPath(filePath); setRecordedMime(mimeType); setRecordedDuration(dur); setItemPhase('recorded'); setActionCommand('none');
  }, [t]);
  const submit = useCallback(async (all: SubmitAssessmentItem[]) => { setFinalAnswers(all); setSubmitPhase('submitting'); try { onSubmitted?.(await submitAssessment(all)); } catch { setSubmitPhase('submit_error'); } }, [onSubmitted]);

  const advance = useCallback((next: SubmitAssessmentItem[]) => {
    setAnswers(next);
    if (currentIndex + 1 < items.length) {
      setCurrentIndex((i) => i + 1); setItemPhase('idle'); setRecordedPath(null); setRecordedMime(undefined);
      setRecordedDuration(0); setMicError(null); setActionCommand('none'); setActiveReferenceUri(null); setReferencePlays(0);
    } else if (onCollected) onCollected(next);
    else submit(next);
  }, [currentIndex, items.length, onCollected, submit]);

  const handleConfirm = useCallback(() => {
    if (!recordedPath) return;
    advance([...answers, { itemId: currentItem.id, filePath: recordedPath, mimeType: recordedMime, duration: recordedDuration }]);
  }, [advance, answers, currentItem, recordedDuration, recordedMime, recordedPath]);

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
      <AudioPlayer
        uri={activeReferenceUri} shouldPlay={false} actionCommand={actionCommand} actionNonce={actionNonce}
        loadedRecordingPath={recordedPath}
        onPlaybackStatusUpdate={(s) => setPlaybackState(s === 'playing' ? 'playing' : s === 'loading' ? 'loading' : 'idle')}
        onRecordingStatusUpdate={handleRecordingStatus}
      />

      {submitPhase === 'submitting' ? (
        <View style={styles.centerBox}><ActivityIndicator size="large" color="#F24E1E" /><Text style={styles.centerText}>{t('placementSubmitting')}</Text></View>
      ) : submitPhase === 'submit_error' ? (
        <View style={styles.centerBox}>
          <CircleX size={40} color="#DC2626" /><Text style={styles.centerText}>{t('placementSubmitFailed')}</Text>
          <TouchableOpacity style={styles.confirmBtn} onPress={() => finalAnswers && submit(finalAnswers)} activeOpacity={0.85}><Text style={styles.confirmText}>{t('placementRetryBtn')}</Text></TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.header}>
            <View style={[styles.topRow, rr]}>
              <View style={[styles.segTrack, rr]}><View style={styles.seg} /><View style={styles.seg} /><View style={styles.seg} /></View>
              <Text style={styles.counter}>{rtl ? `${toFa(currentIndex + 1)} از ${toFa(items.length)}` : `${currentIndex + 1}/${items.length}`}</Text>
            </View>
            <Text style={styles.kicker}>
              {rtl ? `بخش ۳ از ۳ · ${currentItem.kind === 'shadow' ? 'گوش بده و تکرار کن' : 'آزادانه صحبت کن'}` : 'Part 3 of 3 · Speaking'}
            </Text>
          </View>

          <View style={styles.body}>
            <View style={styles.card}>
              {itemPhase === 'recorded' ? (
                <View style={[styles.pillGood, rr]}>
                  <CheckCircle2 size={14} color="#0E7C5B" /><Text style={styles.pillGoodText}>{rtl ? 'صدای شما ضبط شد' : 'Recorded'}</Text>
                </View>
              ) : (
                <View style={[styles.pillWarm, rr]}>
                  <Headphones size={13} color="#B8320A" />
                  <Text style={styles.pillWarmText}>{currentItem.kind === 'shadow' ? (rtl ? 'گوش بده و تکرار کن' : 'Listen & repeat') : (rtl ? 'آزادانه صحبت کن' : 'Free speech')}</Text>
                </View>
              )}

              <Text style={styles.prompt}>
                {itemPhase === 'recorded' ? (rtl ? 'اگر راضی هستید تایید کنید یا دوباره ضبط کنید' : 'Confirm your take or re-record') : currentItem.prompt_text}
              </Text>

              {currentItem.kind === 'shadow' && (
                <TouchableOpacity style={[styles.refBtn, (playbackState === 'loading' || playsLeft <= 0) && styles.disabled, rr]} onPress={handlePlayReference} disabled={playbackState === 'loading' || playsLeft <= 0} activeOpacity={0.8}>
                  <Volume2 size={16} color="#181615" /><Text style={styles.refText}>{playsLeft <= 0 ? t('placementV2PlayedOnce') : (rtl ? 'پخش صدای نمونه' : 'Play sample')}</Text>
                </TouchableOpacity>
              )}
            </View>

            {!!micError && <Text style={styles.errorText}>{micError}</Text>}

            {itemPhase === 'recorded' ? (
              <View style={styles.takeCard}>
                <View style={[styles.takeHead, rr]}>
                  <Text style={styles.takeTitle}>{rtl ? 'ضبط شما' : 'Your recording'}</Text>
                  <Text style={styles.takeDur}>{fmtClock(recordedDuration, rtl)}</Text>
                </View>
                <View style={[styles.takeBtns, rr]}>
                  <TouchableOpacity style={[styles.takeBtnWarm, rr]} onPress={() => bump('play_recording')} activeOpacity={0.8}>
                    <Play size={14} color="#B8320A" fill="#B8320A" /><Text style={styles.takeBtnWarmText}>{rtl ? 'پخش ضبط من' : 'Play mine'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.takeBtnSoft, rr]} onPress={handleStartRecord} activeOpacity={0.8}>
                    <RotateCcw size={14} color="#181615" /><Text style={styles.takeBtnSoftText}>{rtl ? 'ضبط دوباره' : 'Re-record'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.recArea}>
                <View style={styles.micWrap}>
                  <MicPulseRing active={itemPhase === 'recording'} size={76} color="#F24E1E" />
                  <TouchableOpacity style={[styles.micBtn, itemPhase === 'recording' && styles.micBtnRec]} onPress={itemPhase === 'recording' ? handleStopRecord : handleStartRecord} activeOpacity={0.86}>
                    {itemPhase === 'recording' ? <Square size={22} color="#181615" strokeWidth={2.4} /> : <Mic size={26} color="#181615" strokeWidth={2.2} />}
                  </TouchableOpacity>
                </View>
                <Text style={styles.recTitle}>{itemPhase === 'recording' ? (rtl ? 'توقف ضبط' : 'Stop recording') : (rtl ? 'شروع ضبط' : 'Start recording')}</Text>
                <Text style={styles.recLimit}>
                  {itemPhase === 'recording' ? `${fmtClock(elapsedSeconds, rtl)} / ${fmtClock(MAX_RECORD_SECONDS, rtl)}` : (rtl ? `حداکثر ${toFa(MAX_RECORD_SECONDS)} ثانیه` : `Max ${MAX_RECORD_SECONDS}s`)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.footer}>
            {allowSkip && itemPhase !== 'recording' && (
              <TouchableOpacity style={styles.skipBtn} onPress={() => advance(answers)} activeOpacity={0.75}>
                <Text style={styles.skipText}>{currentItem.kind === 'free_speech' ? t('placementV2SkipOptional') : (rtl ? 'سخت بود، رد شو' : 'Skip')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[styles.confirmBtn, itemPhase !== 'recorded' && styles.confirmDisabled, rr]} onPress={handleConfirm} disabled={itemPhase !== 'recorded'} activeOpacity={0.86}>
              <Text style={[styles.confirmText, itemPhase !== 'recorded' && styles.confirmTextDisabled]}>{rtl ? 'تایید و ادامه' : 'Confirm & continue'}</Text>
              {itemPhase === 'recorded' && <NextArrow size={17} color="#181615" strokeWidth={2.4} />}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
};
