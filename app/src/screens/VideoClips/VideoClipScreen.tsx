import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mic } from 'lucide-react-native';

import { COLORS, SPACING } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { useLanguage } from '../../data/i18n';
import { AudioPlayer } from '../../components/AudioPlayer';
import { CheckpointPracticeModal } from './CheckpointPracticeModal';
import { VideoClipHeader } from './VideoClipHeader';
import { VideoClipPlayerBox } from './VideoClipPlayerBox';
import { VideoClipWatchCta } from './VideoClipWatchCta';
import { VideoClipWatchView } from './VideoClipWatchView';
import { VideoClipQuizFooter, VideoClipQuizView } from './VideoClipQuizView';
import { VideoClipPickView } from './VideoClipPickView';
import { VideoClipPerformFooter, VideoClipPerformView } from './VideoClipPerformView';
import { VideoClipResultFooter, VideoClipResultView } from './VideoClipResultView';
import { LEVEL_LABEL_KEY, maskLine, scoreVerdictKey, type Step } from './videoClipHelpers';
import { useVideoClipSession } from './useVideoClipSession';

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const formatSec = (sec: number) => `${toFa(Math.floor(sec / 60))}:${toFa(String(Math.round(sec % 60)).padStart(2, '0'))}`;

export const VideoClipScreen: React.FC = () => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const s = useVideoClipSession(route.params?.clipId);

  if (s.loadError) return (
    <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
      <Text style={styles.muted}>{t('videoClipsLoadError')}</Text>
      <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.8}><Text style={styles.link}>{t('topicSpeakingOtherTopics')}</Text></TouchableOpacity>
    </View>
  );
  if (!s.clip) return <View style={[styles.container, styles.center]}><ActivityIndicator color={COLORS.primary} /></View>;

  const { clip, step, lines, myLineIdx, currentLine, isMyTurn, positionMs, speaker } = s;
  const quizTotal = clip.questions.length;
  const question = clip.questions[s.qIndex];
  const levelLabel = t(LEVEL_LABEL_KEY[clip.level] ?? 'levelBeginner');
  const num = (n: number) => (rtl ? toFa(n) : String(n));
  const metaWatch = [levelLabel, clip.duration_seconds ? formatSec(clip.duration_seconds) : ''].filter(Boolean).join(' · ');
  const metaPick = [levelLabel, `${num(s.speakers.length)} ${rtl ? 'شخصیت' : 'roles'}`].join(' · ');
  const headerLabel: Record<Step, string> = {
    watch: metaWatch, quiz: rtl ? 'درک مطلب' : 'Quiz', pick: metaPick, perform: '', scoring: '',
    result: speaker ? (rtl ? `نتیجه‌ی نقش‌خوانی · ${speaker}` : `Result · ${speaker}`) : '',
  };
  const headerRight = step === 'quiz' && question
    ? `${num(s.qIndex + 1)} / ${num(quizTotal)}`
    : step === 'perform' && myLineIdx.length
      ? (rtl ? `جمله‌ی ${num(Math.min(myLineIdx.length, myLineIdx.filter((i) => s.recordings[i]).length + 1))} از ${num(myLineIdx.length)}` : `${Math.min(myLineIdx.length, myLineIdx.filter((i) => s.recordings[i]).length + 1)} of ${myLineIdx.length}`)
      : undefined;

  const showVideo = step === 'watch' || step === 'perform' || step === 'result';
  const videoHeight = Math.round(((width - 32) * 9) / 16);
  const nextMine = myLineIdx.find((i) => !s.recordings[i] && lines[i].start_ms > positionMs);
  const msToTurn = nextMine !== undefined ? lines[nextMine].start_ms - positionMs : Infinity;
  const showCountdown = step === 'perform' && !isMyTurn && msToTurn > 0 && msToTurn <= 3000;
  const doneCount = myLineIdx.filter((i) => s.recordings[i]).length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <AudioPlayer uri={null} shouldPlay={false} actionCommand={s.recCommand} actionNonce={s.recNonce} loadedRecordingPath={s.playPath} recordingProfile="speech" onRecordingStatusUpdate={s.handleRecordingStatus} />
      <VideoClipHeader title={clip.title} label={headerLabel[step]} rightText={headerRight} rtl={rtl} onClose={() => navigation.goBack()} />
      <VideoClipPlayerBox
        videoRef={s.videoRef} videoUrl={clip.video_url} height={videoHeight} visible={showVideo}
        isWatch={step === 'watch'} paused={s.paused} muted={s.muted} positionMs={positionMs}
        durationSec={clip.duration_seconds} onTogglePlay={() => s.setPaused((p) => !p)}
        onProgress={s.onProgress} onEnd={s.onEnd} onError={() => s.setLoadError(true)}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {step === 'watch' && (
          <VideoClipWatchView
            speaker={currentLine?.speaker} enText={currentLine?.text} faText={currentLine?.translation_fa}
            subtitleMode={s.subtitleMode} summary={clip.description_fa} quizCount={quizTotal} rtl={rtl}
            onChangeSubtitle={s.setSubtitleMode} onOpenQuiz={s.goAfterWatch}
          />
        )}
        {step === 'quiz' && (
          <VideoClipQuizView
            question={question} chosen={s.chosen} selected={s.selected}
            correctCount={s.correctCount} quizTotal={quizTotal} rtl={rtl} onSelect={s.setSelected}
          />
        )}
        {step === 'pick' && (
          <VideoClipPickView
            speakers={s.speakers} selectedSpeaker={speaker} suggestedSpeaker={s.suggestedSpeaker}
            hideLevel={s.hideLevel} rtl={rtl} onSelectSpeaker={s.setSpeaker} onSelectHideLevel={s.setHideLevel}
          />
        )}
        {step === 'perform' && (
          <VideoClipPerformView
            speaker={currentLine?.speaker}
            lineText={currentLine ? (isMyTurn ? (s.hideLevel === 100 ? currentLine.translation_fa || '…' : s.hideLevel ? maskLine(currentLine.text, s.hideLevel) : currentLine.text) : (s.hideLevel < 100 ? currentLine.text : '…')) : ''}
            isMyTurn={isMyTurn} recording={s.recording} showCountdown={showCountdown}
            countdownSec={Math.ceil(msToTurn / 1000)}
            autoRecSec={currentLine && isMyTurn && s.recording ? Math.max(0, Math.ceil((currentLine.end_ms - positionMs) / 1000)) : undefined}
            rtl={rtl} onReplayLine={currentLine ? () => s.playOriginal(currentLine) : undefined}
          />
        )}
        {step === 'scoring' && (
          <View style={styles.scoringCard}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.muted}>{t('videoClipScoring').replace('{done}', num(s.scoringDone)).replace('{total}', num(myLineIdx.length))}</Text>
          </View>
        )}
        {step === 'result' && (
          <VideoClipResultView
            speaker={speaker} overallScore={s.overallScore} verdict={t(scoreVerdictKey(s.overallScore))}
            pronScore={s.avg((r) => r.pronunciation_score)} fluencyScore={s.avg((r) => r.fluency_score)}
            doneCount={doneCount} totalCount={myLineIdx.length} rtl={rtl}
            lines={myLineIdx.map((i) => {
              const r = s.scores[i]; const isObj = typeof r === 'object';
              return { index: i, text: lines[i].text, translationFa: lines[i].translation_fa, score: isObj ? r.overall_score : undefined, missing: r === 'missing', error: r === 'error', weakWordIndexes: isObj && !r.is_estimated ? (r.words ?? []).filter((w) => w.status !== 'ok').map((w) => w.index) : undefined, hasRecording: Boolean(s.recordings[i]) };
            })}
            onPlayOriginal={(i) => s.playOriginal(lines[i])} onPlayMine={s.playMine}
          />
        )}
      </ScrollView>

      {step === 'watch' && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
          <VideoClipWatchCta rtl={rtl} quizCount={quizTotal} onStartRoleplay={s.goToRoleplay} onReplay={() => s.restartVideo(true)} onOpenQuiz={s.goAfterWatch} />
        </View>
      )}
      {step === 'quiz' && (
        <VideoClipQuizFooter
          hasQuestion={Boolean(question)} chosen={s.chosen} selected={s.selected} bottomInset={insets.bottom} rtl={rtl}
          onCheckOrNext={() => (s.chosen === null ? s.selected !== null && s.answer(s.selected) : s.nextQuestion())}
          onSkip={s.nextQuestion} onToPick={() => s.setStep('pick')} onWatchAgain={() => { s.setStep('watch'); s.restartVideo(true); }}
        />
      )}
      {step === 'pick' && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
          <TouchableOpacity style={[styles.primaryBtn, !speaker && styles.disabled]} onPress={s.startPerform} disabled={!speaker} activeOpacity={0.86}>
            <Mic size={18} color="#FFFFFF" strokeWidth={2.3} />
            <Text style={styles.primaryText}>{speaker ? t('videoClipStartAs').replace('{name}', speaker) : t('videoClipStartPerform')}</Text>
          </TouchableOpacity>
          <Text style={styles.note}>{t('videoClipMicNote')}</Text>
        </View>
      )}
      {step === 'perform' && (
        <VideoClipPerformFooter
          paused={s.paused} recording={s.recording} stepCount={myLineIdx.length}
          doneIndexes={myLineIdx.map((i) => Boolean(s.recordings[i]))}
          activeStepIdx={myLineIdx.findIndex((i) => isMyTurn && i === s.currentIdx)}
          bottomInset={insets.bottom} rtl={rtl} onTogglePlay={() => s.setPaused((p) => !p)}
          onToggleRecord={s.handleManualRecord} onStop={s.handleManualStop}
        />
      )}
      {step === 'result' && (
        <VideoClipResultFooter bottomInset={insets.bottom} rtl={rtl} onRetry={s.startPerform} onChangeSpeaker={() => { s.setPaused(true); s.setStep('pick'); }} />
      )}

      <CheckpointPracticeModal visible={!!s.activeCheckpoint} clipId={clip.id} line={s.activeCheckpoint} onResumeVideo={() => { s.setActiveCheckpoint(null); s.setPaused(false); }} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  center: { alignItems: 'center', justifyContent: 'center', gap: 10 },
  content: { paddingHorizontal: 18, paddingBottom: 20, flexGrow: 1 },
  scoringCard: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', padding: 36, alignItems: 'center', gap: 14, marginTop: 24 },
  footer: { backgroundColor: '#FAF8F5', paddingHorizontal: 18, paddingTop: 10, gap: 8 },
  primaryBtn: { height: 54, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#FFFFFF' },
  note: { fontFamily: FONT_FAMILY.regular, fontSize: 12, color: '#6B6560', textAlign: 'center' },
  disabled: { opacity: 0.45 },
  muted: { fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#6B6560' },
  link: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: COLORS.primary },
});
