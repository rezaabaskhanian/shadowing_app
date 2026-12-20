import React, { useRef, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Video, { type VideoRef } from 'react-native-video';
import { Pause, Play, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react-native';

import { evaluateRecording } from '../../api/shadowing';
import { toFileUri, updateVideoDiaryEvaluation, type VideoDiaryEntry } from '../../services/videoDiaryStorage';
import { FONT_FAMILY } from '../../theme/typography';
import { formatNum } from '../Path/pathHelpers';

interface VideoDiaryPlayerModalProps {
  entry: VideoDiaryEntry | null;
  rtl: boolean;
  onClose: () => void;
  onUpdated: (entry: VideoDiaryEntry) => void;
  onDelete: (id: string) => void;
}

const wordChipStyle = (status: 'ok' | 'weak' | 'missing') =>
  status === 'ok'
    ? { bg: '#DCFCE7', fg: '#0E7C5B' }
    : status === 'weak'
      ? { bg: '#FEF3C7', fg: '#B45309' }
      : { bg: '#FEE2E2', fg: '#DC2626' };

export const VideoDiaryPlayerModal: React.FC<VideoDiaryPlayerModalProps> = ({
  entry, rtl, onClose, onUpdated, onDelete,
}) => {
  const videoRef = useRef<VideoRef>(null);
  const [paused, setPaused] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!entry) return null;
  const ev = entry.evaluation;
  const words = ev?.words || [];

  const handleReplay = () => {
    videoRef.current?.seek(0);
    setCurrentTime(0);
    setPaused(false);
  };

  const handleReEvaluate = async () => {
    if (analyzing) return;
    setAnalyzing(true);
    setErrorMsg('');
    try {
      const res = await evaluateRecording({
        filePath: entry.videoPath,
        mimeType: 'video/mp4',
        targetText: entry.targetText,
        duration: entry.durationSec,
      });
      const updated = await updateVideoDiaryEvaluation(entry.id, res);
      if (updated) onUpdated(updated);
    } catch {
      setErrorMsg(rtl ? 'تحلیل انجام نشد. اتصال اینترنت را بررسی کن.' : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <Modal visible={Boolean(entry)} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={[styles.header, rtl && styles.rowReverse]}>
          <TouchableOpacity style={styles.iconBtn} onPress={onClose} activeOpacity={0.8}>
            <X size={20} color="#181615" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {rtl ? `هفته ${formatNum(entry.weekNumber, true)} · ${entry.weekTitle}` : `Week ${entry.weekNumber} · ${entry.weekTitle}`}
          </Text>
          <View style={styles.iconSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={styles.videoCard}>
            <Video
              ref={videoRef}
              source={{ uri: toFileUri(entry.videoPath) }}
              style={styles.video}
              resizeMode="cover"
              paused={paused}
              repeat={false}
              onProgress={(e) => setCurrentTime(e.currentTime)}
              onEnd={() => setPaused(true)}
            />
            <View style={styles.videoControls}>
              <TouchableOpacity style={styles.ctrlBtn} onPress={() => setPaused((p) => !p)}>
                {paused ? <Play size={18} color="#FFFFFF" /> : <Pause size={18} color="#FFFFFF" />}
              </TouchableOpacity>
              <TouchableOpacity style={styles.ctrlBtn} onPress={handleReplay}>
                <RotateCcw size={17} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.card}>
            <View style={[styles.scoreRow, rtl && styles.rowReverse]}>
              <Text style={styles.sectionTitle}>{rtl ? 'دقت کلی این ویدیو' : 'Overall accuracy'}</Text>
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreBadgeText}>
                  {ev ? `${formatNum(ev.overallScore, rtl)}٪` : rtl ? 'تحلیل نشده' : 'Pending'}
                </Text>
              </View>
            </View>
            {ev && (
              <View style={[styles.metricsRow, rtl && styles.rowReverse]}>
                <Text style={styles.metricText}>{rtl ? `تلفظ: ${formatNum(ev.pronunciationScore, true)}٪` : `Pronunciation: ${ev.pronunciationScore}%`}</Text>
                <Text style={styles.metricText}>{rtl ? `روانی: ${formatNum(ev.fluencyScore, true)}٪` : `Fluency: ${ev.fluencyScore}%`}</Text>
              </View>
            )}
          </View>

          <View style={styles.card}>
            <Text style={[styles.sectionTitle, rtl ? styles.textRight : styles.textLeft]}>
              {rtl ? 'بررسی کلمه‌به‌کلمه' : 'Word breakdown'}
            </Text>
            {words.length > 0 ? (
              <View style={styles.chipsWrap}>
                {words.map((w, idx) => {
                  const palette = wordChipStyle(w.status);
                  const active = typeof w.start === 'number' && typeof w.end === 'number' && w.end > 0 && currentTime >= w.start && currentTime <= w.end + 0.15;
                  return (
                    <View key={`${w.word}-${idx}`} style={[styles.wordChip, { backgroundColor: palette.bg }, active && styles.wordChipActive]}>
                      <Text style={[styles.wordChipText, { color: palette.fg }]}>{w.word}</Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={[styles.muted, rtl ? styles.textRight : styles.textLeft]}>
                {rtl ? 'برای دیدن رنگ سبز و قرمز کلمات، تحلیل مجدد را بزن.' : 'Tap re-analyze to see word colors.'}
              </Text>
            )}
            {!!ev?.transcript && (
              <View style={styles.transcriptBox}>
                <Text style={[styles.transcriptLabel, rtl ? styles.textRight : styles.textLeft]}>{rtl ? 'آنچه شنیده شد:' : 'Transcript:'}</Text>
                <Text style={styles.transcriptText}>{ev.transcript}</Text>
              </View>
            )}
          </View>

          {!!errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <View style={[styles.actionsRow, rtl && styles.rowReverse]}>
            <TouchableOpacity style={styles.primaryAction} onPress={handleReEvaluate} disabled={analyzing}>
              {analyzing ? <ActivityIndicator color="#FFFFFF" size="small" /> : (
                <><RefreshCw size={16} color="#FFFFFF" /><Text style={styles.primaryActionText}>{rtl ? 'تحلیل مجدد' : 'Re-analyze'}</Text></>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteAction} onPress={() => onDelete(entry.id)}>
              <Trash2 size={16} color="#DC2626" />
              <Text style={styles.deleteActionText}>{rtl ? 'حذف ویدیو' : 'Delete'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  root: { flex: 1, backgroundColor: '#FAF8F5', paddingTop: 44 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12 },
  headerTitle: { flex: 1, fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615', textAlign: 'center', marginHorizontal: 8 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  iconSpacer: { width: 38 },
  body: { paddingHorizontal: 16, paddingBottom: 34, gap: 12 },
  videoCard: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#181615', height: 340, position: 'relative' },
  video: { width: '100%', height: '100%' },
  videoControls: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 12 },
  ctrlBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(24,22,21,0.72)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#EFECE6', padding: 14, gap: 9 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615' },
  scoreBadge: { backgroundColor: '#E9F7F1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  scoreBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#0E7C5B' },
  metricsRow: { flexDirection: 'row', gap: 16 },
  metricText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#57534E' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  wordChip: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, borderWidth: 1.5, borderColor: 'transparent' },
  wordChipActive: { borderColor: '#181615' },
  wordChipText: { fontFamily: FONT_FAMILY.medium, fontSize: 14 },
  muted: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#78716C' },
  transcriptBox: { backgroundColor: '#FAF8F5', borderRadius: 12, padding: 10, gap: 4 },
  transcriptLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#78716C' },
  transcriptText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, color: '#181615', textAlign: 'left' },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#DC2626', textAlign: 'center' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  primaryAction: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F24E1E', borderRadius: 14, paddingVertical: 13 },
  primaryActionText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#FFFFFF' },
  deleteAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FEE2E2', borderRadius: 14, paddingVertical: 13, paddingHorizontal: 16 },
  deleteActionText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5, color: '#DC2626' },
});
