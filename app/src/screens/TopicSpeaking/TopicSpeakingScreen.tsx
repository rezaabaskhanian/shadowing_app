import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, CircleX, Lock, Mic, Square, TriangleAlert, X } from 'lucide-react-native';

import { COLORS, SPACING, BORDER_RADIUS } from '../../theme/colors';
import { FONT_FAMILY, TEXT_STYLES } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';
import { useLanguage } from '../../data/i18n';
import { AudioPlayer } from '../../components/AudioPlayer';
import { ensureMicPermission } from '../../services/micPermission';
import { ForbiddenError } from '../../api/client';
import { getAIUsageStatus } from '../../api/aiUsage';
import { submitTopicSpeaking, type SpeakingTopic, type TopicSpeakingResult } from '../../api/topicSpeaking';
import { useRecordingLimit } from '../../hooks/useRecordingLimit';
import { track } from '../../services/analytics';
import { RiseIn } from '../../components/RiseIn';
import { StoryPictures } from './StoryPictures';
import { absUrl } from '../../api/config';
import { PromptHero, levelColor } from '../../components/ContentVisuals';

type Phase = 'idle' | 'recording' | 'analyzing' | 'result' | 'error' | 'locked';
type ActionCommand = 'none' | 'start_record' | 'stop_record';

/** کمتر از این صحبتی برای بررسی نیست — با minSpeakSeconds در بک‌اند یکی است. */
const MIN_SPEAK_SECONDS = 15;

const onTopicMeta = (value: string) => {
  if (value === 'yes') return { Icon: CircleCheck, color: COLORS.success, labelKey: 'placementRelevanceYes' };
  if (value === 'partial') return { Icon: TriangleAlert, color: COLORS.warning, labelKey: 'placementRelevancePartial' };
  return { Icon: CircleX, color: COLORS.muted, labelKey: 'placementRelevanceNo' };
};

const scoreColor = (score: number) => {
  if (score >= 75) return COLORS.success;
  if (score >= 50) return COLORS.warning;
  return COLORS.error;
};

/**
 * «صحبت درباره‌ی یک موضوع»: کاربر سؤال‌های راهنما و عبارت‌های پیشنهادی را
 * می‌بیند، تا سقف مدت موضوع (۱ تا ۲ دقیقه) صحبت می‌کند و بعد بازخورد کامل
 * می‌گیرد: امتیاز، ربط به موضوع، نقاط قوت، اشتباه‌ها با توضیح گرامری،
 * عبارت‌های طبیعی‌تر و نسخه‌ی بهترشده‌ی صحبتش.
 */
