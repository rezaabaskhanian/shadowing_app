import React, { useEffect, useState } from 'react';
import {
  Modal,
  NativeModules,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Eye,
  EyeOff,
  Layers,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';

const { SystemTts } = NativeModules;

import { FONT_FAMILY } from '../theme/typography';
import { AudioPlayer } from './AudioPlayer';
import { ensureMicPermission } from '../services/micPermission';

export interface SelfCheckLine {
  id?: string;
  speaker?: string;
  english: string;
  persian?: string;
  audioUrl?: string;
}

export interface SelfCheckHotspotGroup {
  id: string;
  title: string;
  lines: SelfCheckLine[];
}

interface FullSceneSelfCheckModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  lines: SelfCheckLine[];
  hotspots?: SelfCheckHotspotGroup[];
  initialHotspotIndex?: number;
  rtl?: boolean;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

function firstTwoWordsHint(sentence: string): string {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 2) return sentence;
  return `${words.slice(0, 2).join(' ')} • • •`;
}

/**
 * مرور و گفتنِ کلِ صحنه یا هر هات‌اسپات پشتِ سرِ هم بدون نمره‌دهی (Self-Check):
 * کاربر جملاتِ یک هات‌اسپات/صحنه را در ۳ سطح کمک (کمک‌دار، فقط فارسی، آزاد) از حفظ می‌گوید
 * و ضبط می‌کند، سپس بدون فشارِ نمره‌دهی AI می‌تواند صدای خودش را بشنود و مقایسه کند.
 */
