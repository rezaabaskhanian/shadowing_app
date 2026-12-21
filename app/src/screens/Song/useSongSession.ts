import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import TrackPlayer, { Event, State } from 'react-native-track-player';
import Sound from 'react-native-nitro-sound';
import * as RNFS from '@dr.pogodin/react-native-fs';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';

import { absUrl } from '../../api/config';
import { getSong, type Song } from '../../api/songs';
import { useMemorizeLevel } from '../../components/SongMemorize';
import { track } from '../../services/analytics';
import { ensureTrackPlayerSetup } from '../../services/audio/trackPlayerSetup';
import { ensureMicPermission } from '../../services/micPermission';
import { addTake, exportTake, getTake, type SongTake } from '../../services/songTakes';
import type { SongMode } from './SongHeader';

const SONG_TRACK_ID = 'song';
const RATES = [0.75, 1, 1.25];
const BACKING_VOLUME_ON_REPLAY = 0.6;
export type SingStep = 'idle' | 'recording' | 'recorded' | 'replaying';

async function waitUntilPlaying(timeoutMs = 15000): Promise<boolean> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const { state } = await TrackPlayer.getPlaybackState();
    if (state === State.Playing) return true;
    if (state === State.Error) return false;
    await new Promise<void>((r) => setTimeout(r, 80));
  }
  return false;
}

