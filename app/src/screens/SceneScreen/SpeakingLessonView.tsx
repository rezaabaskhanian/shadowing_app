import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Languages,
  Lightbulb,
  Mic,
  PenLine,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react-native';
import { absUrl } from '../../api/config';
import {
  getSpeakingLesson,
  sendSpeakingPracticeTurn,
  updateSpeakingLessonProgress,
  type LessonPhase,
  type LessonProgress,
  type PracticeTurnResponse,
  type SpeakingLesson,
} from '../../api/speakingLesson';
import type { SeedTurn } from '../../api/conversation';
import { ensureMicPermission } from '../../services/micPermission';
import { FONT_FAMILY } from '../../theme/typography';
import { SceneJumpInCard, type JumpInAudioHandlers } from './SceneJumpInCard';

export interface LessonAudioHandlers {
  onPlaybackStatus: (
    status: 'loading' | 'playing' | 'paused' | 'finished' | 'error' | 'no_audio'
  ) => void;
  onRecordingStatus: (
    status: 'recording' | 'stopped' | 'error',
    filePath?: string,
    mimeType?: string
  ) => void;
  onRecordingMeter: (db: number, positionMs: number) => void;
}

interface SpeakingLessonViewProps {
  sceneId: string;
  sceneTitle: string;
  sceneCategory?: string;
  coverImageUri?: string;
  seedLines: SeedTurn[];
  onExit: () => void;
  onOpenShadowing: () => void;
  onOpenPaywall: () => void;
  onPlayRemoteAudio: (uri: string) => void;
  onSpeakFallbackTTS: (text: string) => void;
  onStartRecord: () => void;
  onStopRecord: () => void;
  registerAudioHandlers: (handlers: LessonAudioHandlers | null) => void;
  rtl: boolean;
}