export const FullSceneSelfCheckModal: React.FC<FullSceneSelfCheckModalProps> = ({
  visible,
  onClose,
  title,
  lines,
  hotspots,
  initialHotspotIndex = 0,
  rtl = true,
}) => {
  const [activeHotspotIdx, setActiveHotspotIdx] = useState(initialHotspotIndex);
  const [recallLevel, setRecallLevel] = useState<1 | 2 | 3>(2);
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({});
  const [showAll, setShowAll] = useState(false);
  const [recording, setRecording] = useState(false);
  const [playingBack, setPlayingBack] = useState(false);
  const [recordedPath, setRecordedPath] = useState<string | null>(null);
  const [audioCmd, setAudioCmd] = useState<'none' | 'start_record' | 'stop_record' | 'play_recording'>('none');
  const [audioNonce, setAudioNonce] = useState(0);

  const hasHotspots = !!hotspots && hotspots.length > 0;
  const safeHotspotIdx = hasHotspots
    ? Math.min(Math.max(0, activeHotspotIdx), hotspots!.length - 1)
    : 0;
  const activeLines = hasHotspots ? hotspots![safeHotspotIdx].lines : lines;

  useEffect(() => {
    if (!visible) {
      setRecording(false);
      setPlayingBack(false);
      setAudioCmd('none');
    } else {
      setActiveHotspotIdx(initialHotspotIndex);
      setRevealedMap({});
      setShowAll(false);
      setRecordedPath(null);
    }
  }, [visible, initialHotspotIndex]);

  const handleSelectHotspot = (idx: number) => {
    if (recording) return;
    setActiveHotspotIdx(idx);
    setRevealedMap({});
    setShowAll(false);
    setRecordedPath(null);
    setPlayingBack(false);
    setAudioCmd('none');
  };

  const speakLine = (text: string) => {
    if (SystemTts && typeof SystemTts.speak === 'function') {
      SystemTts.speak(text).catch(() => {});
    }
  };

  const toggleShowAll = () => {
    const next = !showAll;
    setShowAll(next);
    if (!next) setRevealedMap({});
  };

  const toggleLine = (idx: number) => {
    setRevealedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleToggleRecord = async () => {
    if (recording) {
      setAudioCmd('stop_record');
      setAudioNonce((n) => n + 1);
      setRecording(false);
      return;
    }
    const granted = await ensureMicPermission();
    if (!granted) return;
    setPlayingBack(false);
    setRecordedPath(null);
    setRecording(true);
    setAudioCmd('start_record');
    setAudioNonce((n) => n + 1);
  };

  const handleTogglePlayback = () => {
    if (!recordedPath || recording) return;
    if (playingBack) {
      setPlayingBack(false);
      setAudioCmd('none');
      setAudioNonce((n) => n + 1);
    } else {
      setPlayingBack(true);
      setAudioCmd('play_recording');
      setAudioNonce((n) => n + 1);
    }
  };

  const row = rtl && styles.rowReverse;
  const tr = rtl && styles.textRight;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <AudioPlayer
          uri={null}
          shouldPlay={false}
          actionCommand={audioCmd}
          actionNonce={audioNonce}
          loadedRecordingPath={recordedPath}
          recordingProfile="speech"
          onRecordingStatusUpdate={(status, filePath) => {
            if (status === 'stopped' && filePath) {
              setRecordedPath(filePath);
              setRecording(false);
            } else if (status === 'error') {
              setRecording(false);
            }
          }}
          onRecordedPlaybackEnd={() => setPlayingBack(false)}
        />

        <View style={styles.sheet}>
          <View style={styles.dragHandle} />

          {/* Header */}
          <View style={[styles.header, row]}>
            <View style={[styles.headerRight, row]}>
              <View style={styles.headerIconCircle}>
                <Layers size={18} color="#FF4D15" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.headerTitle, tr]} numberOfLines={1}>
                  {hasHotspots
                    ? rtl
                      ? 'حفظ و گفتن هات‌اسپات (بدون نمره)'
                      : 'Hotspot Memorization (No Score)'
                    : rtl
                    ? 'گفتن کل صحنه (بدون نمره)'
                    : 'Full-Scene Self-Check'}
                </Text>
                <Text style={[styles.headerSub, tr]} numberOfLines={1}>
                  {title
                    ? `${title} · ${rtl ? `${toFa(activeLines.length)} جمله` : `${activeLines.length} lines`}`
                    : rtl
                    ? `${toFa(activeLines.length)} جمله پشت‌سرهم`
                    : `${activeLines.length} lines in sequence`}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={10}>
              <X size={18} color="#181615" />
            </TouchableOpacity>
          </View>

          {/* Hotspot Switcher (when scene has multiple hotspots) */}
          {hasHotspots && hotspots!.length > 1 && (
            <View style={[styles.hotspotTabsWrap, row]}>
              {hotspots!.map((hs, idx) => {
                const active = idx === safeHotspotIdx;
                return (
                  <TouchableOpacity
                    key={hs.id || idx}
                    activeOpacity={0.8}
                    style={[styles.hotspotTab, active && styles.hotspotTabActive]}
                    onPress={() => handleSelectHotspot(idx)}
                  >
                    <Text
                      style={[styles.hotspotTabText, active && styles.hotspotTabTextActive]}
                      numberOfLines={1}
                    >
                      {hs.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* 3-Level Scaffolding Pills */}
          <View style={[styles.levelRow, row]}>
            {([
              { id: 1 as const, label: rtl ? '۱. کمک‌دار' : '1. Hint' },
              { id: 2 as const, label: rtl ? '۲. فقط فارسی' : '2. Cue Only' },
              { id: 3 as const, label: rtl ? '۳. آزاد (حفظی)' : '3. Pure Recall' },
            ]).map((lvl) => {
              const active = recallLevel === lvl.id;
              return (
                <TouchableOpacity
                  key={lvl.id}
                  activeOpacity={0.8}
                  style={[styles.levelPill, active && styles.levelPillActive]}
                  onPress={() => setRecallLevel(lvl.id)}
                >
                  <Text style={[styles.levelPillText, active && styles.levelPillTextActive]}>
                    {lvl.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Info & Show-All Toggle Row */}
          <View style={[styles.toolbarRow, row]}>
            <Text style={[styles.toolbarHint, tr]}>
              {rtl
                ? 'اول از حفظ بگو و ضبط کن؛ بعد جمله را باز کن و خودت چک کن'
                : 'Speak from memory first, then reveal lines to self-check'}
            </Text>
            <TouchableOpacity
              style={[styles.showAllBtn, showAll && styles.showAllBtnActive, row]}
              onPress={toggleShowAll}
              activeOpacity={0.8}
            >
              {showAll ? (
                <EyeOff size={14} color="#FFFFFF" />
              ) : (
                <Eye size={14} color="#181615" />
              )}
              <Text style={[styles.showAllText, showAll && styles.showAllTextActive]}>
                {showAll
                  ? rtl
                    ? 'مخفی کردن همه'
                    : 'Hide all'
                  : rtl
                  ? 'نمایش همه'
                  : 'Reveal all'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Lines List */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {activeLines.map((item, idx) => {
              const revealed = showAll || !!revealedMap[idx];
              return (
                <TouchableOpacity
                  key={item.id || idx}
                  activeOpacity={0.85}
                  style={styles.lineCard}
                  onPress={() => toggleLine(idx)}
                >
                  <View style={[styles.lineTopRow, row]}>
                    <View style={styles.numCircle}>
                      <Text style={styles.numText}>{rtl ? toFa(idx + 1) : idx + 1}</Text>
                    </View>
                    {!!item.speaker && (
                      <View style={styles.speakerPill}>
                        <Text style={styles.speakerText}>{item.speaker}</Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }} />
                    {revealed && (
                      <TouchableOpacity
                        hitSlop={8}
                        style={styles.speakLineBtn}
                        onPress={(e) => {
                          e.stopPropagation?.();
                          speakLine(item.english);
                        }}
                      >
                        <Volume2 size={14} color="#0E7C5B" />
                      </TouchableOpacity>
                    )}
                    <View style={[styles.eyeHintPill, row]}>
                      {revealed ? (
                        <EyeOff size={12} color="#0E7C5B" />
                      ) : (
                        <Eye size={12} color="#6B6560" />
                      )}
                      <Text style={[styles.eyeHintText, revealed && { color: '#0E7C5B' }]}>
                        {revealed
                          ? rtl
                            ? 'نمایش داده شد'
                            : 'Shown'
                          : rtl
                          ? 'لمس برای دیدن'
                          : 'Tap to reveal'}
                      </Text>
                    </View>
                  </View>

                  {!!item.persian && (recallLevel !== 3 || revealed) && (
                    <Text style={[styles.persianText, tr]}>{item.persian}</Text>
                  )}

                  {revealed ? (
                    <View style={styles.englishBox}>
                      <Text style={styles.englishText}>{item.english}</Text>
                    </View>
                  ) : (
                    <View style={styles.maskedBox}>
                      <Text style={recallLevel === 1 ? styles.hintCueText : styles.maskedDots}>
                        {recallLevel === 1
                          ? firstTwoWordsHint(item.english)
                          : recallLevel === 3
                          ? rtl
                            ? `جمله ${toFa(idx + 1)} را از حفظ بگو • • •`
                            : `Recall line ${idx + 1} from memory • • •`
                          : '• • • • • • • •'}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Bottom Dark Self-Check Dock (No AI Score) */}
          <View style={styles.darkDock}>
            <View style={[styles.dockRow, row]}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.recordBtn, recording && styles.recordBtnActive, row]}
                onPress={handleToggleRecord}
              >
                {recording ? (
                  <>
                    <Square size={15} color="#FFFFFF" fill="#FFFFFF" />
                    <Text style={styles.recordBtnText}>
                      {rtl ? 'توقف ضبط' : 'Stop'}
                    </Text>
                  </>
                ) : (
                  <>
                    <Mic size={16} color="#FFFFFF" />
                    <Text style={styles.recordBtnText}>
                      {recordedPath
                        ? rtl
                          ? 'ضبط دوباره'
                          : 'Re-record'
                        : rtl
                        ? 'شروع گفتن صحنه'
                        : 'Record Scene'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={!recordedPath || recording}
                style={[
                  styles.playMineBtn,
                  (!recordedPath || recording) && { opacity: 0.4 },
                  row,
                ]}
                onPress={handleTogglePlayback}
              >
                {playingBack ? (
                  <Pause size={15} color="#FFFFFF" fill="#FFFFFF" />
                ) : (
                  <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
                )}
                <Text style={styles.playMineText}>
                  {playingBack
                    ? rtl
                      ? 'توقف پخش'
                      : 'Pause'
                    : rtl
                    ? 'شنیدن صدای خودم'
                    : 'Play My Voice'}
                </Text>
              </TouchableOpacity>

              {recordedPath && !recording && (
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => {
                    setRecordedPath(null);
                    setPlayingBack(false);
                    setShowAll(false);
                    setRevealedMap({});
                  }}
                >
                  <RotateCcw size={16} color="#FFFFFF" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#F9F7F4',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
    paddingTop: 10,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DED8CE',
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  headerRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15.5,
    color: '#181615',
  },
  headerSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: '#6B6560',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F2EDE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotspotTabsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
    flexShrink: 0,
  },
  hotspotTab: {
    backgroundColor: '#EFECE6',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minHeight: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hotspotTabActive: {
    backgroundColor: '#181615',
  },
  hotspotTabText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#6B6560',
  },
  hotspotTabTextActive: {
    color: '#FFFFFF',
  },
  levelRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
    flexShrink: 0,
  },
  levelPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  levelPillActive: {
    backgroundColor: '#FFF0EB',
    borderColor: '#FF4D15',
  },
  levelPillText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#6B6560',
  },
  levelPillTextActive: {
    fontFamily: FONT_FAMILY.bold,
    color: '#FF4D15',
  },
  speakLineBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E9F7F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintCueText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#6B6560',
    writingDirection: 'ltr',
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  toolbarHint: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: '#6B6560',
    lineHeight: 17,
  },
  showAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFECE6',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  showAllBtnActive: {
    backgroundColor: '#181615',
  },
  showAllText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#181615',
  },
  showAllTextActive: {
    color: '#FFFFFF',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 14,
  },
  lineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 13,
    gap: 8,
  },
  lineTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  numCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#181615',
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  speakerPill: {
    backgroundColor: '#F5F2EC',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  speakerText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5,
    color: '#6B6560',
  },
  eyeHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eyeHintText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 10.5,
    color: '#6B6560',
  },
  persianText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    lineHeight: 21,
    color: '#181615',
  },
  englishBox: {
    backgroundColor: '#E9F7F1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  englishText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#0E7C5B',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  maskedBox: {
    backgroundColor: '#FAF8F4',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#DFD9CE',
    paddingVertical: 8,
    alignItems: 'center',
  },
  maskedDots: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#9C9488',
    letterSpacing: 3,
  },
  darkDock: {
    backgroundColor: '#181615',
    borderRadius: 24,
    padding: 10,
    marginTop: 6,
  },
  dockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recordBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#FF4D15',
  },
  recordBtnActive: {
    backgroundColor: '#DC2626',
  },
  recordBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  playMineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#0E7C5B',
  },
  playMineText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
  resetBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
