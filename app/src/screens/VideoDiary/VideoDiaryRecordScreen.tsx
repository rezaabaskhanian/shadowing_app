import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera } from 'react-native-vision-camera';
import { CameraOff, Lock, SwitchCamera, X } from 'lucide-react-native';

import { useLanguage } from '../../data/i18n';
import { buildDiaryPromptLines, type DiaryMode } from '../../services/videoDiaryStorage';
import { FONT_FAMILY } from '../../theme/typography';
import { formatNum } from '../Path/pathHelpers';
import { TeleprompterOverlay, type ScrollSpeed } from './TeleprompterOverlay';
import { MAX_DURATION_SEC, useVideoDiaryRecorder } from './useVideoDiaryRecorder';

const SPEEDS: { value: ScrollSpeed; fa: string; en: string }[] = [
  { value: 0.75, fa: 'آرام', en: 'Slow' },
  { value: 1, fa: 'عادی', en: 'Normal' },
  { value: 1.35, fa: 'تند', en: 'Fast' },
];
const formatClock = (sec: number) => `00:${String(Math.max(0, Math.floor(sec))).padStart(2, '0')}`;

export const VideoDiaryRecordScreen: React.FC = () => {
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [weekNumber, setWeekNumber] = useState<number>(route.params?.weekNumber || 1);
  const [mode, setMode] = useState<DiaryMode>('full');
  const [speedIdx, setSpeedIdx] = useState(1);
  const [promptLines, setPromptLines] = useState<string[]>([]);

  const level: string = route.params?.level || 'A2';
  const weekTitle: string =
    route.params?.weekTitle ||
    (rtl ? `تمرین هفته ${formatNum(weekNumber, true)}` : `Week ${weekNumber} practice`);

  useEffect(() => {
    buildDiaryPromptLines({
      sceneIds: route.params?.sceneIds,
      promptLines: route.params?.promptLines,
    }).then(setPromptLines);
  }, [route.params?.promptLines, route.params?.sceneIds]);

  const rec = useVideoDiaryRecorder({ facing, weekNumber, level, weekTitle, mode, promptLines, rtl });
  const close = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('VideoDiaryAlbum'));

  if (!rec.hasPermissions) {
    return (
      <View style={[styles.permRoot, { paddingTop: insets.top + 20 }]}>
        <TouchableOpacity style={styles.permClose} onPress={close}>
          <X size={20} color="#181615" />
        </TouchableOpacity>
        <View style={styles.permCard}>
          <View style={styles.permIcon}><Lock size={24} color="#F24E1E" /></View>
          <Text style={styles.permTitle}>
            {rtl ? 'دسترسی دوربین و میکروفون' : 'Camera and microphone access'}
          </Text>
          <Text style={styles.permSub}>
            {rtl
              ? 'ویدیوی شما فقط روی حافظه گوشی ذخیره می‌شود و هیچ ویدیویی به سرور ارسال نمی‌شود.'
              : 'Your video stays locally on your phone and is never uploaded.'}
          </Text>
          <TouchableOpacity style={styles.permBtn} onPress={rec.requestPermissions}>
            <Text style={styles.permBtnText}>
              {rec.canRequest ? (rtl ? 'اجازه دسترسی' : 'Grant access') : (rtl ? 'باز کردن تنظیمات' : 'Open settings')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!rec.device) {
    return (
      <View style={styles.permRoot}>
        <CameraOff size={32} color="#78716C" />
        <Text style={styles.permTitle}>{rtl ? 'دوربینی روی این دستگاه پیدا نشد' : 'No camera found'}</Text>
        <TouchableOpacity style={styles.permBtn} onPress={close}>
          <Text style={styles.permBtnText}>{rtl ? 'بازگشت' : 'Go back'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const speed = SPEEDS[speedIdx];
  return (
    <View style={styles.root}>
      <Camera style={StyleSheet.absoluteFill} device={rec.device} isActive={isFocused} outputs={[rec.videoOutput]} />

      <View style={[styles.topOverlay, { paddingTop: insets.top + 8 }]}>
        <View style={[styles.topBar, rtl && styles.rowReverse]}>
          <TouchableOpacity style={styles.circleBtn} onPress={close} disabled={rec.isRecording}>
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.weekPill}
            disabled={rec.isRecording}
            onPress={() => setWeekNumber((w) => (w >= 12 ? 1 : w + 1))}
          >
            <Text style={styles.weekPillText}>
              {rtl ? `هفته ${formatNum(weekNumber, true)}` : `Week ${weekNumber}`}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.circleBtn}
            disabled={rec.isRecording}
            onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
          >
            <SwitchCamera size={19} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <TeleprompterOverlay lines={promptLines} mode={mode} isRecording={rec.isRecording} speed={speed.value} rtl={rtl} />
      </View>

      <View style={[styles.bottomOverlay, { paddingBottom: insets.bottom + 20 }]}>
        {!!rec.errorMsg && <Text style={styles.errorText}>{rec.errorMsg}</Text>}
        {!rec.isRecording ? (
          <View style={[styles.controlsRow, rtl && styles.rowReverse]}>
            <TouchableOpacity style={[styles.modePill, mode === 'full' && styles.modePillActive]} onPress={() => setMode('full')}>
              <Text style={styles.modeText}>{rtl ? 'متن کامل' : 'Full'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modePill, mode === 'keywords' && styles.modePillActive]} onPress={() => setMode('keywords')}>
              <Text style={styles.modeText}>{rtl ? 'فقط کلیدواژه' : 'Keywords'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modePill} onPress={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}>
              <Text style={styles.modeText}>{rtl ? speed.fa : speed.en}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.timerPill}>
            <View style={styles.recDot} />
            <Text style={styles.timerText}>{`${formatClock(rec.elapsedSec)} / ${formatClock(MAX_DURATION_SEC)}`}</Text>
          </View>
        )}
        <TouchableOpacity
          style={styles.recordRing}
          activeOpacity={0.85}
          onPress={rec.isRecording ? rec.stopRecording : rec.startRecording}
        >
          <View style={rec.isRecording ? styles.stopInner : styles.recordInner} />
        </TouchableOpacity>
      </View>

      {rec.isEvaluating && (
        <View style={styles.evalOverlay}>
          <ActivityIndicator size="large" color="#F24E1E" />
          <Text style={styles.evalText}>{rtl ? 'در حال تحلیل کلمات و تلفظ...' : 'Analyzing your speech...'}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  root: { flex: 1, backgroundColor: '#181615' },
  permRoot: { flex: 1, backgroundColor: '#FAF8F5', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  permClose: { position: 'absolute', top: 52, right: 18, width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  permCard: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6', padding: 24, alignItems: 'center', gap: 12, width: '100%' },
  permIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center' },
  permTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: '#181615', textAlign: 'center' },
  permSub: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#78716C', textAlign: 'center', lineHeight: 20 },
  permBtn: { marginTop: 4, backgroundColor: '#F24E1E', borderRadius: 14, paddingHorizontal: 24, paddingVertical: 12 },
  permBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#FFFFFF' },
  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  circleBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(24,22,21,0.62)', alignItems: 'center', justifyContent: 'center' },
  weekPill: { backgroundColor: 'rgba(24,22,21,0.68)', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  weekPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#FFFFFF' },
  bottomOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', gap: 14 },
  controlsRow: { flexDirection: 'row', gap: 8 },
  modePill: { backgroundColor: 'rgba(24,22,21,0.68)', paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  modePillActive: { backgroundColor: '#F24E1E', borderColor: '#F24E1E' },
  modeText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12, color: '#FFFFFF' },
  timerPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(24,22,21,0.74)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' },
  timerText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#FFFFFF' },
  recordRing: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  recordInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#EF4444' },
  stopInner: { width: 28, height: 28, borderRadius: 6, backgroundColor: '#EF4444' },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#FECACA', backgroundColor: 'rgba(127,29,29,0.8)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  evalOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(24,22,21,0.82)', alignItems: 'center', justifyContent: 'center', gap: 12 },
  evalText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
});
