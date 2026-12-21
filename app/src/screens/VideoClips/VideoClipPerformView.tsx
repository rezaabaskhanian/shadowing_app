import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AudioLines, Mic, Pause, Play, Square, Volume2 } from 'lucide-react-native';

import { MicPulseRing } from '../../components/ListeningPulse';
import { FONT_FAMILY } from '../../theme/typography';

interface VideoClipPerformViewProps {
  speaker?: string;
  lineText: string;
  isMyTurn: boolean;
  recording: boolean;
  showCountdown: boolean;
  countdownSec: number;
  autoRecSec?: number;
  rtl: boolean;
  onReplayLine?: () => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const VideoClipPerformView: React.FC<VideoClipPerformViewProps> = ({
  speaker,
  lineText,
  isMyTurn,
  recording,
  showCountdown,
  countdownSec,
  autoRecSec,
  rtl,
  onReplayLine,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const showAutoTimer = isMyTurn && recording && typeof autoRecSec === 'number' && autoRecSec > 0;
  const pillText = isMyTurn
    ? (rtl ? 'نوبت توست · الان بخوان' : 'Your turn · Read now')
    : (rtl ? `${speaker} در حال صحبت` : `${speaker} speaking`);

  return (
    <View style={styles.wrap}>
      <View style={[styles.statusRow, rr]}>
        {!!speaker && (
          <View style={[styles.speakingPill, isMyTurn && styles.myTurnPill, rr]}>
            <AudioLines size={13} color={isMyTurn ? '#B8320A' : '#0E7C5B'} strokeWidth={2.2} />
            <Text style={[styles.speakingText, isMyTurn && styles.myTurnText]}>{pillText}</Text>
          </View>
        )}

        {showAutoTimer ? (
          <Text style={styles.autoTimerText}>
            {rtl ? `ضبط خودکار · ${toFa(autoRecSec)} ثانیه` : `Auto-rec · ${autoRecSec}s`}
          </Text>
        ) : showCountdown ? (
          <View style={styles.countdownPill}>
            <Text style={styles.countdownText}>
              {rtl ? `نوبت تو تا ${toFa(countdownSec)} ثانیه` : `Your turn in ${countdownSec}s`}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.spacer} />

      <View style={[styles.lineCard, isMyTurn && styles.lineCardActive]}>
        <View style={[styles.cardTop, rr]}>
          <Text style={[styles.speaker, isMyTurn && styles.speakerActive]}>
            {speaker ? (isMyTurn ? `${speaker} · Your Turn` : speaker) : ''}
          </Text>
          {onReplayLine && (
            <TouchableOpacity style={styles.replayCircle} onPress={onReplayLine} hitSlop={8} activeOpacity={0.75}>
              <Volume2 size={16} color="#3F3B37" />
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.lineText}>{lineText}</Text>

        {isMyTurn && recording && (
          <View style={styles.autoHintWrap}>
            <Text style={[styles.autoHintText, ta]}>
              {rtl
                ? 'میکروفون خودکار روشن شد، پس از خواندن متوقف می‌شود'
                : 'Mic turned on automatically, stops when you finish'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

interface VideoClipPerformFooterProps {
  paused: boolean;
  recording: boolean;
  stepCount: number;
  doneIndexes: boolean[];
  activeStepIdx: number;
  bottomInset: number;
  rtl: boolean;
  onTogglePlay: () => void;
  onToggleRecord: () => void;
  onStop: () => void;
}

export const VideoClipPerformFooter: React.FC<VideoClipPerformFooterProps> = ({
  paused,
  recording,
  stepCount,
  doneIndexes,
  activeStepIdx,
  bottomInset,
  rtl,
  onTogglePlay,
  onToggleRecord,
  onStop,
}) => {
  const total = Math.max(1, stepCount);

  return (
    <View style={[styles.footer, { paddingBottom: Math.max(bottomInset, 14) + 8 }]}>
      <View style={[styles.progressRow, rtl && styles.rowReverse]}>
        {Array.from({ length: total }).map((_, i) => (
          <View key={i} style={[styles.seg, doneIndexes[i] && styles.segDone, i === activeStepIdx && !doneIndexes[i] && styles.segActive]} />
        ))}
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity style={styles.pauseBtn} onPress={onTogglePlay} activeOpacity={0.82}>
          {paused ? <Play size={20} color="#181615" fill="#181615" style={{ marginLeft: 2 }} /> : <Pause size={20} color="#181615" />}
        </TouchableOpacity>
        <View style={styles.micWrap}>
          <MicPulseRing active={recording} size={66} color="#E84C22" />
          <TouchableOpacity style={styles.micBtn} onPress={onToggleRecord} activeOpacity={0.86}>
            {recording ? <Square size={22} color="#FFFFFF" strokeWidth={2.5} /> : <Mic size={26} color="#FFFFFF" strokeWidth={2.2} />}
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.stopPill} onPress={onStop} activeOpacity={0.82}>
          <Text style={styles.stopText}>{rtl ? 'پایان' : 'Finish'}</Text>
        </TouchableOpacity>
      </View>

      {recording && (
        <Text style={styles.footerRecHint}>
          {rtl
            ? 'در حال ضبط خودکار · اگر زودتر تمام شد ضربه بزنید'
            : 'Auto-recording · Tap to finish early'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { flex: 1, paddingTop: 10 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  speakingPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E7F0EE', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  myTurnPill: { backgroundColor: '#FCEEE8' },
  speakingText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#0E7C5B' },
  myTurnText: { color: '#B8320A' },
  autoTimerText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  countdownPill: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  countdownText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A' },
  spacer: { height: 56 },
  lineCard: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 20, gap: 12,
    shadowColor: '#181615', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2,
  },
  lineCardActive: { borderWidth: 2, borderColor: '#DC5A36' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  speaker: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#6B6560', writingDirection: 'ltr' },
  speakerActive: { color: '#B8320A' },
  replayCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  lineText: { fontFamily: FONT_FAMILY.bold, fontSize: 22, lineHeight: 33, color: '#181615', writingDirection: 'ltr', textAlign: 'left' },
  autoHintWrap: { borderTopWidth: 1, borderTopColor: '#EFECE6', paddingTop: 12, marginTop: 4 },
  autoHintText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  footer: { backgroundColor: '#FAF8F5', paddingHorizontal: 18, paddingTop: 12, gap: 14 },
  progressRow: { flexDirection: 'row', gap: 6 },
  seg: { flex: 1, height: 4, borderRadius: 999, backgroundColor: '#EAE5DC' },
  segDone: { backgroundColor: '#0E7C5B' },
  segActive: { backgroundColor: '#E84C22' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pauseBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center' },
  micWrap: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center' },
  micBtn: {
    width: 66, height: 66, borderRadius: 33, backgroundColor: '#E84C22', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E84C22', shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  stopPill: { minWidth: 66, height: 44, borderRadius: 22, backgroundColor: '#F2EFEA', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  stopText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
  footerRecHint: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#B8320A', textAlign: 'center' },
});