export const SpeakingLessonView: React.FC<SpeakingLessonViewProps> = ({
  sceneId,
  sceneTitle,
  sceneCategory,
  coverImageUri,
  seedLines,
  onExit,
  onOpenShadowing,
  onOpenPaywall,
  onPlayRemoteAudio,
  onSpeakFallbackTTS,
  onStartRecord,
  onStopRecord,
  registerAudioHandlers,
  rtl,
}) => {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lesson, setLesson] = useState<SpeakingLesson | null>(null);
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [phase, setPhase] = useState<LessonPhase>('learn');

  // Phase A (Learn)
  const [patternIdx, setPatternIdx] = useState(0);

  // Phase B (Practice)
  const [promptIdx, setPromptIdx] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const [recordPhase, setRecordPhase] = useState<'idle' | 'recording' | 'evaluating'>('idle');
  const [turnResult, setTurnResult] = useState<PracticeTurnResponse | null>(null);
  const [practiceError, setPracticeError] = useState<string | null>(null);

  // Phase C (Apply) delegates audio handlers to SceneJumpInCard
  const applyHandlersRef = React.useRef<JumpInAudioHandlers | null>(null);
  const registerApplyHandlers = useCallback((h: JumpInAudioHandlers | null) => {
    applyHandlersRef.current = h;
  }, []);

  const playClip = useCallback(
    (audioUrl?: string, fallbackText?: string) => {
      if (audioUrl) {
        onPlayRemoteAudio(absUrl(audioUrl));
      } else if (fallbackText) {
        onSpeakFallbackTTS(fallbackText);
      }
    },
    [onPlayRemoteAudio, onSpeakFallbackTTS]
  );

  const loadLesson = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getSpeakingLesson(sceneId);
      setLesson(data.lesson);
      setProgress(data.progress);
      const initialPhase =
        data.progress.phase === 'completed' ? 'learn' : data.progress.phase || 'learn';
      setPhase(initialPhase);
      setPromptIdx(
        Math.min(
          data.progress.practice_index || 0,
          Math.max(0, (data.lesson.practice_prompts?.length || 1) - 1)
        )
      );
    } catch (err: any) {
      const msg = err?.message ? ` (${err.message})` : '';
      setLoadError(`آماده‌سازی درس با مشکل روبه‌رو شد.${msg}`);
    } finally {
      setLoading(false);
    }
  }, [sceneId]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  const submitVoicePractice = useCallback(
    async (filePath: string, mimeType?: string) => {
      setRecordPhase('evaluating');
      setPracticeError(null);
      try {
        const res = await sendSpeakingPracticeTurn(sceneId, {
          filePath,
          mimeType,
          promptIndex: promptIdx,
        });
        setTurnResult(res);
        if (res.tutor_reply_audio_url) {
          onPlayRemoteAudio(absUrl(res.tutor_reply_audio_url));
        } else if (res.tutor_reply_en) {
          onSpeakFallbackTTS(res.tutor_reply_en);
        }
        if (res.feedback?.type === 'correction' && res.feedback.corrected) {
          setProgress((prev) =>
            prev
              ? {
                  ...prev,
                  mistakes: [
                    ...(prev.mistakes || []),
                    {
                      question_en:
                        lesson?.practice_prompts[promptIdx]?.question_en || '',
                      user_transcript: res.transcript,
                      corrected: res.feedback.corrected || '',
                      explanation_fa: res.feedback.explanation_fa || '',
                      created_at: new Date().toISOString(),
                    },
                  ],
                }
              : prev
          );
        }
      } catch {
        setPracticeError('بررسی پاسخ ناموفق بود؛ دوباره تلاش کنید.');
      } finally {
        setRecordPhase('idle');
      }
    },
    [lesson?.practice_prompts, onPlayRemoteAudio, onSpeakFallbackTTS, promptIdx, sceneId]
  );

  const submitTextPractice = async () => {
    const clean = textDraft.trim();
    if (!clean) return;
    setRecordPhase('evaluating');
    setPracticeError(null);
    setTextDraft('');
    setTextOpen(false);
    try {
      const res = await sendSpeakingPracticeTurn(sceneId, {
        text: clean,
        promptIndex: promptIdx,
      });
      setTurnResult(res);
      if (res.tutor_reply_audio_url) {
        onPlayRemoteAudio(absUrl(res.tutor_reply_audio_url));
      } else if (res.tutor_reply_en) {
        onSpeakFallbackTTS(res.tutor_reply_en);
      }
    } catch {
      setPracticeError('ارسال پاسخ ناموفق بود.');
    } finally {
      setRecordPhase('idle');
    }
  };

  useEffect(() => {
    registerAudioHandlers({
      onPlaybackStatus: (status) => {
        if (phase === 'apply') {
          applyHandlersRef.current?.onPlaybackStatus(status);
        }
      },
      onRecordingStatus: (status, filePath, mimeType) => {
        if (phase === 'apply') {
          applyHandlersRef.current?.onRecordingStatus(status, filePath, mimeType);
          return;
        }
        if (status === 'recording') {
          setRecordPhase('recording');
          setPracticeError(null);
        } else if (status === 'stopped' && filePath) {
          submitVoicePractice(filePath, mimeType);
        } else if (status === 'error') {
          setRecordPhase('idle');
          setPracticeError('خطا در ضبط صدا');
        }
      },
      onRecordingMeter: (db, pos) => {
        if (phase === 'apply') {
          applyHandlersRef.current?.onRecordingMeter(db, pos);
        }
      },
    });
    return () => registerAudioHandlers(null);
  }, [phase, registerAudioHandlers, submitVoicePractice]);

  const startMicPractice = async () => {
    const granted = await ensureMicPermission();
    if (!granted) {
      setPracticeError('برای تمرین مکالمه اجازه میکروفون لازم است.');
      return;
    }
    setTurnResult(null);
    setPracticeError(null);
    onStartRecord();
  };

  const goToPhase = (next: LessonPhase) => {
    setPhase(next);
    updateSpeakingLessonProgress(sceneId, { phase: next }).catch(() => {});
  };

  const currentPattern = lesson?.patterns?.[patternIdx];
  const currentPrompt = lesson?.practice_prompts?.[promptIdx];

  const stepNum = phase === 'learn' ? 1 : phase === 'practice' ? 2 : 3;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Hero Header */}
      <ImageBackground
        source={coverImageUri ? { uri: coverImageUri } : undefined}
        style={styles.hero}
        imageStyle={styles.heroImg}
      >
        <View style={styles.heroScrim} />
        <View style={styles.heroTopRow}>
          <TouchableOpacity onPress={onExit} style={styles.heroIconBtn} activeOpacity={0.85}>
            <ArrowRight size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onOpenShadowing}
            style={styles.shadowSwitchPill}
            activeOpacity={0.85}
          >
            <Volume2 size={13} color="#FFFFFF" />
            <Text style={styles.shadowSwitchText}>شادویینگ دیالوگ‌ها</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroBottom}>
          <Text style={styles.heroTitle} numberOfLines={1}>
            {sceneTitle}
          </Text>
          {!!lesson?.communicative_goal_fa && (
            <Text style={styles.heroGoal} numberOfLines={1}>
              هدف: {lesson.communicative_goal_fa}
            </Text>
          )}
        </View>
      </ImageBackground>

      {/* Minimal 3-step Progress Bar */}
      {phase !== 'completed' && (
        <View style={styles.stepStrip}>
          {(['۱. یادگیری الگو', '۲. پرسش و پاسخ', '۳. مکالمه زنده'] as const).map((label, i) => {
            const active = stepNum === i + 1;
            const done = stepNum > i + 1;
            return (
              <View key={label} style={styles.stepItem}>
                <View
                  style={[
                    styles.stepBar,
                    done && styles.stepBarDone,
                    active && styles.stepBarActive,
                  ]}
                />
                <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{label}</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Body */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#FF4D15" />
          <Text style={styles.loadingText}>در حال آماده‌سازی درس هوشمند...</Text>
        </View>
      ) : loadError || !lesson ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{loadError || 'خطا در دریافت درس'}</Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={loadLesson}>
            <Text style={styles.primaryBtnText}>تلاش دوباره</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryLink} onPress={onOpenShadowing}>
            <Text style={styles.secondaryLinkText}>ورود به شادویینگ دیالوگ‌ها</Text>
          </TouchableOpacity>
        </View>
      ) : phase === 'learn' && currentPattern ? (
        <ScrollView contentContainerStyle={styles.phaseScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <View style={[styles.cardTopRow, rtl && styles.rowReverse]}>
              <View style={styles.badgePill}>
                <Sparkles size={12} color="#FF4D15" />
                <Text style={styles.badgeText}>
                  الگوی {patternIdx + 1} از {lesson.patterns.length}
                </Text>
              </View>
              <Text style={styles.cefrTag}>{lesson.cefr_level}</Text>
            </View>

            <Text style={styles.patternMain}>{currentPattern.pattern_en}</Text>
            <Text style={styles.patternMeaning}>{currentPattern.meaning_fa}</Text>

            <View style={styles.exampleBox}>
              <Text style={styles.exampleEn}>{currentPattern.example_en}</Text>
              <Text style={styles.exampleFa}>{currentPattern.example_fa}</Text>
            </View>

            <TouchableOpacity
              style={styles.listenBtn}
              onPress={() => playClip(currentPattern.audio_url, currentPattern.example_en)}
              activeOpacity={0.85}
            >
              <Volume2 size={18} color="#FF4D15" />
              <Text style={styles.listenBtnText}>شنیدن تلفظ طبیعی</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.navFooter}>
            {patternIdx > 0 && (
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => setPatternIdx((i) => Math.max(0, i - 1))}
              >
                {rtl ? <ChevronRight size={18} color="#181615" /> : <ChevronLeft size={18} color="#181615" />}
                <Text style={styles.outlineBtnText}>قبلی</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => {
                if (patternIdx + 1 < lesson.patterns.length) {
                  const next = patternIdx + 1;
                  setPatternIdx(next);
                  const np = lesson.patterns[next];
                  if (np) playClip(np.audio_url, np.example_en);
                } else {
                  goToPhase('practice');
                  const firstQ = lesson.practice_prompts[promptIdx];
                  if (firstQ) playClip(firstQ.audio_url, firstQ.question_en);
                }
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>
                {patternIdx + 1 < lesson.patterns.length ? 'الگوی بعدی' : 'شروع پرسش و پاسخ'}
              </Text>
              {rtl ? <ChevronLeft size={18} color="#FFF" /> : <ChevronRight size={18} color="#FFF" />}
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : phase === 'practice' && currentPrompt ? (
        <ScrollView contentContainerStyle={styles.phaseScroll} showsVerticalScrollIndicator={false}>
          {/* Tutor Question Card */}
          <View style={styles.card}>
            <View style={[styles.cardTopRow, rtl && styles.rowReverse]}>
              <Text style={styles.promptCounter}>
                سوال {promptIdx + 1} از {lesson.practice_prompts.length}
              </Text>
              <TouchableOpacity
                onPress={() => setShowTranslation((v) => !v)}
                style={styles.smallGhostPill}
              >
                <Languages size={13} color="#6B6560" />
                <Text style={styles.smallGhostText}>ترجمه</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.tutorQuestionEn}>{currentPrompt.question_en}</Text>
            {showTranslation && (
              <Text style={styles.tutorQuestionFa}>{currentPrompt.question_fa}</Text>
            )}

            <View style={styles.promptActionRow}>
              <TouchableOpacity
                style={styles.listenBtn}
                onPress={() => playClip(currentPrompt.audio_url, currentPrompt.question_en)}
              >
                <Volume2 size={16} color="#FF4D15" />
                <Text style={styles.listenBtnText}>پخش سوال</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.hintPill}
                onPress={() => setShowHint((v) => !v)}
              >
                <Lightbulb size={15} color="#D97706" />
                <Text style={styles.hintPillText}>راهنمایی</Text>
              </TouchableOpacity>
            </View>

            {showHint && (
              <View style={styles.hintBox}>
                <Text style={styles.hintBoxText}>
                  الگو: {currentPrompt.target_pattern}
                </Text>
                {!!currentPrompt.hint_fa && (
                  <Text style={styles.hintBoxSub}>{currentPrompt.hint_fa}</Text>
                )}
              </View>
            )}
          </View>

          {/* Learner Response & AI Feedback */}
          {turnResult && (
            <View style={styles.feedbackCard}>
              {!!turnResult.transcript && (
                <Text style={styles.userSaidText}>شما گفتید: «{turnResult.transcript}»</Text>
              )}
              <Text style={styles.tutorReplyText}>{turnResult.tutor_reply_en}</Text>

              {turnResult.feedback?.type !== 'none' && turnResult.feedback?.corrected && (
                <View style={styles.correctionBox}>
                  <Text style={styles.correctionLabel}>پیشنهاد طبیعی‌تر:</Text>
                  <Text style={styles.correctionEn}>{turnResult.feedback.corrected}</Text>
                  {!!turnResult.feedback.explanation_fa && (
                    <Text style={styles.correctionFa}>{turnResult.feedback.explanation_fa}</Text>
                  )}
                </View>
              )}

              {turnResult.feedback?.type === 'clarification' && turnResult.feedback?.explanation_fa && (
                <Text style={styles.clarifyFa}>{turnResult.feedback.explanation_fa}</Text>
              )}
            </View>
          )}

          {!!practiceError && <Text style={styles.errorText}>{practiceError}</Text>}

          {textOpen && (
            <View style={styles.textInputRow}>
              <TextInput
                style={styles.textInput}
                value={textDraft}
                onChangeText={setTextDraft}
                placeholder="پاسخ انگلیسی خودت را بنویس..."
                placeholderTextColor="#9CA3AF"
                returnKeyType="send"
                onSubmitEditing={submitTextPractice}
              />
              <TouchableOpacity style={styles.sendTextBtn} onPress={submitTextPractice}>
                <Check size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}

          {/* Voice-First Primary Action */}
          <View style={styles.micZone}>
            {turnResult && turnResult.answer_accepted && !turnResult.retry_recommended ? (
              <View style={styles.navFooter}>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={startMicPractice}
                  activeOpacity={0.85}
                >
                  <RotateCcw size={16} color="#181615" />
                  <Text style={styles.outlineBtnText}>تکرار</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.doneBtn, { flex: 1 }]}
                  onPress={() => {
                    setTurnResult(null);
                    setShowHint(false);
                    setShowTranslation(false);
                    if (promptIdx + 1 < lesson.practice_prompts.length) {
                      const next = promptIdx + 1;
                      setPromptIdx(next);
                      const nq = lesson.practice_prompts[next];
                      if (nq) playClip(nq.audio_url, nq.question_en);
                    } else {
                      goToPhase('apply');
                    }
                  }}
                >
                  <Text style={styles.doneBtnText}>
                    {promptIdx + 1 < lesson.practice_prompts.length
                      ? 'سوال بعدی'
                      : 'ورود به مکالمه زنده'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.micControlsWrap}>
                <TouchableOpacity
                  style={[
                    styles.bigMicBtn,
                    recordPhase === 'recording' && styles.bigMicRecording,
                  ]}
                  onPress={recordPhase === 'recording' ? onStopRecord : startMicPractice}
                  disabled={recordPhase === 'evaluating'}
                  activeOpacity={0.85}
                >
                  {recordPhase === 'evaluating' ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : recordPhase === 'recording' ? (
                    <Square size={24} color="#FFFFFF" fill="#FFFFFF" />
                  ) : (
                    <Mic size={28} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
                <Text style={styles.micHint}>
                  {recordPhase === 'evaluating'
                    ? 'معلم در حال بررسی پاسخ شما...'
                    : recordPhase === 'recording'
                    ? 'در حال ضبط... برای ارسال دوباره لمس کن'
                    : 'دکمه را بزن و به انگلیسی جواب بده'}
                </Text>

                <TouchableOpacity
                  onPress={() => setTextOpen((v) => !v)}
                  style={styles.quietModeLink}
                >
                  <PenLine size={13} color="#6B6560" />
                  <Text style={styles.quietModeText}>
                    {textOpen ? 'بستن کیبورد' : 'الان نمی‌توانم حرف بزنم (تایپ)'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      ) : phase === 'apply' ? (
        <View style={styles.applyContainer}>
          <SceneJumpInCard
            scenarioId={sceneId}
            sceneTitle={sceneTitle}
            sceneCategory={sceneCategory}
            seedLines={seedLines}
            onClose={() => goToPhase('completed')}
            onOpenPaywall={onOpenPaywall}
            onPlayAudio={onPlayRemoteAudio}
            onStartRecord={onStartRecord}
            onStopRecord={onStopRecord}
            registerAudioHandlers={registerApplyHandlers}
          />
          <TouchableOpacity
            style={styles.finishApplyBtn}
            onPress={() => goToPhase('completed')}
            activeOpacity={0.85}
          >
            <Check size={16} color="#FFFFFF" />
            <Text style={styles.finishApplyText}>پایان گفتگو و مشاهده خلاصه درس</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* End of Lesson Summary (Section 9) */
        <ScrollView contentContainerStyle={styles.phaseScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.summaryCard}>
            <View style={styles.awardCircle}>
              <Award size={30} color="#0E7C5B" />
            </View>
            <Text style={styles.summaryTitle}>عالی! این موقعیت را تمرین کردی</Text>
            <Text style={styles.summaryGoal}>{lesson.communicative_goal_fa}</Text>

            <View style={styles.summarySection}>
              <Text style={styles.summarySectionTitle}>الگوهایی که یاد گرفتی:</Text>
              {lesson.patterns.map((p) => (
                <View key={p.id} style={styles.summaryPatternRow}>
                  <Check size={14} color="#0E7C5B" />
                  <Text style={styles.summaryPatternText}>{p.pattern_en}</Text>
                </View>
              ))}
            </View>

            {progress && progress.mistakes.length > 0 && (
              <View style={styles.summarySection}>
                <Text style={styles.summarySectionTitle}>نکات اصلاحی مفید برای دفعه بعد:</Text>
                {progress.mistakes.slice(0, 2).map((m, i) => (
                  <View key={i} style={styles.summaryMistakeBox}>
                    <Text style={styles.correctionEn}>{m.corrected}</Text>
                    {!!m.explanation_fa && (
                      <Text style={styles.correctionFa}>{m.explanation_fa}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={onExit} activeOpacity={0.85}>
            <Text style={styles.primaryBtnText}>بازگشت به خانه</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryLink} onPress={onOpenShadowing}>
            <Text style={styles.secondaryLinkText}>تمرین شادویینگ دیالوگ‌های صحنه</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF7F2' },
  rowReverse: { flexDirection: 'row-reverse' },
  hero: {
    height: 190,
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 20) + 8 : 48,
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: '#181615',
  },
  heroImg: { resizeMode: 'cover' },
  heroScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(24, 22, 21, 0.48)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(24, 22, 21, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadowSwitchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(24, 22, 21, 0.65)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  shadowSwitchText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#FFFFFF' },
  heroBottom: { alignItems: 'flex-end' },
  heroTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#FFFFFF' },
  heroGoal: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#F3EFEA', marginTop: 2 },
  stepStrip: {
    flexDirection: 'row-reverse',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  stepItem: { flex: 1, gap: 5 },
  stepBar: { height: 4, borderRadius: 999, backgroundColor: '#E5DFD5' },
  stepBarActive: { backgroundColor: '#FF4D15' },
  stepBarDone: { backgroundColor: '#0E7C5B' },
  stepLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#6B6560',
    textAlign: 'center',
  },
  stepLabelActive: { fontFamily: FONT_FAMILY.bold, color: '#FF4D15' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  loadingText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#6B6560' },
  phaseScroll: { padding: 16, gap: 14, paddingBottom: 32 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 10,
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF0EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#FF4D15' },
  cefrTag: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#6B6560' },
  patternMain: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615', textAlign: 'left' },
  patternMeaning: { fontFamily: FONT_FAMILY.medium, fontSize: 14, color: '#6B6560', textAlign: 'right' },
  exampleBox: {
    backgroundColor: '#FAF7F2',
    borderRadius: 14,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  exampleEn: { fontFamily: FONT_FAMILY.semiBold, fontSize: 15, color: '#181615', textAlign: 'left' },
  exampleFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#6B6560', textAlign: 'right' },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFF0EB',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignSelf: 'center',
  },
  listenBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#FF4D15' },
  navFooter: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FF4D15',
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 20,
  },
  primaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 18,
  },
  outlineBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615' },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0E7C5B',
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 20,
  },
  doneBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  secondaryLink: { alignItems: 'center', paddingVertical: 10 },
  secondaryLinkText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#6B6560' },
  promptCounter: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#6B6560' },
  smallGhostPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FAF7F2',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smallGhostText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#6B6560' },
  tutorQuestionEn: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: '#181615', textAlign: 'left' },
  tutorQuestionFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560', textAlign: 'right' },
  promptActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  hintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 999,
  },
  hintPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#B45309' },
  hintBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 4,
  },
  hintBoxText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615', textAlign: 'left' },
  hintBoxSub: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560', textAlign: 'right' },
  feedbackCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 8,
  },
  userSaidText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560', textAlign: 'right' },
  tutorReplyText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#0E7C5B', textAlign: 'left' },
  correctionBox: {
    backgroundColor: '#FFF5F0',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  correctionLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#FF4D15', textAlign: 'right' },
  correctionEn: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615', textAlign: 'left' },
  correctionFa: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560', textAlign: 'right' },
  clarifyFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#D97706', textAlign: 'right' },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#DC2626', textAlign: 'center' },
  textInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  textInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    fontFamily: FONT_FAMILY.medium,
    color: '#181615',
    textAlign: 'left',
  },
  sendTextBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micZone: { marginTop: 6 },
  micControlsWrap: { alignItems: 'center', gap: 10 },
  bigMicBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  bigMicRecording: { backgroundColor: '#DC2626' },
  micHint: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: '#6B6560', textAlign: 'center' },
  quietModeLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6 },
  quietModeText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  applyContainer: { flex: 1, paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  finishApplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0E7C5B',
    borderRadius: 999,
    height: 48,
  },
  finishApplyText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#FFFFFF' },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    gap: 12,
  },
  awardCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E9F7F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: '#181615', textAlign: 'center' },
  summaryGoal: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560', textAlign: 'center' },
  summarySection: { width: '100%', gap: 6, marginTop: 6 },
  summarySectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#181615', textAlign: 'right' },
  summaryPatternRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryPatternText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#181615' },
  summaryMistakeBox: {
    backgroundColor: '#FFF5F0',
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
});