export function useSongSession(songId?: string, takeId?: string) {
  const [song, setSong] = useState<Song | null>(null); const [loadError, setLoadError] = useState(false);
  const [mode, setMode] = useState<SongMode>('listen'); const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false); const [positionMs, setPositionMs] = useState(0);
  const [rate, setRate] = useState(1); const [showAllFa, setShowAllFa] = useState(false);
  const [shownFa, setShownFa] = useState<Set<number>>(new Set()); const [singStep, setSingStep] = useState<SingStep>('idle');
  const [memorize, setMemorize] = useMemorizeLevel(songId); const [micDenied, setMicDenied] = useState(false);
  const [starting, setStarting] = useState(false); const [exporting, setExporting] = useState(false);
  const [exportedTo, setExportedTo] = useState<string | null>(null); const [trackWidth, setTrackWidth] = useState(1);
  const recRef = useRef<{ path: string; offsetMs: number; startedAt: number } | null>(null);
  const takeRef = useRef<SongTake | null>(null); const singStepRef = useRef<SingStep>('idle'); singStepRef.current = singStep;
  const scrollRef = useRef<ScrollView>(null); const lineY = useRef<Record<number, number>>({});
  const pageY = useRef(0); const scrollY = useRef(0); const viewH = useRef(0);
  const followRef = useRef(true); const lastActive = useRef(-1);
  const positionSV = useSharedValue(0); const playingSV = useSharedValue(false);

  useFrameCallback((frame) => {
    if (playingSV.value && frame.timeSincePreviousFrame) positionSV.value += frame.timeSincePreviousFrame;
  });

  useEffect(() => {
    if (!songId) { setLoadError(true); return; }
    let active = true;
    getSong(songId).then((s) => { if (active) { setSong(s); track('song_opened', s.id); } }).catch(() => active && setLoadError(true));
    return () => { active = false; };
  }, [songId]);
  useEffect(() => {
    if (!takeId) return;
    getTake(takeId).then((tk) => { if (tk) { takeRef.current = tk; setExportedTo(tk.exportedPath ?? null); setMode('sing'); setSingStep('recorded'); } });
  }, [takeId]);

  const loadTrack = useCallback(async (url: string) => {
    if (!song) return;
    await ensureTrackPlayerSetup();
    if (loadedUrl === url) { await TrackPlayer.seekTo(0); return; }
    await TrackPlayer.reset();
    await TrackPlayer.add({ id: SONG_TRACK_ID, url: absUrl(url), title: song.title, artist: song.artist || undefined, artwork: song.cover_url ? absUrl(song.cover_url) : undefined });
    setLoadedUrl(url);
  }, [song, loadedUrl]);

  useEffect(() => { if (song) loadTrack(song.audio_url).catch(() => setLoadError(true)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [song]);

  const stopRecording = useCallback(async () => {
    await TrackPlayer.pause().catch(() => {});
    try {
      const path = await Sound.stopRecorder(); const rec = recRef.current;
      if (rec && song) {
        takeRef.current = await addTake(path || rec.path, { songId: song.id, title: song.title, artist: song.artist, coverUrl: song.cover_url, offsetMs: rec.offsetMs, durationMs: Math.max(500, Date.now() - rec.startedAt) });
        setExportedTo(null);
      }
      setSingStep('recorded'); track('song_sing_recorded', song?.id);
    } catch { setSingStep('idle'); }
  }, [song]);
  const stopReplay = useCallback(async () => { await TrackPlayer.pause().catch(() => {}); await TrackPlayer.setVolume(1).catch(() => {}); await Sound.stopPlayer().catch(() => {}); setSingStep('recorded'); }, []);
  const stopReplayRef = useRef(stopReplay); stopReplayRef.current = stopReplay;

  useEffect(() => {
    const pSub = TrackPlayer.addEventListener(Event.PlaybackProgressUpdated, (d) => {
      const ms = Math.round(d.position * 1000); positionSV.value = ms; setPositionMs(ms);
      const tk = takeRef.current;
      if (singStepRef.current === 'replaying' && tk && ms >= tk.offsetMs + tk.durationMs) stopReplayRef.current();
    });
    const sSub = TrackPlayer.addEventListener(Event.PlaybackState, (d) => { playingSV.value = d.state === State.Playing; setPlaying(d.state === State.Playing); });
    const eSub = TrackPlayer.addEventListener(Event.PlaybackQueueEnded, () => {
      playingSV.value = false; setPlaying(false);
      if (singStepRef.current === 'recording') stopRecording(); else if (singStepRef.current === 'replaying') stopReplay();
    });
    return () => { pSub.remove(); sSub.remove(); eSub.remove(); };
  }, [positionSV, playingSV, stopRecording, stopReplay]);

  useFocusEffect(useCallback(() => () => {
    TrackPlayer.pause().catch(() => {}); TrackPlayer.setVolume(1).catch(() => {}); Sound.stopPlayer().catch(() => {});
    if (singStepRef.current === 'recording') Sound.stopRecorder().catch(() => {});
  }, []));

  const cycleRate = async () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(next); await TrackPlayer.setRate(next).catch(() => {});
  };
  const seekToMs = async (ms: number) => {
    if (!song || mode !== 'listen') return;
    if (loadedUrl !== song.audio_url) await loadTrack(song.audio_url);
    const target = Math.max(0, Math.min(song.duration_seconds * 1000, ms));
    followRef.current = true; lastActive.current = -1;
    await TrackPlayer.seekTo(target / 1000); positionSV.value = target; setPositionMs(target);
  };
  const togglePlay = async () => {
    if (!song) return;
    if (playing) { await TrackPlayer.pause(); return; }
    if (loadedUrl !== song.audio_url) await loadTrack(song.audio_url);
    if (positionMs >= song.duration_seconds * 1000 - 300) await TrackPlayer.seekTo(0);
    followRef.current = true; await TrackPlayer.play(); track('song_played', song.id);
  };
  const playFrom = async (startMs: number) => {
    if (!song || mode !== 'listen') return;
    if (loadedUrl !== song.audio_url) await loadTrack(song.audio_url);
    followRef.current = true; await TrackPlayer.seekTo(startMs / 1000);
    positionSV.value = startMs; setPositionMs(startMs); if (!playing) await TrackPlayer.play();
  };
  const switchMode = async (m: SongMode) => {
    if (m === mode || singStep === 'recording' || starting) return;
    await TrackPlayer.pause().catch(() => {}); await Sound.stopPlayer().catch(() => {}); await TrackPlayer.setVolume(1).catch(() => {});
    if (singStep === 'replaying') setSingStep('recorded');
    setMode(m); positionSV.value = 0; setPositionMs(0); lastActive.current = -1;
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };
  const startSinging = async () => {
    if (!song?.instrumental_url || starting) return;
    if (!(await ensureMicPermission())) { setMicDenied(true); return; }
    setMicDenied(false); setStarting(true);
    try {
      await Sound.stopPlayer().catch(() => {}); await loadTrack(song.instrumental_url);
      await TrackPlayer.setVolume(1).catch(() => {}); await TrackPlayer.seekTo(0); await TrackPlayer.play();
      if (!(await waitUntilPlaying())) return;
      const path = `${RNFS.CachesDirectoryPath}/song_rec_${Date.now()}.m4a`;
      try { await Sound.startRecorder(path, undefined, false); } catch { await TrackPlayer.pause().catch(() => {}); setMicDenied(true); return; }
      const { position } = await TrackPlayer.getProgress();
      recRef.current = { path, offsetMs: Math.round(position * 1000), startedAt: Date.now() };
      followRef.current = true; lastActive.current = -1; setSingStep('recording'); track('song_sing_started', song.id);
    } finally { setStarting(false); }
  };
  const replayMine = async () => {
    const tk = takeRef.current; if (!tk || !song?.instrumental_url || starting) return;
    setStarting(true);
    try {
      await loadTrack(song.instrumental_url); await TrackPlayer.setVolume(BACKING_VOLUME_ON_REPLAY).catch(() => {});
      await TrackPlayer.seekTo(tk.offsetMs / 1000); await TrackPlayer.play();
      if (!(await waitUntilPlaying())) return;
      try { await Sound.startPlayer(tk.path); } catch { await TrackPlayer.pause().catch(() => {}); return; }
      followRef.current = true; lastActive.current = -1; setSingStep('replaying'); track('song_sing_replayed', song.id);
    } finally { setStarting(false); }
  };
  const saveToPhone = async () => {
    const tk = takeRef.current; if (!tk || exporting) return;
    setExporting(true);
    try { setExportedTo(await exportTake(tk)); track('song_take_exported', tk.songId); } catch {} finally { setExporting(false); }
  };

  const lines = song?.lines ?? [];
  const activeIdx = playing || positionMs > 0 ? lines.findIndex((l) => positionMs >= l.start_ms && positionMs < l.end_ms + 250) : -1;
  const upcomingIdx = memorize === 100 && (playing || positionMs > 0) ? lines.findIndex((l) => positionMs >= l.start_ms - 1200 && positionMs < l.start_ms) : -1;
  const longestLine = Math.max(1, ...lines.map((l) => l.text.length));
  const toggleFa = (i: number) => setShownFa((p) => { const n = new Set(p); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const prevLine = () => {
    const idx = lines.findIndex((l) => positionMs >= l.start_ms && positionMs < l.end_ms + 250);
    if (idx >= 0 && positionMs - lines[idx].start_ms > 1000) return seekToMs(lines[idx].start_ms);
    const before = [...lines].reverse().find((l) => l.start_ms < positionMs - 300 && l !== lines[idx]);
    return seekToMs(before ? before.start_ms : 0);
  };
  const nextLine = () => { const after = lines.find((l) => l.start_ms > positionMs + 100); if (after) seekToMs(after.start_ms); };
  useEffect(() => {
    if (activeIdx < 0 || activeIdx === lastActive.current || !followRef.current) return;
    lastActive.current = activeIdx;
    const ly = lineY.current[activeIdx]; if (ly === undefined) return;
    const y = pageY.current + ly; const top = scrollY.current;
    const isSing = singStep === 'recording' || singStep === 'replaying';
    if (isSing || y < top + 40 || y > top + viewH.current - 160) scrollRef.current?.scrollTo({ y: Math.max(0, y - (isSing ? 120 : 160)), animated: true });
  }, [activeIdx, singStep]);

  return {
    song, loadError, mode, playing, positionMs, rate, showAllFa, setShowAllFa, shownFa, toggleFa,
    singStep, memorize, setMemorize, micDenied, starting, exporting, exportedTo,
    trackWidth, setTrackWidth, scrollRef, lineY, pageY, scrollY, viewH, followRef, positionSV,
    lines, activeIdx, upcomingIdx, longestLine, cycleRate, seekToMs, togglePlay, playFrom,
    prevLine, nextLine, switchMode, startSinging, stopRecording, replayMine, stopReplay, saveToPhone,
  };
}
