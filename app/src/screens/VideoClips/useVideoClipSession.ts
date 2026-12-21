import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { VideoRef } from 'react-native-video';
import Sound from 'react-native-nitro-sound';

import { ensureMicPermission } from '../../services/micPermission';
import { evaluateRecording, type EvaluationResult } from '../../api/shadowing';
import { getVideoClip, recordVideoClipAttempt, type VideoClip, type VideoClipLine } from '../../api/videoClips';
import { track } from '../../services/analytics';
import {
  DEFAULT_MUTE_PADDING_MS, REC_LEAD_MS, REC_TAIL_MS, lineAt,
  type HideLevel, type LineRecording, type LineScore, type RecCommand, type Step, type SubtitleMode,
} from './videoClipHelpers';

export function useVideoClipSession(clipId?: string) {
  const [clip, setClip] = useState<VideoClip | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [step, setStep] = useState<Step>('watch');

  const videoRef = useRef<VideoRef>(null);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>('en');
  const stopAtMsRef = useRef<number | null>(null);
  const [activeCheckpoint, setActiveCheckpoint] = useState<VideoClipLine | null>(null);
  const completedCheckpointsRef = useRef<Set<number>>(new Set());

  const [qIndex, setQIndex] = useState(0); const [chosen, setChosen] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null); const [correctCount, setCorrectCount] = useState(0);
  const [speaker, setSpeaker] = useState<string | null>(null); const [hideLevel, setHideLevel] = useState<HideLevel>(0);
  const [recordings, setRecordings] = useState<Record<number, LineRecording>>({});
  const [recCommand, setRecCommand] = useState<RecCommand>('none'); const [recNonce, setRecNonce] = useState(0);
  const [playPath, setPlayPath] = useState<string | null>(null); const [recording, setRecording] = useState(false);
  const recStateRef = useRef<'idle' | 'starting' | 'recording' | 'stopping'>('idle');
  const recLineRef = useRef<number | null>(null); const recStartedAtRef = useRef(0);
  const doneLinesRef = useRef<Set<number>>(new Set()); const endedRef = useRef(false);
  const [scores, setScores] = useState<Record<number, LineScore>>({}); const [scoringDone, setScoringDone] = useState(0);

  useFocusEffect(useCallback(() => () => {
    setPaused(true);
    if (recStateRef.current !== 'idle') { recStateRef.current = 'idle'; Sound.stopRecorder().catch(() => {}); }
  }, []));
  useEffect(() => {
    if (!clipId) { setLoadError(true); return; }
    let active = true;
    getVideoClip(clipId).then((c) => { if (active) { setClip(c); track('video_clip_opened', c.id); } }).catch(() => active && setLoadError(true));
    return () => { active = false; };
  }, [clipId]);

  const lines = useMemo(() => clip?.lines ?? [], [clip]);
  const speakers = useMemo(() => {
    const counts = new Map<string, number>();
    lines.forEach((l) => counts.set(l.speaker, (counts.get(l.speaker) ?? 0) + 1));
    return [...counts.entries()].map(([name, count]) => ({
      name,
      count,
      sampleLine: lines.find((l) => l.speaker === name)?.text,
    }));
  }, [lines]);

  const suggestedSpeaker = useMemo(() => {
    const pool = speakers.filter((sp) => sp.name.toLowerCase() !== 'narrator');
    const list = pool.length ? pool : speakers;
    return list.reduce<string | null>((best, sp) => (!best || sp.count > (speakers.find((x) => x.name === best)?.count ?? 0) ? sp.name : best), null);
  }, [speakers]);

  useEffect(() => {
    if (step === 'pick' && !speaker && suggestedSpeaker) setSpeaker(suggestedSpeaker);
  }, [step, speaker, suggestedSpeaker]);

  const myLineIdx = useMemo(() => lines.map((l, i) => (l.speaker === speaker ? i : -1)).filter((i) => i >= 0), [lines, speaker]);
  const sendRec = (cmd: RecCommand) => { setRecCommand(cmd); setRecNonce((n) => n + 1); };
  const restartVideo = (play: boolean) => { stopAtMsRef.current = null; videoRef.current?.seek(0); setPositionMs(0); setPaused(!play); };
  const finishPerform = useCallback(() => { setPaused(true); setMuted(false); setStep('scoring'); }, []);

  const goToRoleplay = () => { setPaused(true); setMuted(false); setStep('pick'); };
  const goAfterWatch = () => {
    setPaused(true); setMuted(false);
    if (clip && clip.questions.length > 0) { setQIndex(0); setChosen(null); setSelected(null); setCorrectCount(0); setStep('quiz'); }
    else setStep('pick');
  };
  const answer = (idx: number) => {
    if (chosen !== null || !clip) return;
    setChosen(idx);
    if (idx === clip.questions[qIndex].answer_index) setCorrectCount((n) => n + 1);
  };
  const nextQuestion = () => {
    if (!clip) return;
    setSelected(null);
    if (qIndex + 1 < clip.questions.length) { setQIndex(qIndex + 1); setChosen(null); }
    else { track('video_clip_quiz_done', clip.id); setQIndex(clip.questions.length); }
  };

  const startPerform = async () => {
    if (!speaker || !(await ensureMicPermission())) return;
    setRecordings({}); setScores({}); doneLinesRef.current = new Set();
    recStateRef.current = 'idle'; recLineRef.current = null; endedRef.current = false;
    setMuted(false); setStep('perform'); restartVideo(true);
  };

  const onProgress = (e: { currentTime: number }) => {
    const ms = Math.round(e.currentTime * 1000);
    setPositionMs(ms);
    if (stopAtMsRef.current !== null && ms >= stopAtMsRef.current) { stopAtMsRef.current = null; setPaused(true); return; }
    if (step === 'watch' && !paused && !activeCheckpoint) {
      const cp = lines.find((l) => l.is_checkpoint && !completedCheckpointsRef.current.has(l.position) && ms >= l.end_ms);
      if (cp) { completedCheckpointsRef.current.add(cp.position); setPaused(true); setActiveCheckpoint(cp); return; }
    }
    if (step !== 'perform') return;
    const pad = clip?.mute_padding_ms ?? DEFAULT_MUTE_PADDING_MS;
    const inMyWindow = myLineIdx.some((i) => ms >= lines[i].start_ms - pad && ms <= lines[i].end_ms + pad);
    if (inMyWindow !== muted) setMuted(inMyWindow);
    const cur = recLineRef.current;
    if (cur !== null && recStateRef.current === 'recording') {
      const nextMine = myLineIdx.find((i) => i > cur);
      const stopAt = Math.min(lines[cur].end_ms + REC_TAIL_MS, nextMine !== undefined ? lines[nextMine].start_ms - REC_LEAD_MS : Infinity);
      if (ms >= stopAt) { recStateRef.current = 'stopping'; sendRec('stop_record'); }
      return;
    }
    if (recStateRef.current === 'idle') {
      const due = myLineIdx.find((i) => !doneLinesRef.current.has(i) && ms >= lines[i].start_ms - REC_LEAD_MS && ms < lines[i].end_ms);
      if (due !== undefined) { doneLinesRef.current.add(due); recLineRef.current = due; recStateRef.current = 'starting'; sendRec('start_record'); }
    }
  };

  const onEnd = () => {
    if (step !== 'perform') { setPaused(true); return; }
    endedRef.current = true;
    if (recStateRef.current === 'recording' || recStateRef.current === 'starting') { recStateRef.current = 'stopping'; sendRec('stop_record'); }
    else if (recStateRef.current === 'idle') finishPerform();
  };

  const handleRecordingStatus = useCallback((status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
    setRecording(status === 'recording');
    if (status === 'recording') {
      recStartedAtRef.current = Date.now();
      if (recStateRef.current === 'stopping') sendRec('stop_record'); else recStateRef.current = 'recording';
      return;
    }
    const line = recLineRef.current; recLineRef.current = null; recStateRef.current = 'idle'; setRecCommand('none');
    if (status === 'stopped' && filePath && line !== null) {
      const duration = Math.max(1, (Date.now() - recStartedAtRef.current) / 1000);
      setRecordings((prev) => ({ ...prev, [line]: { filePath, mimeType, duration } }));
    }
    if (endedRef.current) finishPerform();
  }, [finishPerform]);

  useEffect(() => {
    if (step !== 'scoring' || !clip || !speaker) return;
    let cancelled = false;
    (async () => {
      const result: Record<number, LineScore> = {}; let done = 0; setScoringDone(0);
      for (const i of myLineIdx) {
        const rec = recordings[i];
        if (!rec) result[i] = 'missing';
        else try {
          result[i] = await evaluateRecording({ filePath: rec.filePath, mimeType: rec.mimeType, targetText: lines[i].text, duration: rec.duration, expectedDuration: Math.max(1, (lines[i].end_ms - lines[i].start_ms) / 1000) });
        } catch { result[i] = 'error'; }
        if (cancelled) return;
        done += 1; setScoringDone(done);
      }
      const overall = myLineIdx.length ? myLineIdx.reduce((a, i) => a + (typeof result[i] === 'object' ? result[i].overall_score : 0), 0) / myLineIdx.length : 0;
      setScores(result); setStep('result'); track('video_clip_performed', clip.id);
      recordVideoClipAttempt(clip.id, speaker, overall).catch(() => {});
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const currentIdx = lineAt(lines, positionMs);
  const currentLine = currentIdx >= 0 ? lines[currentIdx] : null;
  const isMyTurn = step === 'perform' && currentLine !== null && currentLine.speaker === speaker;
  const evaluated = myLineIdx.map((i) => scores[i]).filter((r): r is EvaluationResult => typeof r === 'object');
  const overallScore = myLineIdx.length ? Math.round(myLineIdx.reduce((a, i) => a + (typeof scores[i] === 'object' ? scores[i].overall_score : 0), 0) / myLineIdx.length) : 0;
  const avg = (pick: (r: EvaluationResult) => number) => evaluated.length ? Math.round(evaluated.reduce((a, r) => a + pick(r), 0) / evaluated.length) : 0;
  const playOriginal = (line: VideoClipLine) => { setMuted(false); videoRef.current?.seek(line.start_ms / 1000); stopAtMsRef.current = line.end_ms + 150; setPaused(false); };
  const playMine = (i: number) => { const rec = recordings[i]; if (!rec) return; setPaused(true); setPlayPath(rec.filePath); sendRec('play_recording'); };

  const handleManualRecord = async () => {
    if (recording || recStateRef.current === 'recording') { recStateRef.current = 'stopping'; sendRec('stop_record'); return; }
    if (!(await ensureMicPermission())) return;
    const curIdx = currentIdx >= 0 && lines[currentIdx]?.speaker === speaker ? currentIdx : (myLineIdx.find((i) => lines[i].end_ms >= positionMs) ?? myLineIdx[0] ?? 0);
    const target = lines[curIdx];
    if (target) { videoRef.current?.seek(target.start_ms / 1000); setPositionMs(target.start_ms); setMuted(true); setPaused(false); doneLinesRef.current.add(curIdx); recLineRef.current = curIdx; recStateRef.current = 'starting'; sendRec('start_record'); }
  };
  const handleManualStop = () => {
    if (recording || recStateRef.current === 'recording' || recStateRef.current === 'starting') { recStateRef.current = 'stopping'; sendRec('stop_record'); }
    setPaused(true);
  };

  return {
    clip, loadError, setLoadError, step, setStep, videoRef, paused, setPaused, muted, positionMs,
    subtitleMode, setSubtitleMode, activeCheckpoint, setActiveCheckpoint, qIndex, chosen, selected, setSelected,
    correctCount, speaker, setSpeaker, hideLevel, setHideLevel, recordings, recCommand, recNonce, playPath,
    recording, scores, scoringDone, lines, speakers, suggestedSpeaker, myLineIdx, currentIdx, currentLine,
    isMyTurn, overallScore, avg, restartVideo, goToRoleplay, goAfterWatch, answer, nextQuestion, startPerform,
    onProgress, onEnd, handleRecordingStatus, playOriginal, playMine, handleManualRecord, handleManualStop,
  };
}
