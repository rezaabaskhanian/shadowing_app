import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Mic, Square, X } from 'lucide-react-native';

import { getAIUsageStatus } from '../../api/aiUsage';
import { ForbiddenError } from '../../api/client';
import { speakVerbMeaning, type VerbSpeakResult } from '../../api/verbs';
import { AudioPlayer } from '../../components/AudioPlayer';
import { ListeningWaveStrip, MicPulseRing } from '../../components/ListeningPulse';
import { verbKeys } from '../../components/VerbList';
import { useLanguage } from '../../data/i18n';
import { ensureMicPermission } from '../../services/micPermission';
import { FONT_FAMILY } from '../../theme/typography';
import type { AudioActionCommand } from '../SceneScreen/types';
import { VerbSpeakResultCard, type VerbSpeakPhase } from './VerbSpeakResultCard';

export const VerbSpeakScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { meaningId, lemma, meaningFa, promptFa } = route.params || {};
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();

  const [phase, setPhase] = useState<VerbSpeakPhase>('idle');
  const [result, setResult] = useState<VerbSpeakResult | null>(null);
  const [actionCommand, setActionCommand] = useState<AudioActionCommand>('none');
  const [actionNonce, setActionNonce] = useState(0);
  const exitingRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      exitingRef.current = false;
      setPhase('idle');
      setResult(null);
      setActionCommand('none');
    }, []),
  );

  const command = (c: AudioActionCommand) => {
    setActionCommand(c);
    setActionNonce((n) => n + 1);
  };

  const toggleRecord = async () => {
    if (phase === 'checking') return;
    if (phase === 'recording') { command('stop_record'); return; }
    if (!(await ensureMicPermission())) return;
    setResult(null);
    setPhase('recording');
    command('start_record');
  };

  const handleRecordingStatus = useCallback(
    async (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
      if (exitingRef.current) return;
      if (status === 'error') { setPhase('error'); return; }
      if (status !== 'stopped' || !filePath) return;
      setPhase('checking');
      try {
        const res = await speakVerbMeaning(meaningId, filePath, mimeType || 'audio/m4a');
        setResult(res);
        setPhase('result');
      } catch (err) {
        if (err instanceof ForbiddenError) {
          try {
            const usage = await getAIUsageStatus();
            setPhase(usage.has_active_subscription ? 'quota' : 'no_subscription');
          } catch {
            setPhase('no_subscription');
          }
          return;
        }
        setPhase('error');
      }
    },
    [meaningId],
  );

  const exit = () => {
    exitingRef.current = true;
    if (phase === 'recording') command('stop_record');
    queryClient.invalidateQueries({ queryKey: verbKeys.list });
    navigation.goBack();
  };

  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const isRecording = phase === 'recording';
  const blocked = phase === 'no_subscription' || phase === 'quota';
  const instructionText = rtl
    ? `با این فعل به معنای «${meaningFa || ''}» یک جمله بگو`
    : `Say a sentence using this verb as "${meaningFa || ''}"`;

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <AudioPlayer
        uri={null}
        shouldPlay={false}
        actionCommand={actionCommand}
        actionNonce={actionNonce}
        recordingProfile="speech"
        onRecordingStatusUpdate={handleRecordingStatus}
      />

      <View style={[styles.topBar, rr]}>
        <TouchableOpacity onPress={exit} activeOpacity={0.75} hitSlop={10}>
          <Text style={styles.skipText}>{rtl ? 'رد کردن' : 'Skip'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{rtl ? 'جمله‌سازی صوتی' : 'Voice Sentence'}</Text>
        <TouchableOpacity style={styles.closeBtn} onPress={exit} hitSlop={10} activeOpacity={0.8}>
          <X color="#181615" size={20} strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroBlock}>
          <Text style={styles.instruction}>{instructionText}</Text>
          <Text style={styles.lemma}>{lemma}</Text>
        </View>

        <View style={styles.missionCard}>
          <Text style={styles.missionLabel}>{rtl ? 'ماموریت' : 'Mission'}</Text>
          <Text style={styles.missionText}>{promptFa}</Text>
        </View>

        <VerbSpeakResultCard
          phase={phase}
          result={result}
          rtl={rtl}
          t={t}
          onOpenPaywall={() => navigation.navigate('Paywall')}
          onOpenTopup={() => navigation.navigate('TokenTopup')}
        />
      </ScrollView>

      {!blocked && (
        <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <ListeningWaveStrip active={isRecording} />
          <View style={styles.micWrap}>
            <MicPulseRing active={isRecording} size={74} color="#FF3B0A" />
            <TouchableOpacity
              style={[styles.micBtn, isRecording && styles.micBtnRec, phase === 'checking' && styles.micBtnDisabled]}
              onPress={toggleRecord}
              activeOpacity={0.86}
              disabled={phase === 'checking'}
            >
              {isRecording ? <Square size={22} color="#FFFFFF" fill="#FFFFFF" /> : <Mic size={28} color="#FFFFFF" strokeWidth={2.1} />}
            </TouchableOpacity>
          </View>
          <Text style={styles.dockHint}>
            {isRecording
              ? rtl ? 'در حال ضبط · برای توقف ضربه بزنید' : 'Recording · Tap to stop'
              : phase === 'result'
                ? rtl ? 'برای تلاش دوباره ضربه بزنید' : 'Tap to try again'
                : rtl ? 'برای شروع صحبت ضربه بزنید' : 'Tap to start speaking'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 18 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  skipText: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#57534E' },
  headerTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14.5, color: '#3F3B37' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, justifyContent: 'center', gap: 16, paddingBottom: 20 },
  heroBlock: { alignItems: 'center', gap: 6, marginBottom: 4 },
  instruction: { fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#57534E', textAlign: 'center' },
  lemma: { fontFamily: FONT_FAMILY.bold, fontSize: 40, lineHeight: 48, color: '#B8320A', writingDirection: 'ltr' },
  missionCard: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6',
    paddingVertical: 24, paddingHorizontal: 20, alignItems: 'center', gap: 10,
  },
  missionLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#B8320A' },
  missionText: { fontFamily: FONT_FAMILY.bold, fontSize: 19, lineHeight: 30, color: '#181615', textAlign: 'center' },
  dock: { alignItems: 'center', paddingTop: 8, gap: 12 },
  micWrap: { alignItems: 'center', justifyContent: 'center' },
  micBtn: {
    width: 74, height: 74, borderRadius: 37, backgroundColor: '#FF3B0A',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FF3B0A', shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  micBtnRec: { backgroundColor: '#DC2626' },
  micBtnDisabled: { opacity: 0.5 },
  dockHint: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#57534E' },
});
