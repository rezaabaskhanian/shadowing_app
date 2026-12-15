import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { evaluateRecording, type EvaluationResult } from '../../api/shadowing';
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
import { COLORS } from '../../theme/colors';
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

type PracticeVisualState =
  | 'idle'
  | 'recording'
  | 'processing'
  | 'accepted'
  | 'correction'
  | 'clarification'
  | 'error';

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
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lesson, setLesson] = useState<SpeakingLesson | null>(null);
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [phase, setPhase] = useState<LessonPhase>('learn');

  // Phase A (Learn) state + optional pronunciation check
  const [patternIdx, setPatternIdx] = useState(0);
  const [learnRecordPhase, setLearnRecordPhase] = useState<'idle' | 'recording' | 'scoring'>('idle');
  const [learnEval, setLearnEval] = useState<EvaluationResult | null>(null);
  const [learnEvalError, setLearnEvalError] = useState<string | null>(null);
  const learnRecordStartRef = useRef(0);

  // Phase B (Practice) state
  const [promptIdx, setPromptIdx] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const [recordPhase, setRecordPhase] = useState<'idle' | 'recording' | 'evaluating'>('idle');
  const [turnResult, setTurnResult] = useState<PracticeTurnResponse | null>(null);
  const [practiceError, setPracticeError] = useState<string | null>(null);

  // Phase C (Apply) delegates audio handlers to SceneJumpInCard
  const applyHandlersRef = useRef<JumpInAudioHandlers | null>(null);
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
  const playClipRef = useRef(playClip);
  playClipRef.current = playClip;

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
      const nextPromptIdx = Math.min(
        data.progress.practice_index || 0,
        Math.max(0, (data.lesson.practice_prompts?.length || 1) - 1)
      );
      setPromptIdx(nextPromptIdx);

      // پخش خودکار صدای اولین الگو یا سوال هنگام ورود تا کاربر بلافاصله بشنود
      if (initialPhase === 'learn' && data.lesson.patterns?.[0]) {
        const p0 = data.lesson.patterns[0];
        playClipRef.current(p0.audio_url, p0.example_en);
      } else if (initialPhase === 'practice' && data.lesson.practice_prompts?.[nextPromptIdx]) {
        const q0 = data.lesson.practice_prompts[nextPromptIdx];
        playClipRef.current(q0.audio_url, q0.question_en);
      }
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

  const currentPattern = lesson?.patterns?.[patternIdx];
  const currentPrompt = lesson?.practice_prompts?.[promptIdx];

  // Phase A: optional pronunciation evaluation on the example sentence
  const submitLearnVoice = useCallback(
    async (filePath: string, mimeType?: string) => {
      const targetText = currentPattern?.example_en?.trim();
      if (!targetText) {
        setLearnRecordPhase('idle');
        return;
      }
      setLearnRecordPhase('scoring');
      setLearnEvalError(null);
      const duration = Math.max(1, Math.round((Date.now() - learnRecordStartRef.current) / 1000));
      try {
        const res = await evaluateRecording({
          filePath,
          mimeType,
          targetText,
          duration,
        });
        setLearnEval(res);
      } catch {
        setLearnEvalError('بررسی تلفظ ناموفق بود؛ می‌توانید ادامه دهید یا دوباره بگوئید.');
      } finally {
        setLearnRecordPhase('idle');
      }
    },
    [currentPattern?.example_en]
  );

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
                      question_en: lesson?.practice_prompts[promptIdx]?.question_en || '',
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
        if (phase === 'learn') {
          if (status === 'recording') {
            learnRecordStartRef.current = Date.now();
            setLearnRecordPhase('recording');
            setLearnEvalError(null);
          } else if (status === 'stopped' && filePath) {
            submitLearnVoice(filePath, mimeType);
          } else if (status === 'error') {
            setLearnRecordPhase('idle');
            setLearnEvalError('خطا در ضبط صدا');
          }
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
  }, [phase, registerAudioHandlers, submitLearnVoice, submitVoicePractice]);

  const startLearnMic = async () => {
    const granted = await ensureMicPermission();
    if (!granted) {
      setLearnEvalError('برای تمرین تلفظ اجازه میکروفون لازم است.');
      return;
    }
    setLearnEval(null);
    setLearnEvalError(null);
    onStartRecord();
  };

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

  const advanceLearnPattern = () => {
    if (!lesson) return;
    setLearnEval(null);
    setLearnEvalError(null);
    setLearnRecordPhase('idle');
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
  };

  const practiceVisualState: PracticeVisualState =
    recordPhase === 'recording'
      ? 'recording'
      : recordPhase === 'evaluating'
      ? 'processing'
      : practiceError
      ? 'error'
      : turnResult
      ? turnResult.feedback?.type === 'clarification'
        ? 'clarification'
        : turnResult.feedback?.type === 'correction' || !turnResult.answer_accepted
        ? 'correction'
        : 'accepted'
      : 'idle';

  const stepNum = phase === 'learn' ? 1 : phase === 'practice' ? 2 : 3;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Compact Scene Header (consistent across all phases) */}
      <ImageBackground
        source={coverImageUri ? { uri: coverImageUri } : undefined}
        style={[
          styles.hero,
          { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 20) + 6 : 44) },
        ]}
        imageStyle={styles.heroImg}
      >
        <View style={styles.heroScrim} />
        <View style={styles.heroTopRow}>
          <TouchableOpacity onPress={onExit} style={styles.heroIconBtn} activeOpacity={0.85}>
            <ArrowRight size={18} color={COLORS.white} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onOpenShadowing}
            style={styles.shadowSwitchPill}
            activeOpacity={0.85}
          >
            <Volume2 size={13} color={COLORS.white} />
            <Text style={styles.shadowSwitchText}>شادویینگ دیالوگ‌ها</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroBottom}>
          <Text style={styles.heroTitle} numberOfLines={1}>
            {sceneTitle}
          </Text>
          {!!lesson?.communicative_goal_fa && (
            <Text style={styles.heroGoal} numberOfLines={1}>
              {lesson.communicative_goal_fa}
            </Text>
          )}
        </View>
      </ImageBackground>

      {/* Compact 3-Step Lesson Progress Indicator */}
      {phase !== 'completed' && (
        <View style={styles.stepStrip}>
          {(['۱. یادگیری', '۲. تمرین', '۳. مکالمه'] as const).map((label, i) => {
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

      {/* Main Content Area */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>در حال آماده‌سازی درس...</Text>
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
        <View style={styles.phaseContainer}>
          <ScrollView
            contentContainerStyle={styles.phaseScroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Dominant Single Pattern Card */}
            <View style={styles.card}>
              <View style={[styles.cardTopRow, rtl && styles.rowReverse]}>
                <View style={styles.badgePill}>
                  <Sparkles size={12} color={COLORS.primary} />
                  <Text style={styles.badgeText}>
                    الگوی {patternIdx + 1} از {lesson.patterns.length}
                  </Text>
                </View>
                <Text style={styles.cefrTag}>{lesson.cefr_level}</Text>
              </View>

              <Text style={styles.patternMain}>{currentPattern.pattern_en}</Text>
              <Text style={styles.patternMeaning}>{currentPattern.meaning_fa}</Text>

              <View style={styles.exampleBox}>
                {learnEval?.words && learnEval.words.length > 0 ? (
                  <View style={styles.scoredWordsWrap}>
                    {learnEval.words.map((w, idx) => (
                      <Text
                        key={idx}
                        style={[
                          styles.scoredWord,
                          {
                            color:
                              w.score >= 70
                                ? COLORS.tertiary
                                : w.score >= 45
                                ? COLORS.warning
                                : COLORS.error,
                          },
                        ]}
                      >
                        {w.word}{' '}
                      </Text>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.exampleEn}>{currentPattern.example_en}</Text>
                )}
                <Text style={styles.exampleFa}>{currentPattern.example_fa}</Text>
              </View>

              {learnEval && (
                <View
                  style={[
                    styles.learnEvalPill,
                    learnEval.overall_score >= 65
                      ? styles.learnEvalPass
                      : styles.learnEvalRetry,
                  ]}
                >
                  <Text
                    style={[
                      styles.learnEvalText,
                      {
                        color:
                          learnEval.overall_score >= 65
                            ? COLORS.tertiary
                            : COLORS.primary,
                      },
                    ]}
                  >
                    {learnEval.overall_score >= 65
                      ? `عالی! تلفظت واضح بود (${Math.round(learnEval.overall_score)}٪)`
                      : `نمره تلفظ: ${Math.round(learnEval.overall_score)}٪ — می‌توانی یک بار دیگر بگوئی`}
                  </Text>
                </View>
              )}

              {!!learnEvalError && <Text style={styles.errorText}>{learnEvalError}</Text>}

              <TouchableOpacity
                style={styles.listenBtn}
                onPress={() => playClip(currentPattern.audio_url, currentPattern.example_en)}
                activeOpacity={0.85}
              >
                <Volume2 size={16} color={COLORS.primary} />
                <Text style={styles.listenBtnText}>دوباره گوش بده</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Learn Footer: Primary = Repeat with Mic, Secondary = Skip / Next */}
          <View style={[styles.bottomActionBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                learnRecordPhase === 'recording' && styles.bigMicRecording,
              ]}
              onPress={learnRecordPhase === 'recording' ? onStopRecord : startLearnMic}
              disabled={learnRecordPhase === 'scoring'}
              activeOpacity={0.85}
            >
              {learnRecordPhase === 'scoring' ? (
                <>
                  <ActivityIndicator size="small" color={COLORS.white} />
                  <Text style={styles.primaryBtnText}>در حال بررسی تلفظ...</Text>
                </>
              ) : learnRecordPhase === 'recording' ? (
                <>
                  <Square size={16} color={COLORS.white} fill={COLORS.white} />
                  <Text style={styles.primaryBtnText}>توقف ضبط</Text>
                </>
              ) : (
                <>
                  <Mic size={18} color={COLORS.white} />
                  <Text style={styles.primaryBtnText}>
                    {learnEval ? 'تکرار دوباره با میکروفون' : 'تکرار با میکروفون'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.learnSecondaryRow}>
              {patternIdx > 0 ? (
                <TouchableOpacity
                  onPress={() => {
                    setLearnEval(null);
                    setLearnEvalError(null);
                    setPatternIdx((i) => Math.max(0, i - 1));
                  }}
                  style={styles.secondaryLink}
                >
                  <Text style={styles.secondaryLinkText}>الگوی قبلی</Text>
                </TouchableOpacity>
              ) : (
                <View />
              )}

              <TouchableOpacity onPress={advanceLearnPattern} style={styles.nextTextBtn}>
                <Text style={styles.nextTextBtnLabel}>
                  {patternIdx + 1 < lesson.patterns.length
                    ? learnEval
                      ? 'الگوی بعدی'
                      : 'رد شدن و الگوی بعدی'
                    : 'شروع تمرین مکالمه'}
                </Text>
                {rtl ? (
                  <ChevronLeft size={16} color={COLORS.text} />
                ) : (
                  <ChevronRight size={16} color={COLORS.text} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : phase === 'practice' && currentPrompt ? (
        <View style={styles.phaseContainer}>
          <ScrollView
            contentContainerStyle={styles.phaseScroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* AI Tutor Question Card */}
            <View style={styles.card}>
              <View style={[styles.cardTopRow, rtl && styles.rowReverse]}>
                <Text style={styles.promptCounter}>
                  سوال {promptIdx + 1} از {lesson.practice_prompts.length}
                </Text>
                <View style={styles.inlinePillsRow}>
                  <TouchableOpacity
                    onPress={() => setShowHint((v) => !v)}
                    style={styles.smallGhostPill}
                  >
                    <Lightbulb size={13} color={COLORS.warning} />
                    <Text style={styles.smallGhostText}>راهنمایی</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setShowTranslation((v) => !v)}
                    style={styles.smallGhostPill}
                  >
                    <Languages size={13} color={COLORS.muted} />
                    <Text style={styles.smallGhostText}>ترجمه</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.tutorQuestionEn}>{currentPrompt.question_en}</Text>
              {showTranslation && (
                <Text style={styles.tutorQuestionFa}>{currentPrompt.question_fa}</Text>
              )}

              <TouchableOpacity
                style={styles.listenBtn}
                onPress={() => playClip(currentPrompt.audio_url, currentPrompt.question_en)}
                activeOpacity={0.85}
              >
                <Volume2 size={16} color={COLORS.primary} />
                <Text style={styles.listenBtnText}>پخش سوال</Text>
              </TouchableOpacity>

              {showHint && (
                <View style={styles.hintBox}>
                  <Text style={styles.hintBoxText}>{currentPrompt.target_pattern}</Text>
                  {!!currentPrompt.hint_fa && (
                    <Text style={styles.hintBoxSub}>{currentPrompt.hint_fa}</Text>
                  )}
                </View>
              )}
            </View>

            {/* Inline Feedback Card (all visual states inside the same lesson screen) */}
            {(practiceVisualState === 'accepted' ||
              practiceVisualState === 'correction' ||
              practiceVisualState === 'clarification') &&
              turnResult && (
                <View
                  style={[
                    styles.feedbackCard,
                    practiceVisualState === 'accepted' && styles.feedbackAccepted,
                    practiceVisualState === 'correction' && styles.feedbackCorrection,
                    practiceVisualState === 'clarification' && styles.feedbackClarify,
                  ]}
                >
                  {!!turnResult.transcript && (
                    <Text style={styles.userSaidText}>
                      شما گفتید: «{turnResult.transcript}»
                    </Text>
                  )}

                  <Text
                    style={[
                      styles.tutorReplyText,
                      practiceVisualState !== 'accepted' && { color: COLORS.text },
                    ]}
                  >
                    {turnResult.tutor_reply_en}
                  </Text>

                  {practiceVisualState === 'correction' && turnResult.feedback?.corrected && (
                    <View style={styles.correctionBox}>
                      <Text style={styles.correctionLabel}>پیشنهاد طبیعی‌تر:</Text>
                      <Text style={styles.correctionEn}>{turnResult.feedback.corrected}</Text>
                      {!!turnResult.feedback.explanation_fa && (
                        <Text style={styles.correctionFa}>
                          {turnResult.feedback.explanation_fa}
                        </Text>
                      )}
                    </View>
                  )}

                  {practiceVisualState === 'clarification' &&
                    !!turnResult.feedback?.explanation_fa && (
                      <Text style={styles.clarifyFa}>{turnResult.feedback.explanation_fa}</Text>
                    )}
                </View>
              )}

            {practiceVisualState === 'error' && !!practiceError && (
              <View style={[styles.feedbackCard, styles.feedbackError]}>
                <Text style={styles.errorText}>{practiceError}</Text>
              </View>
            )}

            {textOpen && (
              <View style={styles.textInputRow}>
                <TextInput
                  style={styles.textInput}
                  value={textDraft}
                  onChangeText={setTextDraft}
                  placeholder="پاسخ انگلیسی خودت را بنویس..."
                  placeholderTextColor={COLORS.muted}
                  returnKeyType="send"
                  onSubmitEditing={submitTextPractice}
                />
                <TouchableOpacity style={styles.sendTextBtn} onPress={submitTextPractice}>
                  <Check size={18} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {/* Bottom Voice-First Interaction Area */}
          <View style={[styles.micBottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
            {practiceVisualState === 'accepted' ||
            (practiceVisualState === 'correction' && !turnResult?.retry_recommended) ? (
              <View style={styles.navFooter}>
                <TouchableOpacity
                  style={styles.outlineBtn}
                  onPress={startMicPractice}
                  activeOpacity={0.85}
                >
                  <RotateCcw size={16} color={COLORS.text} />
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
                    practiceVisualState === 'recording' && styles.bigMicRecording,
                  ]}
                  onPress={
                    practiceVisualState === 'recording' ? onStopRecord : startMicPractice
                  }
                  disabled={practiceVisualState === 'processing'}
                  activeOpacity={0.85}
                >
                  {practiceVisualState === 'processing' ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : practiceVisualState === 'recording' ? (
                    <Square size={24} color={COLORS.white} fill={COLORS.white} />
                  ) : (
                    <Mic size={30} color={COLORS.white} />
                  )}
                </TouchableOpacity>

                <Text style={styles.micHint}>
                  {practiceVisualState === 'processing'
                    ? 'معلم در حال بررسی پاسخ...'
                    : practiceVisualState === 'recording'
                    ? 'در حال ضبط... برای ارسال لمس کن'
                    : practiceVisualState === 'correction' ||
                      practiceVisualState === 'clarification'
                    ? 'دوباره بگو یا برای عبور به بعدی بزن'
                    : 'دکمه را بزن و به انگلیسی جواب بده'}
                </Text>

                <View style={styles.practiceSecondaryRow}>
                  <TouchableOpacity
                    onPress={() => setTextOpen((v) => !v)}
                    style={styles.quietModeLink}
                  >
                    <PenLine size={13} color={COLORS.muted} />
                    <Text style={styles.quietModeText}>
                      {textOpen ? 'بستن کیبورد' : 'نوشتن با کیبورد'}
                    </Text>
                  </TouchableOpacity>

                  {(practiceVisualState === 'correction' ||
                    practiceVisualState === 'clarification') && (
                    <TouchableOpacity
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
                      style={styles.quietModeLink}
                    >
                      <Text style={[styles.quietModeText, { color: COLORS.primary }]}>
                        ادامه به سوال بعد
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          </View>
        </View>
      ) : phase === 'apply' ? (
        <View
          style={[
            styles.applyContainer,
            { paddingBottom: Math.max(insets.bottom, 14) },
          ]}
        >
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
            <Check size={16} color={COLORS.white} />
            <Text style={styles.finishApplyText}>پایان گفتگو و مشاهده نتیجه</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* End of Lesson Summary (Real Backend Data Only) */
        <ScrollView
          contentContainerStyle={[
            styles.phaseScroll,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summaryCard}>
            <View style={styles.awardCircle}>
              <Award size={30} color={COLORS.tertiary} />
            </View>
            <Text style={styles.summaryTitle}>عالی! این مکالمه را کامل کردی</Text>
            {!!lesson.communicative_goal_fa && (
              <Text style={styles.summaryGoal}>{lesson.communicative_goal_fa}</Text>
            )}

            <View style={styles.summarySection}>
              <Text style={styles.summarySectionTitle}>الگوهایی که تمرین کردی:</Text>
              {lesson.patterns.map((p) => (
                <View key={p.id} style={styles.summaryPatternRow}>
                  <Check size={14} color={COLORS.tertiary} />
                  <Text style={styles.summaryPatternText}>{p.pattern_en}</Text>
                </View>
              ))}
            </View>

            {progress && progress.mistakes.length > 0 && (
              <View style={styles.summarySection}>
                <Text style={styles.summarySectionTitle}>اصلاح‌های مفید برای دفعه بعد:</Text>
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
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  rowReverse: { flexDirection: 'row-reverse' },
  hero: {
    height: 152,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.text,
  },
  heroImg: { resizeMode: 'cover' },
  heroScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(24, 22, 21, 0.50)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  shadowSwitchText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11, color: COLORS.white },
  heroBottom: { alignItems: 'flex-end' },
  heroTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: COLORS.white },
  heroGoal: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#F3EFEA', marginTop: 2 },
  stepStrip: {
    flexDirection: 'row-reverse',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  stepItem: { flex: 1, gap: 4 },
  stepBar: { height: 4, borderRadius: 999, backgroundColor: COLORS.surfaceHighest },
  stepBarActive: { backgroundColor: COLORS.primary },
  stepBarDone: { backgroundColor: COLORS.tertiary },
  stepLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
  },
  stepLabelActive: { fontFamily: FONT_FAMILY.bold, color: COLORS.primary },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  loadingText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: COLORS.muted },
  phaseContainer: { flex: 1 },
  phaseScroll: { padding: 16, gap: 12, paddingBottom: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: COLORS.primary },
  cefrTag: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: COLORS.muted },
  patternMain: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: COLORS.text, textAlign: 'left' },
  patternMeaning: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 14,
    color: COLORS.muted,
    textAlign: 'right',
  },
  exampleBox: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exampleEn: { fontFamily: FONT_FAMILY.semiBold, fontSize: 15.5, color: COLORS.text, textAlign: 'left' },
  exampleFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: COLORS.muted, textAlign: 'right' },
  scoredWordsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  scoredWord: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5 },
  learnEvalPill: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  learnEvalPass: { backgroundColor: COLORS.tertiaryLight },
  learnEvalRetry: { backgroundColor: COLORS.primaryLight },
  learnEvalText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, textAlign: 'center' },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    alignSelf: 'center',
  },
  listenBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: COLORS.primary },
  bottomActionBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8,
    backgroundColor: COLORS.background,
  },
  learnSecondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  nextTextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  nextTextBtnLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: COLORS.text },
  navFooter: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 20,
  },
  primaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: COLORS.white },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 18,
  },
  outlineBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: COLORS.text },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.tertiary,
    borderRadius: 999,
    height: 52,
    paddingHorizontal: 20,
  },
  doneBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: COLORS.white },
  secondaryLink: { alignItems: 'center', paddingVertical: 8 },
  secondaryLinkText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: COLORS.muted },
  promptCounter: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: COLORS.muted },
  inlinePillsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  smallGhostPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.background,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  smallGhostText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: COLORS.muted },
  tutorQuestionEn: { fontFamily: FONT_FAMILY.bold, fontSize: 19, color: COLORS.text, textAlign: 'left' },
  tutorQuestionFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: COLORS.muted, textAlign: 'right' },
  hintBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 4,
  },
  hintBoxText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: COLORS.text, textAlign: 'left' },
  hintBoxSub: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: COLORS.muted, textAlign: 'right' },
  feedbackCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  feedbackAccepted: { borderColor: '#A7F3D0', backgroundColor: '#F6FEF9' },
  feedbackCorrection: { borderColor: '#FFD6C9' },
  feedbackClarify: { borderColor: '#FDE68A', backgroundColor: '#FFFDF5' },
  feedbackError: { borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  userSaidText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: COLORS.muted, textAlign: 'right' },
  tutorReplyText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: COLORS.tertiary, textAlign: 'left' },
  correctionBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  correctionLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: COLORS.primary, textAlign: 'right' },
  correctionEn: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: COLORS.text, textAlign: 'left' },
  correctionFa: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: COLORS.muted, textAlign: 'right' },
  clarifyFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: COLORS.warning, textAlign: 'right' },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: COLORS.error, textAlign: 'center' },
  textInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    fontFamily: FONT_FAMILY.medium,
    color: COLORS.text,
    textAlign: 'left',
  },
  sendTextBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBottomBar: {
    paddingHorizontal: 16,
    paddingTop: 8,
    backgroundColor: COLORS.background,
  },
  micControlsWrap: { alignItems: 'center', gap: 8 },
  bigMicBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  bigMicRecording: { backgroundColor: COLORS.error },
  micHint: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: COLORS.muted, textAlign: 'center' },
  practiceSecondaryRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  quietModeLink: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  quietModeText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: COLORS.muted },
  applyContainer: { flex: 1, paddingHorizontal: 16, gap: 10 },
  finishApplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.tertiary,
    borderRadius: 999,
    height: 48,
  },
  finishApplyText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: COLORS.white },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 12,
  },
  awardCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.tertiaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: COLORS.text, textAlign: 'center' },
  summaryGoal: { fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: COLORS.muted, textAlign: 'center' },
  summarySection: { width: '100%', gap: 6, marginTop: 6 },
  summarySectionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: COLORS.text, textAlign: 'right' },
  summaryPatternRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryPatternText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: COLORS.text },
  summaryMistakeBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
});