export const TopicSpeakingScreen: React.FC = () => {
  const { t, language } = useLanguage();
  // فارسی: بستن سمت راست، برچسب‌ها و فهرست‌ها راست‌چین.
  const rtl = language === 'fa';
  const ta = rtl ? styles.textRight : styles.textLeft;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const topic: SpeakingTopic | undefined = route.params?.topic;
  const maxSeconds = topic?.duration_seconds ?? 60;
  const SPEED_ROUNDS = [45, 30, 20];
  const [speedMode, setSpeedMode] = useState(false);
  const [speedRoundIdx, setSpeedRoundIdx] = useState(0);
  const [speedWpmHistory, setSpeedWpmHistory] = useState<number[]>([]);
  const effectiveMaxSeconds = speedMode ? SPEED_ROUNDS[speedRoundIdx] : maxSeconds;
  const storyImages = (topic?.images ?? []).filter((img) => !!img.url);

  const [phase, setPhase] = useState<Phase>('idle');
  const [micError, setMicError] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [result, setResult] = useState<TopicSpeakingResult | null>(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(true);
  const [actionCommand, setActionCommand] = useState<ActionCommand>('none');
  const [actionNonce, setActionNonce] = useState(0);
  const stopRequestedRef = useRef(false);
  const startedAtRef = useRef(0);

  const bumpAndSet = (command: ActionCommand) => {
    setActionCommand(command);
    setActionNonce((n) => n + 1);
  };

  const handleStartRecord = useCallback(async () => {
    setMicError(null);
    const granted = await ensureMicPermission();
    if (!granted) {
      setMicError(t('placementMicDenied'));
      return;
    }
    bumpAndSet('start_record');
  }, [t]);

  const handleStopRecord = useCallback(() => {
    stopRequestedRef.current = true;
    bumpAndSet('stop_record');
  }, []);

  const elapsedSeconds = useRecordingLimit(phase === 'recording', effectiveMaxSeconds, () => {
    if (!stopRequestedRef.current) handleStopRecord();
  });
  const canStop = elapsedSeconds >= MIN_SPEAK_SECONDS;

  const handleRecordingStatus = useCallback(
    (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
      if (status === 'recording') {
        stopRequestedRef.current = false;
        startedAtRef.current = Date.now();
        setPhase('recording');
        return;
      }
      if (status === 'error') {
        setMicError(t('placementMicDenied'));
        setPhase('idle');
        setActionCommand('none');
        return;
      }
      if (status !== 'stopped' || !filePath || !topic) return;
      setActionCommand('none');
      setPhase('analyzing');
      const duration = Math.min(effectiveMaxSeconds, (Date.now() - startedAtRef.current) / 1000);
      track('topic_speaking_submitted', topic.id);
      submitTopicSpeaking(topic.id, filePath, duration, mimeType)
        .then((res) => {
          setResult(res);
          if (speedMode) {
            setSpeedWpmHistory((prev) => {
              const next = [...prev];
              next[speedRoundIdx] = res.words_per_minute;
              return next;
            });
          }
          setPhase('result');
        })
        .catch(async (err) => {
          if (err instanceof ForbiddenError) {
            try {
              const s = await getAIUsageStatus();
              setHasActiveSubscription(s.has_active_subscription);
            } catch {
              setHasActiveSubscription(false);
            }
            setPhase('locked');
            return;
          }
          setErrorText(err instanceof Error ? err.message : null);
          setPhase('error');
        });
    },
    [t, topic, effectiveMaxSeconds, speedMode, speedRoundIdx]
  );

  const handleTryAgain = useCallback(() => {
    setResult(null);
    setErrorText(null);
    setPhase('idle');
  }, []);

  if (!topic) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.mutedText}>{t('topicSpeakingLoadError')}</Text>
      </View>
    );
  }

  const meta = result ? onTopicMeta(result.on_topic) : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.s, paddingBottom: insets.bottom + SPACING.l }]}>
      <AudioPlayer
        uri={null}
        shouldPlay={false}
        actionCommand={actionCommand}
        actionNonce={actionNonce}
        recordingProfile="speech"
        onRecordingStatusUpdate={handleRecordingStatus}
      />

      <View style={[styles.topRow, rtl && styles.rowReverse]}>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={() => navigation.goBack()}
          disabled={phase === 'recording' || phase === 'analyzing'}
          activeOpacity={0.8}
        >
          <X size={20} color={COLORS.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.speedToggleBtn, speedMode && styles.speedToggleBtnActive]}
          disabled={phase === 'recording' || phase === 'analyzing'}
          activeOpacity={0.85}
          onPress={() => {
            setSpeedMode((v) => !v);
            setSpeedRoundIdx(0);
            setSpeedWpmHistory([]);
            if (phase === 'result') handleTryAgain();
          }}
        >
          <Text style={[styles.speedToggleText, speedMode && styles.speedToggleTextActive]}>
            {speedMode
              ? (rtl ? 'تکنیک ۴-۳-۲: روشن' : '4-3-2 Drill: ON')
              : (rtl ? 'تکنیک سرعت ۴-۳-۲' : '4-3-2 Fluency Drill')}
          </Text>
        </TouchableOpacity>
      </View>

      {speedMode && (
        <View style={styles.speedCard}>
          <View style={[styles.speedCardHeader, rtl && styles.rowReverse]}>
            <Text style={styles.speedCardTitle}>
              {rtl ? 'چالش سرعت ۳ دوره‌ای' : '3-Round Fluency Challenge'}
            </Text>
            <Text style={styles.speedCardSub}>
              {rtl ? 'همین موضوع را سریع‌تر تکرار کن' : 'Repeat faster each round'}
            </Text>
          </View>
          <View style={[styles.speedBar, rtl && styles.rowReverse]}>
            {SPEED_ROUNDS.map((sec, idx) => {
              const active = idx === speedRoundIdx;
              const done = speedWpmHistory[idx] !== undefined;
              return (
                <View
                  key={sec}
                  style={[styles.speedStep, active && styles.speedStepActive, done && !active && styles.speedStepDone]}
                >
                  <Text style={[styles.speedStepText, active && styles.speedStepTextActive]}>
                    {rtl ? `دور ${idx + 1} (${sec}ث)` : `R${idx + 1} (${sec}s)`}
                  </Text>
                  {done && (
                    <Text style={styles.speedWpmText}>{speedWpmHistory[idx]} wpm</Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* داستان تصویری عکس‌هایش را پایین‌تر نشان می‌دهد؛ این‌جا فقط عکسِ خودِ موضوع. */}
        <PromptHero
          image={topic.image_url ? { uri: absUrl(topic.image_url) } : null}
          accent={levelColor(topic.level)}
          icon={<Mic size={18} color={COLORS.white} />}
          title={topic.title}
          prompt={topic.prompt_fa}
        />

        {(phase === 'idle' || phase === 'recording') && (
          <>
            {storyImages.length > 0 && (
              <View style={styles.storyBlock}>
                <View style={[styles.storyBadge, rtl && styles.selfEnd]}>
                  <Text style={styles.storyBadgeText}>{t('pictureStoryBadge')}</Text>
                </View>
                <Text style={[styles.storyHint, ta]}>{t('pictureStoryHint')}</Text>
                <StoryPictures images={storyImages} horizontalPadding={SPACING.l} />
              </View>
            )}
            {topic.guide_questions.length > 0 && (
              <View style={[styles.card, styles.ideasCard]}>
                <Text style={[styles.cardLabel, styles.cardLabelStrong, ta]}>{t('topicSpeakingGuideTitle')}</Text>
                {topic.guide_questions.map((q, i) => (
                  <View key={i} style={[styles.numberedRow, rtl && styles.rowReverse]}>
                    <View style={[styles.numDot, { backgroundColor: COLORS.primary }]}>
                      <Text style={styles.numDotText}>{i + 1}</Text>
                    </View>
                    <Text style={[styles.listItem, styles.flex1, ta]}>{q}</Text>
                  </View>
                ))}
              </View>
            )}
            {topic.useful_phrases.length > 0 && (
              <View style={[styles.card, styles.phrasesCard]}>
                <Text style={[styles.cardLabel, styles.cardLabelAccent, ta]}>{t('topicSpeakingPhrasesTitle')}</Text>
                <View style={styles.chips}>
                  {topic.useful_phrases.map((p, i) => (
                    <View key={i} style={styles.chip}>
                      <Text style={[styles.chipText, { color: '#C2410C' }]}>{p}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}

        {phase === 'analyzing' && (
          <View style={styles.centerBlock}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.mutedText}>{t('topicSpeakingAnalyzing')}</Text>
          </View>
        )}

        {phase === 'error' && (
          <View style={styles.centerBlock}>
            <CircleX size={32} color={COLORS.error} />
            {!!errorText && <Text style={styles.errorText}>{errorText}</Text>}
          </View>
        )}

        {phase === 'locked' && (
          <View style={styles.centerBlock}>
            <Lock size={28} color={COLORS.textSecondary} />
            <Text style={styles.mutedText}>
              {t(hasActiveSubscription ? 'topicSpeakingLockedQuota' : 'topicSpeakingLockedNoSub')}
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate(hasActiveSubscription ? 'TokenTopup' : 'Paywall')}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>
                {t(hasActiveSubscription ? 'aiConversationBuyTokensBtn' : 'aiConversationSubscribeBtn')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {phase === 'result' && result && meta && (
          <>
            <RiseIn i={0} style={[styles.card, styles.scoreCard]}>
              <View style={[styles.scoreCircle, { borderColor: scoreColor(result.score) }]}>
                <Text style={[styles.scoreValue, { color: scoreColor(result.score) }]}>{result.score}</Text>
                <Text style={styles.scoreLabel}>{t('topicSpeakingScore')}</Text>
              </View>
              <View style={styles.scoreBody}>
                <View style={styles.onTopicRow}>
                  <meta.Icon size={16} color={meta.color} />
                  <Text style={[styles.onTopicText, { color: meta.color }]}>{t(meta.labelKey)}</Text>
                </View>
                <Text style={styles.statsText}>
                  {t('topicSpeakingStats')
                    .replace('{words}', String(result.word_count))
                    .replace('{wpm}', String(result.words_per_minute))}
                </Text>
                {!!result.summary_fa && <Text style={styles.summary}>{result.summary_fa}</Text>}
              </View>
            </RiseIn>

            {storyImages.length > 0 && (
              <RiseIn i={1} style={styles.card}>
                <Text style={styles.cardLabel}>
                  {t('pictureStoryCovered')
                    .replace('{i}', String(result.pictures_covered?.length ?? 0))
                    .replace('{n}', String(storyImages.length))}
                </Text>
                <StoryPictures
                  images={storyImages}
                  horizontalPadding={SPACING.l + SPACING.m}
                  covered={result.pictures_covered ?? []}
                />
              </RiseIn>
            )}

            {result.strengths_fa.length > 0 && (
              <RiseIn i={1} style={styles.card}>
                <Text style={styles.cardLabel}>{t('topicSpeakingStrengths')}</Text>
                {result.strengths_fa.map((s, i) => (
                  <Text key={i} style={styles.listItem}>
                    ✓ {s}
                  </Text>
                ))}
              </RiseIn>
            )}

            <RiseIn i={2} style={styles.card}>
              <Text style={styles.cardLabel}>{t('topicSpeakingMistakes')}</Text>
              {result.mistakes.length === 0 ? (
                <Text style={styles.listItem}>{t('topicSpeakingNoMistakes')}</Text>
              ) : (
                result.mistakes.map((m, i) => (
                  <RiseIn key={i} i={3 + i} style={[styles.fixItem, i > 0 && styles.fixDivider]}>
                    <Text style={styles.wrongText}>{m.original}</Text>
                    <Text style={styles.rightText}>{m.corrected}</Text>
                    {!!m.explanation_fa && <Text style={styles.explain}>{m.explanation_fa}</Text>}
                  </RiseIn>
                ))
              )}
            </RiseIn>

            {result.better_phrases.length > 0 && (
              <RiseIn i={3} style={styles.card}>
                <Text style={styles.cardLabel}>{t('topicSpeakingBetter')}</Text>
                {result.better_phrases.map((p, i) => (
                  <RiseIn key={i} i={4 + i} style={[styles.fixItem, i > 0 && styles.fixDivider]}>
                    <Text style={styles.explain}>
                      {t('topicSpeakingInsteadOf')}: <Text style={styles.plainEn}>{p.instead_of}</Text>
                    </Text>
                    <Text style={styles.rightText}>
                      {t('topicSpeakingSay')}: {p.try}
                    </Text>
                    {!!p.note_fa && <Text style={styles.explain}>{p.note_fa}</Text>}
                  </RiseIn>
                ))}
              </RiseIn>
            )}

            {result.used_phrases.length > 0 && (
              <RiseIn i={4} style={styles.card}>
                <Text style={styles.cardLabel}>{t('topicSpeakingUsedPhrases')}</Text>
                <View style={styles.chips}>
                  {result.used_phrases.map((p, i) => (
                    <View key={i} style={[styles.chip, styles.chipDone]}>
                      <Text style={styles.chipText}>{p}</Text>
                    </View>
                  ))}
                </View>
              </RiseIn>
            )}

            {!!result.improved_version && (
              <RiseIn i={5} style={styles.card}>
                <Text style={styles.cardLabel}>
                  {t(storyImages.length > 0 ? 'pictureStoryBetter' : 'topicSpeakingImproved')}
                </Text>
                <Text style={styles.paragraph}>{result.improved_version}</Text>
              </RiseIn>
            )}

            <RiseIn i={6} style={styles.card}>
              <Text style={styles.cardLabel}>{t('topicSpeakingYourTalk')}</Text>
              <Text style={[styles.paragraph, styles.mutedParagraph]}>{result.transcript}</Text>
            </RiseIn>
          </>
        )}
      </ScrollView>

      {micError && <Text style={styles.errorText}>{micError}</Text>}

      {(phase === 'idle' || phase === 'recording') && (
        <View style={styles.recordArea}>
          <TouchableOpacity
            style={[
              styles.recordBtn,
              phase === 'recording' && styles.recordBtnActive,
              phase === 'recording' && !canStop && styles.recordBtnWaiting,
            ]}
            onPress={phase === 'recording' ? handleStopRecord : handleStartRecord}
            disabled={phase === 'recording' && !canStop}
            activeOpacity={0.85}
          >
            {phase === 'recording' ? (
              <Square size={26} color={COLORS.white} fill={COLORS.white} />
            ) : (
              <Mic size={28} color={COLORS.white} />
            )}
          </TouchableOpacity>
          {phase === 'recording' ? (
            <>
              <Text style={styles.timer}>
                {t('recordTimer').replace('{elapsed}', String(elapsedSeconds)).replace('{max}', String(effectiveMaxSeconds))}
              </Text>
              <Text style={styles.hint}>
                {canStop
                  ? t('topicSpeakingStopHint')
                  : t('topicSpeakingMinHint').replace('{min}', String(MIN_SPEAK_SECONDS))}
              </Text>
            </>
          ) : (
            <Text style={styles.hint}>{t('topicSpeakingStartHint')}</Text>
          )}
        </View>
      )}

      {(phase === 'result' || phase === 'error') && (
        <View style={styles.bottomRow}>
          {speedMode && phase === 'result' && speedRoundIdx + 1 < SPEED_ROUNDS.length ? (
            <TouchableOpacity
              style={[styles.primaryBtn, styles.flex]}
              onPress={() => {
                setSpeedRoundIdx((i) => i + 1);
                handleTryAgain();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>
                {rtl
                  ? `شروع دور ${speedRoundIdx + 2} (${SPEED_ROUNDS[speedRoundIdx + 1]} ثانیه)`
                  : `Start Round ${speedRoundIdx + 2} (${SPEED_ROUNDS[speedRoundIdx + 1]}s)`}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.primaryBtn, styles.flex]}
              onPress={() => {
                if (speedMode) {
                  setSpeedRoundIdx(0);
                  setSpeedWpmHistory([]);
                }
                handleTryAgain();
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>
                {speedMode && phase === 'result'
                  ? (rtl ? 'تکرار چالش ۴-۳-۲' : 'Restart 4-3-2 Drill')
                  : t('topicSpeakingTryAgain')}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.secondaryBtn, styles.flex]} onPress={() => navigation.goBack()} activeOpacity={0.85}>
            <Text style={styles.secondaryBtnText}>{t('topicSpeakingOtherTopics')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  selfEnd: { alignSelf: 'flex-end' },
  cardLabelStrong: { color: COLORS.text, fontFamily: FONT_FAMILY.bold },
  cardLabelAccent: { color: '#C2410C', fontFamily: FONT_FAMILY.bold },
  phrasesCard: { backgroundColor: '#FFFBF5', borderColor: '#F6EAD8' },
  storyBlock: {
    gap: SPACING.s,
  },
  storyBadge: { alignSelf: 'flex-start', backgroundColor: '#FDEBE4', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  storyBadgeText: {
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
  },
  storyHint: {
    color: COLORS.textSecondary,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 20,
  },
  container: { flex: 1, backgroundColor: '#FDFBF7', paddingHorizontal: SPACING.l },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 8,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0EBE3',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A1D26',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  content: {
    flexGrow: 1,
    paddingVertical: SPACING.m,
    gap: SPACING.m,
  },
  title: {
    ...TEXT_STYLES.headlineSm,
    color: COLORS.text,
    textAlign: 'center',
  },
  prompt: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F0EBE3',
    padding: SPACING.m,
    gap: 8,
    shadowColor: '#1A1D26',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardLabel: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  listItem: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: '#FFF4EE',
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: '#FAD8C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ideasCard: { backgroundColor: '#FAF7F2', borderColor: '#F0EBE3' },
  numberedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.s,
  },
  numDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  numDotText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
  },
  flex1: {
    flex: 1,
  },
  chipDone: {
    backgroundColor: COLORS.successLight,
  },
  chipText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.text,
  },
  centerBlock: {
    alignItems: 'center',
    gap: SPACING.s,
    paddingVertical: SPACING.l,
  },
  mutedText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  errorText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: SPACING.s,
  },
  scoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.m,
  },
  scoreCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 24,
  },
  scoreLabel: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
  },
  scoreBody: {
    flex: 1,
    gap: 4,
  },
  onTopicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  onTopicText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
  },
  statsText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
  },
  summary: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.text,
  },
  fixItem: {
    gap: 2,
    paddingVertical: 4,
  },
  fixDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.s,
  },
  wrongText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.error,
    textDecorationLine: 'line-through',
  },
  rightText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.success,
    fontFamily: FONT_FAMILY.semiBold,
  },
  plainEn: {
    color: COLORS.text,
  },
  explain: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  paragraph: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.text,
    lineHeight: 22,
  },
  mutedParagraph: {
    color: COLORS.textSecondary,
  },
  recordArea: {
    alignItems: 'center',
    gap: SPACING.s,
    paddingTop: SPACING.m,
    paddingHorizontal: SPACING.m,
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
  },
  recordBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.level2,
  },
  recordBtnActive: {
    backgroundColor: COLORS.error,
  },
  recordBtnWaiting: {
    opacity: 0.6,
  },
  timer: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.error,
    fontFamily: FONT_FAMILY.semiBold,
  },
  hint: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  bottomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.s,
    paddingTop: SPACING.s,
  },
  primaryBtn: {
    backgroundColor: '#FF6422',
    borderRadius: 18,
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.m,
    minWidth: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    textAlign: 'center',
  },
  secondaryBtn: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.m,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    textAlign: 'center',
  },
  speedToggleBtn: {
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: '#F6CDBE',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  speedToggleBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  speedToggleText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: COLORS.primary,
  },
  speedToggleTextActive: {
    color: COLORS.white,
  },
  speedCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F0EBE3',
    padding: 12,
    marginBottom: 8,
    gap: 8,
  },
  speedCardHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  speedCardTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: COLORS.text,
  },
  speedCardSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  speedBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  speedStep: {
    flex: 1,
    minWidth: 88,
    backgroundColor: '#F5F2EC',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  speedStepActive: {
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  speedStepDone: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  speedStepText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  speedStepTextActive: {
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
  },
  speedWpmText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10.5,
    color: '#047857',
    marginTop: 2,
  },
});
