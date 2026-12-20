import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  CommonResolutions,
  useCameraDevice,
  useCameraPermission,
  useMicrophonePermission,
  useVideoOutput,
  type Recorder,
} from 'react-native-vision-camera';

import { evaluateRecording } from '../../api/shadowing';
import { recordSpokenUtterance } from '../../data/spokenVolume';
import {
  saveVideoDiaryEntry,
  updateVideoDiaryEvaluation,
  type DiaryMode,
} from '../../services/videoDiaryStorage';

export const MAX_DURATION_SEC = 45;

interface UseVideoDiaryRecorderParams {
  facing: 'front' | 'back';
  weekNumber: number;
  level: string;
  weekTitle: string;
  mode: DiaryMode;
  promptLines: string[];
  rtl: boolean;
}

export function useVideoDiaryRecorder({
  facing, weekNumber, level, weekTitle, mode, promptLines, rtl,
}: UseVideoDiaryRecorderParams) {
  const navigation = useNavigation<any>();
  const device = useCameraDevice(facing);
  const camPerm = useCameraPermission();
  const micPerm = useMicrophonePermission();

  const videoOutput = useVideoOutput({
    targetResolution: CommonResolutions.HD_16_9,
    targetBitRate: 1_500_000,
    enableAudio: true,
    fileType: 'mp4',
  });

  const recorderRef = useRef<Recorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);
  const metaRef = useRef({ weekNumber, level, weekTitle, mode, promptLines });
  metaRef.current = { weekNumber, level, weekTitle, mode, promptLines };

  const [isRecording, setIsRecording] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const hasPermissions = camPerm.hasPermission && micPerm.hasPermission;
  const canRequest = camPerm.canRequestPermission || micPerm.canRequestPermission;

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    clearTimer();
    recorderRef.current?.cancelRecording().catch(() => {});
    recorderRef.current = null;
  }, [clearTimer]);

  const requestPermissions = useCallback(async () => {
    setErrorMsg('');
    const camOk = camPerm.hasPermission || (camPerm.canRequestPermission && await camPerm.requestPermission());
    const micOk = micPerm.hasPermission || (micPerm.canRequestPermission && await micPerm.requestPermission());
    if (!camOk || !micOk) {
      if (!camPerm.canRequestPermission && !micPerm.canRequestPermission) Linking.openSettings().catch(() => {});
      return false;
    }
    return true;
  }, [camPerm, micPerm]);

  const handleFinished = useCallback(async (filePath: string) => {
    clearTimer();
    recorderRef.current = null;
    setIsRecording(false);
    const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    setIsEvaluating(true);
    setErrorMsg('');
    const meta = metaRef.current;

    try {
      const entry = await saveVideoDiaryEntry({
        sourcePath: filePath,
        weekNumber: meta.weekNumber,
        level: meta.level,
        weekTitle: meta.weekTitle,
        mode: meta.mode,
        promptLines: meta.promptLines,
        durationSec,
      });
      try {
        const res = await evaluateRecording({
          filePath: entry.videoPath,
          mimeType: 'video/mp4',
          targetText: entry.targetText,
          duration: durationSec,
        });
        await updateVideoDiaryEvaluation(entry.id, res);
        await recordSpokenUtterance(res.transcript || entry.targetText);
      } catch {
        // Offline or timeout: keep local video saved for later re-analysis.
      }
      navigation.navigate('VideoDiaryAlbum', { selectedId: entry.id, openedAt: Date.now() });
    } catch {
      setErrorMsg(rtl ? 'ذخیره ویدیو انجام نشد. دوباره امتحان کن.' : 'Could not save the video.');
    } finally {
      setIsEvaluating(false);
    }
  }, [clearTimer, navigation, rtl]);

  const stopRecording = useCallback(async () => {
    clearTimer();
    const rec = recorderRef.current;
    if (!rec) return;
    try {
      await rec.stopRecording();
    } catch {
      recorderRef.current = null;
      setIsRecording(false);
    }
  }, [clearTimer]);

  const startRecording = useCallback(async () => {
    if (isRecording || isEvaluating || !device) return;
    if (!hasPermissions) {
      await requestPermissions();
      return;
    }
    setErrorMsg('');
    try {
      const recorder = await videoOutput.createRecorder({ maxDuration: MAX_DURATION_SEC });
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsedSec(0);
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setElapsedSec(Math.min(MAX_DURATION_SEC, Math.floor((Date.now() - startedAtRef.current) / 1000)));
      }, 250);
      await recorder.startRecording(
        (filePath) => { handleFinished(filePath); },
        () => {
          clearTimer();
          recorderRef.current = null;
          setIsRecording(false);
          setErrorMsg(rtl ? 'خطا در ضبط ویدیو رخ داد.' : 'Recording failed.');
        }
      );
    } catch {
      clearTimer();
      recorderRef.current = null;
      setIsRecording(false);
      setErrorMsg(rtl ? 'دوربین آماده نیست. دوباره امتحان کن.' : 'Camera is not ready.');
    }
  }, [clearTimer, device, handleFinished, hasPermissions, isEvaluating, isRecording, requestPermissions, rtl, videoOutput]);

  return {
    device, videoOutput, hasPermissions, canRequest,
    isRecording, isEvaluating, elapsedSec, errorMsg,
    requestPermissions, startRecording, stopRecording,
  };
}
