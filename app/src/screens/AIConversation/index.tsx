import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, CircleX, Languages, Lightbulb, Lock, Mic, PartyPopper, PenLine, Radio, Send, Square, Target, X } from 'lucide-react-native';

import { COLORS, SPACING, BORDER_RADIUS, hexToRgba } from '../../theme/colors';
import { FONT_FAMILY, TEXT_STYLES } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';
import { useLanguage } from '../../data/i18n';
import { AudioPlayer } from '../../components/AudioPlayer';
import { ensureMicPermission } from '../../services/micPermission';
import { useRecordingLimit } from '../../hooks/useRecordingLimit';
import { absUrl } from '../../api/config';
import { ForbiddenError } from '../../api/client';
import { getAIUsageStatus } from '../../api/aiUsage';
import {
  startConversation,
  sendConversationTurn,
  sendConversationTextTurn,
  getConversationSuggestions,
  phraseUsed,
  type ConversationRole,
  type Roleplay,
  type ConversationSuggestion,
  type SeedTurn,
} from '../../api/conversation';
import { track } from '../../services/analytics';

interface Message {
  role: ConversationRole;
  text: string;
  // ترجمه‌ی فارسیِ پیامِ AI؛ فقط پشتِ دکمه‌ی «ترجمه» نشان داده می‌شود.
  textFa?: string;
  audioUrl?: string;
  grammarCorrection?: string;
  grammarExplanation?: string;
  /** جمله‌های قبلیِ صحنه که کاربر قبل از «ورود به صحنه» دیده است. */
  isContext?: boolean;
}

interface HintState {
  hintId: string;
  suggestions: ConversationSuggestion[];
}

/** سقفِ طولِ هر نوبتِ ضبط؛ صدای بلندتر یعنی آپلود و رونویسیِ کندتر. */
const MAX_RECORD_SECONDS = 20;
/** آستانه‌ی تشخیص صدا (dB) و مدت سکوت برای توقف خودکار در مکالمه‌ی زنده. */
const VAD_SPEECH_THRESHOLD_DB = -36;
const VAD_SILENCE_STOP_MS = 1400;

type LoadPhase = 'loading' | 'ready' | 'load_error' | 'forbidden';
type RecordPhase = 'idle' | 'recording' | 'sending';
type ActionCommand = 'none' | 'start_record' | 'stop_record' | 'play_original';

/** سه نقطه‌ی متحرک: نشان می‌دهد شخصیتِ AI دارد جواب می‌سازد (به‌جای اسپینرِ خشک). */
const TypingDots: React.FC = () => {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0.3))).current;

  useEffect(() => {
    const loops = dots.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(v, { toValue: 1, duration: 360, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.3, duration: 360, useNativeDriver: true }),
          Animated.delay((2 - i) * 160),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);

  return (
    <View style={styles.typingDots}>
      {dots.map((v, i) => (
        <Animated.View key={i} style={[styles.typingDot, { opacity: v }]} />
      ))}
    </View>
  );
};

/** پایانِ نقش‌آفرینی: کدام جمله‌های کلیدی را کاربر (تقریباً) گفت. */
const RoleplayPhraseSummary: React.FC<{ roleplay: Roleplay; userTexts: string[] }> = ({ roleplay, userTexts }) => {
  const { t } = useLanguage();
  const used = roleplay.key_phrases.map((p) => phraseUsed(p.en, userTexts));
  const count = used.filter(Boolean).length;
  return (
    <View style={styles.phraseSummary}>
      <Text style={styles.phraseSummaryTitle}>
        {t('roleplayPhrasesUsed').replace('{used}', String(count)).replace('{total}', String(used.length))}
      </Text>
      <ScrollView style={styles.phraseSummaryList} nestedScrollEnabled>
        {roleplay.key_phrases.map((p, i) => (
          <View key={i} style={styles.phraseSummaryRow}>
            <View style={[styles.phraseDot, used[i] && styles.phraseDotUsed]}>
              {used[i] && <Check size={11} color={COLORS.white} />}
            </View>
            <Text style={[styles.phraseSummaryText, !used[i] && styles.phraseSummaryTextMissed]}>{p.en}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

/**
 * گفتگوی آزادِ صوتی با AI، بعد از تمام‌شدنِ همه‌ی دیالوگ‌های یک صحنه، یا روی یک
 * سناریوی «نقش‌آفرینی» (پارامتر roleplay از RoleplayListScreen) —
 * ورودی از دکمه‌ی چهارمِ Alert تکمیل درس در SceneScreen (scenarioId به‌عنوان
 * پارامتر مسیر). هر نوبت: کاربر ضبط می‌کند → رونویسی+پاسخ AI برمی‌گردد →
 * صدای AI (اگر ElevenLabs تنظیم شده باشد) پخش می‌شود. حداکثر ۶ تا ۸ نوبت.
 *
 * دکمه‌ی «پیشنهاد جواب»: وقتی کاربر نمی‌داند به آخرین پیامِ AI چه بگوید،
 * ۲ جمله‌ی انگلیسی + ترجمه‌ی فارسی (فقط متن، بدون صدا) می‌گیرد و خودش
 * می‌گوید (سقفِ تعدادش سمتِ سرور اعمال می‌شود). پیشنهاد فقط برای نوبتِ فعلی
 * معتبر است و با رسیدنِ پاسخِ بعدیِ AI پاک می‌شود.
 */
export const AIConversationScreen: React.FC = () => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const scenarioId: string | undefined = route.params?.scenarioId;
  // نقش‌آفرینی: به‌جای صحنه، کل سناریو از صفحه‌ی لیست می‌آید (مأموریت و جمله‌های کلیدی).
  const roleplay: Roleplay | undefined = route.params?.roleplay;
  // اگر مبدأ عنوانِ صحنه را داده باشد، همان لحظه‌ی باز شدن نشان داده می‌شود و منتظرِ پاسخ سرور نمی‌ماند.
  const initialSceneTitle: string = route.params?.sceneTitle ?? '';
  const jumpInLines: SeedTurn[] | undefined = route.params?.jumpInLines;
  const autoHandsFree: boolean = Boolean(route.params?.autoHandsFree ?? false);

  const scrollRef = useRef<ScrollView>(null);
  const recordStartedAtRef = useRef<number>(0);
  // توقفِ ضبط (دستی یا خودکار) درخواست شده ولی وضعیتِ «stopped» هنوز نرسیده.
  const stopRequestedRef = useRef(false);
  const vadSpeechDetectedRef = useRef(false);
  const vadLastSpeechAtRef = useRef<number>(0);
  const autoListenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [loadPhase, setLoadPhase] = useState<LoadPhase>('loading');
  // فقط وقتی loadPhase === 'forbidden': کاربر اشتراک ندارد (پیشنهاد اشتراک) یا
  // مشترک است ولی سقف روزانه‌اش تمام شده (پیشنهاد خرید توکن).
  const [hasActiveSubscription, setHasActiveSubscription] = useState(true);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sceneTitle, setSceneTitle] = useState(initialSceneTitle);
  const [messages, setMessages] = useState<Message[]>([]);
  // اندیسِ پیام‌هایی که ترجمه‌شان باز است (پیش‌فرض همه بسته: اول خودش بفهمد).
  const [shownTranslations, setShownTranslations] = useState<Record<number, boolean>>({});
  const [turnNumber, setTurnNumber] = useState(0);
  const [maxUserTurns, setMaxUserTurns] = useState(8);
  const [isEnded, setIsEnded] = useState(false);
  const [maxHints, setMaxHints] = useState(3);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<HintState | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);

  const [recordPhase, setRecordPhase] = useState<RecordPhase>('idle');
  const [handsFree, setHandsFree] = useState<boolean>(autoHandsFree);
  const [textComposerOpen, setTextComposerOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const isEndedRef = useRef(isEnded);
  isEndedRef.current = isEnded;
  const recordPhaseRef = useRef(recordPhase);
  recordPhaseRef.current = recordPhase;
  const textComposerOpenRef = useRef(textComposerOpen);
  textComposerOpenRef.current = textComposerOpen;

  const [activeAudioUri, setActiveAudioUri] = useState<string | null>(null);
  const [actionCommand, setActionCommand] = useState<ActionCommand>('none');
  const [actionNonce, setActionNonce] = useState(0);

  const bumpAndSet = (command: ActionCommand) => {
    setActionCommand(command);
    setActionNonce((n) => n + 1);
  };

  const playAudio = useCallback((url?: string) => {
    if (!url) return;
    setActiveAudioUri(absUrl(url));
    bumpAndSet('play_original');
  }, []);

  useEffect(() => {
    if (!scenarioId && !roleplay) {
      setLoadPhase('load_error');
      return;
    }
    let active = true;
    startConversation(
      roleplay
        ? { roleplayId: roleplay.id, seedLines: jumpInLines }
        : { sceneId: scenarioId!, seedLines: jumpInLines }
    )
      .then((res) => {
        if (!active) return;
        track(roleplay ? 'roleplay_started' : 'ai_conversation_started', roleplay?.id ?? scenarioId);
        setConversationId(res.conversation_id);
        setSceneTitle(res.scene_title);
        setMaxUserTurns(res.max_user_turns);
        if (res.max_hints) setMaxHints(res.max_hints);
        const contextMsgs: Message[] = (jumpInLines ?? [])
          .slice(-4)
          .filter((l) => l.text?.trim())
          .map((l) => ({
            role: 'assistant' as const,
            text: l.speaker ? `${l.speaker}: ${l.text}` : l.text,
            isContext: true,
          }));
        setMessages([
          ...contextMsgs,
          {
            role: res.opening_turn.role,
            text: res.opening_turn.text,
            textFa: res.opening_turn.text_fa,
            audioUrl: res.opening_turn.audio_url,
          },
        ]);
        setLoadPhase('ready');
        if (res.opening_turn.audio_url) {
          playAudio(res.opening_turn.audio_url);
        } else if (handsFreeRef.current) {
          autoListenTimerRef.current = setTimeout(() => {
            if (active && handsFreeRef.current && recordPhaseRef.current === 'idle') {
              handleStartRecord();
            }
          }, 350);
        }
      })
      .catch(async (err) => {
        if (!active) return;
        if (err instanceof ForbiddenError) {
          // پیامِ ۴۰۳ هم برای «بدون اشتراک» هم برای «سقفِ روزانه تمام‌شده» یکی
          // است؛ برای تشخیصِ CTA درست (خریدِ اشتراک در برابرِ خریدِ توکن)
          // مصرفِ امروز را جدا می‌پرسیم.
          try {
            const status = await getAIUsageStatus();
            if (active) setHasActiveSubscription(status.has_active_subscription);
          } catch {
            // اگر همین درخواست هم شکست خورد، فرض محافظه‌کارانه: کاربر اشتراک ندارد.
          }
          if (active) setLoadPhase('forbidden');
          return;
        }
        setLoadPhase('load_error');
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, roleplay?.id]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, hintOpen]);

  const applyTurnResult = useCallback(
    (result: Awaited<ReturnType<typeof sendConversationTurn>>) => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'user',
          text: result.user_transcript,
          grammarCorrection: result.user_grammar_correction,
          grammarExplanation: result.user_grammar_explanation,
        },
        {
          role: 'assistant',
          text: result.assistant_text,
          textFa: result.assistant_text_fa,
          audioUrl: result.assistant_audio_url,
        },
      ]);
      setTurnNumber(result.turn_number);
      setIsEnded(result.is_ended);
      // پیشنهادِ قبلی برای پیامِ قبلیِ AI بود؛ برای نوبتِ جدید باید دوباره بخواهد.
      setHint(null);
      setHintOpen(false);
      setHintError(null);
      if (result.assistant_audio_url) {
        playAudio(result.assistant_audio_url);
      } else if (handsFreeRef.current && !result.is_ended && !textComposerOpenRef.current) {
        autoListenTimerRef.current = setTimeout(() => {
          if (handsFreeRef.current && !isEndedRef.current && recordPhaseRef.current === 'idle') {
            handleStartRecord();
          }
        }, 350);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playAudio]
  );

  const sendTurn = useCallback(
    async (filePath: string, mimeType?: string) => {
      if (!conversationId) return;
      setRetryError(null);
      setRecordPhase('sending');
      try {
        const result = await sendConversationTurn(conversationId, filePath, mimeType);
        applyTurnResult(result);
      } catch (err) {
        if (err instanceof ForbiddenError) {
          // وسط گفتگو به سقف خورده (نه شروعِ گفتگو)؛ همان صفحه‌ی تمام‌صفحه‌ی
          // پیشنهادِ خرید را نشان می‌دهیم، نه فقط یک retry hint که باز fail می‌شود.
          try {
            const status = await getAIUsageStatus();
            setHasActiveSubscription(status.has_active_subscription);
          } catch {
            // فرض محافظه‌کارانه: کاربر اشتراک ندارد.
          }
          setLoadPhase('forbidden');
          return;
        }
        setRetryError(err instanceof Error ? err.message : t('aiConversationRetryHint'));
      } finally {
        setRecordPhase('idle');
      }
    },
    [applyTurnResult, conversationId, t]
  );

  const handleSendTextTurn = useCallback(async () => {
    const trimmed = customText.trim();
    if (!conversationId || !trimmed || recordPhase === 'sending') return;
    setRetryError(null);
    setRecordPhase('sending');
    try {
      const result = await sendConversationTextTurn(conversationId, trimmed);
      setCustomText('');
      setTextComposerOpen(false);
      applyTurnResult(result);
    } catch (err) {
      if (err instanceof ForbiddenError) {
        try {
          const status = await getAIUsageStatus();
          setHasActiveSubscription(status.has_active_subscription);
        } catch {
          // ignore
        }
        setLoadPhase('forbidden');
        return;
      }
      setRetryError(err instanceof Error ? err.message : t('aiConversationRetryHint'));
    } finally {
      setRecordPhase('idle');
    }
  }, [applyTurnResult, conversationId, customText, recordPhase, t]);

  const handleStartRecord = useCallback(async () => {
    if (autoListenTimerRef.current) {
      clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
    setMicError(null);
    setRetryError(null);
    const granted = await ensureMicPermission();
    if (!granted) {
      setMicError(t('placementMicDenied'));
      setHandsFree(false);
      return;
    }
    vadSpeechDetectedRef.current = false;
    vadLastSpeechAtRef.current = 0;
    bumpAndSet('start_record');
  }, [t]);

  const handleStopRecord = useCallback(() => {
    stopRequestedRef.current = true;
    bumpAndSet('stop_record');
  }, []);

  const handleRecordingMeter = useCallback(
    (db: number, positionMs: number) => {
      if (!handsFreeRef.current || stopRequestedRef.current || positionMs < 400) return;
      const now = Date.now();
      if (db > VAD_SPEECH_THRESHOLD_DB) {
        vadSpeechDetectedRef.current = true;
        vadLastSpeechAtRef.current = now;
      } else if (vadSpeechDetectedRef.current && now - vadLastSpeechAtRef.current >= VAD_SILENCE_STOP_MS) {
        handleStopRecord();
      }
    },
    [handleStopRecord]
  );

  const handlePlaybackStatus = useCallback(
    (status: 'loading' | 'playing' | 'paused' | 'finished' | 'error' | 'no_audio') => {
      if (
        status === 'finished' &&
        handsFreeRef.current &&
        !isEndedRef.current &&
        recordPhaseRef.current === 'idle' &&
        !textComposerOpenRef.current
      ) {
        if (autoListenTimerRef.current) clearTimeout(autoListenTimerRef.current);
        autoListenTimerRef.current = setTimeout(() => {
          if (
            handsFreeRef.current &&
            !isEndedRef.current &&
            recordPhaseRef.current === 'idle' &&
            !textComposerOpenRef.current
          ) {
            handleStartRecord();
          }
        }, 250);
      }
    },
    [handleStartRecord]
  );

  useEffect(() => {
    return () => {
      if (autoListenTimerRef.current) clearTimeout(autoListenTimerRef.current);
    };
  }, []);

  // در ثانیه‌ی ۲۰ ضبط خودکار بسته و نوبت ارسال می‌شود.
  const elapsedSeconds = useRecordingLimit(recordPhase === 'recording', MAX_RECORD_SECONDS, () => {
    if (!stopRequestedRef.current) handleStopRecord();
  });

  const handleRecordingStatus = useCallback(
    (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
      if (status === 'recording') {
        stopRequestedRef.current = false;
        recordStartedAtRef.current = Date.now();
        setRecordPhase('recording');
        return;
      }
      if (status === 'error') {
        setMicError(t('placementMicDenied'));
        setRecordPhase('idle');
        setActionCommand('none');
        return;
      }
      if (status !== 'stopped' || !filePath) return;
      setActionCommand('none');
      sendTurn(filePath, mimeType);
    },
    [sendTurn, t]
  );

  const handleHint = useCallback(async () => {
    // پیشنهادِ همین نوبت قبلاً گرفته شده (فقط بسته شده): بازکردنِ دوباره
    // بدونِ درخواستِ شبکه و بدونِ کم‌شدن از سقف.
    if (hint) {
      setHintOpen(true);
      return;
    }
    if (!conversationId || hintLoading) return;
    setHintError(null);
    setHintLoading(true);
    try {
      const res = await getConversationSuggestions(conversationId);
      setHint({ hintId: res.hint_id, suggestions: res.suggestions });
      setHintsUsed(res.hints_used);
      setMaxHints(res.max_hints);
      setHintOpen(true);
    } catch {
      setHintError(t('aiConversationHintError'));
    } finally {
      setHintLoading(false);
    }
  }, [conversationId, hint, hintLoading, t]);

  const handleDone = useCallback(() => {
    navigation.navigate('Home');
  }, [navigation]);

  // شروعِ گفتگو (LLM + ساختِ صدا) چند ثانیه طول می‌کشد؛ به‌جای صفحه‌ی خالی با
  // اسپینر، همان چیدمانِ گفتگو با حبابِ «در حال نوشتن» و میکروفونِ غیرفعال دیده می‌شود.
  if (loadPhase === 'loading') {
    return (
      <View style={[styles.container, { paddingTop: insets.top + SPACING.s, paddingBottom: insets.bottom + SPACING.l }]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{t('aiConversationTitle')}</Text>
          {!!sceneTitle && <Text style={styles.headerSub}>{sceneTitle}</Text>}
        </View>
        <View style={styles.messageList}>
          <View style={[styles.bubble, styles.bubbleAssistant, styles.bubbleLoading]}>
            <TypingDots />
          </View>
          <Text style={styles.preparingText}>{t('aiConversationPreparing')}</Text>
        </View>
        <View style={styles.recordArea}>
          <View style={[styles.recordBtn, styles.recordBtnDisabled]}>
            <Mic size={28} color={COLORS.white} />
          </View>
          <Text style={styles.recordHint}>{t('aiConversationRecordHint')}</Text>
        </View>
      </View>
    );
  }

  if (loadPhase === 'forbidden') {
    return (
      <View style={styles.centerScreen}>
        <Lock size={40} color={COLORS.primary} />
        <Text style={styles.centerText}>
          {t(hasActiveSubscription ? 'aiConversationForbiddenQuota' : 'aiConversationForbiddenNoSub')}
        </Text>
        <TouchableOpacity
          style={styles.retryBtn}
          activeOpacity={0.85}
          onPress={() => navigation.navigate(hasActiveSubscription ? 'TokenTopup' : 'Paywall')}
        >
          <Text style={styles.retryBtnText}>
            {t(hasActiveSubscription ? 'aiConversationBuyTokensBtn' : 'aiConversationSubscribeBtn')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loadPhase === 'load_error') {
    return (
      <View style={styles.centerScreen}>
        <CircleX size={40} color={COLORS.error} />
        <Text style={styles.centerText}>{t('aiConversationLoadError')}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={handleDone} activeOpacity={0.85}>
          <Text style={styles.retryBtnText}>{t('backToHome')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.s, paddingBottom: insets.bottom + SPACING.l }]}>
      <AudioPlayer
        uri={activeAudioUri}
        shouldPlay={false}
        actionCommand={actionCommand}
        actionNonce={actionNonce}
        recordingProfile="speech"
        onPlaybackStatusUpdate={handlePlaybackStatus}
        onRecordingStatusUpdate={handleRecordingStatus}
        onRecordingMeter={handsFree ? handleRecordingMeter : undefined}
      />

      <View style={styles.header}>
        <View style={styles.grabber} />
        <Text style={styles.headerTitle}>{t('aiConversationTitle')}</Text>
        <Text style={styles.headerSub}>{sceneTitle}</Text>
        <View style={styles.headerMetaRow}>
          {/* نوبت فعلی در یک کپسول کوچک با نقطه‌ی سبز */}
          <View style={styles.turnChip}>
            <View style={styles.turnDot} />
            <Text style={styles.progressText}>
              {t('aiConversationTurnProgress')
                .replace('{current}', String(turnNumber))
                .replace('{total}', String(maxUserTurns))}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.handsFreeChip, handsFree && styles.handsFreeChipActive]}
            onPress={() => setHandsFree((v) => !v)}
            activeOpacity={0.8}
          >
            <Radio size={13} color={handsFree ? COLORS.white : COLORS.primary} />
            <Text style={[styles.handsFreeChipText, handsFree && styles.handsFreeChipTextActive]}>
              {handsFree ? 'مکالمه زنده: روشن' : 'مکالمه زنده'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.messageList}
        contentContainerStyle={styles.messageListContent}
        showsVerticalScrollIndicator={false}
      >
        {roleplay && (roleplay.goals_fa.length > 0 || !!roleplay.user_role_fa) && (
          <View style={styles.missionCard}>
            <Text style={styles.missionTitle}>{t('roleplayGoals')}</Text>
            {!!roleplay.user_role_fa && <Text style={styles.missionText}>{roleplay.user_role_fa}</Text>}
            {roleplay.goals_fa.map((g, i) => (
              <View key={i} style={styles.missionRow}>
                <Target size={13} color={COLORS.primary} />
                <Text style={[styles.missionText, styles.flex1]}>{g}</Text>
              </View>
            ))}
          </View>
        )}
        {messages.map((msg, i) => (
          <View
            key={i}
            style={[
              styles.bubble,
              msg.isContext
                ? styles.bubbleContext
                : msg.role === 'user'
                ? styles.bubbleUser
                : styles.bubbleAssistant,
            ]}
          >
            {msg.isContext && <Text style={styles.contextLabel}>از متن صحنه</Text>}
            <Text
              style={[
                styles.bubbleText,
                msg.role === 'user' && styles.bubbleTextUser,
                msg.isContext && styles.bubbleContextText,
              ]}
            >
              {msg.text}
            </Text>
            {msg.role === 'assistant' && !!msg.textFa && (
              <>
                {!!shownTranslations[i] && <Text style={styles.translationText}>{msg.textFa}</Text>}
                <View style={styles.bubbleDivider} />
                <TouchableOpacity
                  style={styles.translateBtn}
                  onPress={() => setShownTranslations((prev) => ({ ...prev, [i]: !prev[i] }))}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  activeOpacity={0.7}
                >
                  <Languages size={14} color={COLORS.primary} />
                  <Text style={styles.translateBtnText}>
                    {shownTranslations[i] ? t('aiConversationHideTranslation') : t('aiConversationTranslate')}
                  </Text>
                </TouchableOpacity>
              </>
            )}
            {msg.role === 'user' && !!msg.grammarCorrection && (
              <View style={styles.grammarTip}>
                <Text style={styles.grammarTipLabel}>{t('grammarTipLabel')}</Text>
                <Text style={styles.grammarTipText}>{msg.grammarCorrection}</Text>
                {!!msg.grammarExplanation && (
                  <Text style={styles.grammarTipExplanation}>{msg.grammarExplanation}</Text>
                )}
              </View>
            )}
          </View>
        ))}
        {recordPhase === 'sending' && (
          <View style={[styles.bubble, styles.bubbleAssistant, styles.bubbleLoading]}>
            <TypingDots />
          </View>
        )}
        {hint && hintOpen && recordPhase !== 'sending' && (
          <View style={styles.hintCard}>
            <View style={styles.hintCardHeader}>
              <Text style={styles.hintCardTitle}>{t('aiConversationHintTitle')}</Text>
              <TouchableOpacity
                onPress={() => setHintOpen(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={t('aiConversationHintClose')}
              >
                <X size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            {hint.suggestions.map((sg, i) => (
              <View key={i} style={[styles.hintItem, i > 0 && styles.hintItemDivider]}>
                <Text style={styles.hintItemText}>{sg.text}</Text>
                {!!sg.translation_fa && <Text style={styles.hintItemTranslation}>{sg.translation_fa}</Text>}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {hintError && <Text style={styles.errorText}>{hintError}</Text>}
      {retryError && <Text style={styles.errorText}>{retryError}</Text>}
      {micError && <Text style={styles.errorText}>{micError}</Text>}

      {isEnded ? (
        <View style={styles.endedCard}>
          <PartyPopper size={28} color={COLORS.secondary} />
          <Text style={styles.endedTitle}>{t('aiConversationEndedTitle')}</Text>
          <Text style={styles.endedSub}>{t('aiConversationEndedMessage')}</Text>
          {roleplay && roleplay.key_phrases.length > 0 && (
            <RoleplayPhraseSummary roleplay={roleplay} userTexts={messages.filter((m) => m.role === 'user').map((m) => m.text)} />
          )}
          {roleplay && (
            <TouchableOpacity
              style={styles.tryAgainBtn}
              onPress={() => navigation.navigate('AIConversation', { roleplay, sceneTitle, openedAt: Date.now() })}
              activeOpacity={0.85}
            >
              <Text style={styles.tryAgainText}>{t('roleplayTryAgain')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.confirmBtn} onPress={handleDone} activeOpacity={0.85}>
            <Text style={styles.confirmBtnText}>{t('backToHome')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.recordArea}>
          <View style={styles.quickActionsRow}>
            {!hintOpen && (hint || hintsUsed < maxHints) && (
              <TouchableOpacity
                style={[styles.hintBtn, recordPhase !== 'idle' && styles.hintBtnDisabled]}
                onPress={handleHint}
                disabled={recordPhase !== 'idle' || hintLoading}
                activeOpacity={0.8}
              >
                {hintLoading ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <Lightbulb size={16} color={COLORS.primary} />
                )}
                <Text style={styles.hintBtnText}>{t('aiConversationHintBtn')}</Text>
                {!hint && (
                  <Text style={styles.hintBtnCount}>
                    {t('aiConversationHintsLeft').replace('{count}', String(maxHints - hintsUsed))}
                  </Text>
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.hintBtn, recordPhase !== 'idle' && styles.hintBtnDisabled]}
              onPress={() => setTextComposerOpen((v) => !v)}
              disabled={recordPhase === 'sending'}
              activeOpacity={0.8}
            >
              <PenLine size={15} color={COLORS.primary} />
              <Text style={styles.hintBtnText}>
                {textComposerOpen ? 'بستن نوشتن' : 'اضافه کردن جمله'}
              </Text>
            </TouchableOpacity>
          </View>
          {textComposerOpen && (
            <View style={styles.textComposerBox}>
              <TextInput
                style={styles.textComposerInput}
                value={customText}
                onChangeText={setCustomText}
                placeholder="جمله انگلیسی خودت را بنویس..."
                placeholderTextColor={COLORS.muted}
                multiline
                editable={recordPhase !== 'sending'}
              />
              <TouchableOpacity
                style={[
                  styles.textComposerSendBtn,
                  (!customText.trim() || recordPhase === 'sending') && styles.hintBtnDisabled,
                ]}
                onPress={handleSendTextTurn}
                disabled={!customText.trim() || recordPhase === 'sending'}
                activeOpacity={0.85}
              >
                <Send size={18} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          )}
          {/* هاله‌های نرم دور دکمه‌ی میکروفون */}
          <View style={styles.micHaloOuter}>
          <View style={styles.micHaloInner}>
          <TouchableOpacity
            style={[styles.recordBtn, recordPhase === 'recording' && styles.recordBtnActive]}
            onPress={recordPhase === 'recording' ? handleStopRecord : handleStartRecord}
            activeOpacity={0.85}
            disabled={recordPhase === 'sending'}
          >
            {recordPhase === 'recording' ? (
              <Square size={26} color={COLORS.white} fill={COLORS.white} />
            ) : (
              <Mic size={28} color={COLORS.white} />
            )}
          </TouchableOpacity>
          </View>
          </View>
          <Text style={styles.recordHint}>
            {recordPhase === 'recording'
              ? handsFree
                ? 'در حال شنیدن... بعد از مکث خودکار ارسال می‌شود'
                : t('placementStopRecordBtn')
              : recordPhase === 'sending'
              ? t('aiConversationSending')
              : handsFree
              ? 'حالت مکالمه زنده فعال است — بعد از صحبتِ AI خودکار گوش می‌دهد'
              : t('aiConversationRecordHint')}
          </Text>
          {recordPhase === 'recording' ? (
            <Text style={styles.recordTimer}>
              {t('recordTimer')
                .replace('{elapsed}', String(elapsedSeconds))
                .replace('{max}', String(MAX_RECORD_SECONDS))}
            </Text>
          ) : (
            recordPhase === 'idle' && (
              <Text style={styles.recordLimitHint}>
                {t('recordMaxDurationHint').replace('{max}', String(MAX_RECORD_SECONDS))}
              </Text>
            )
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  missionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F6CDBE',
    padding: 14,
    gap: 6,
    marginBottom: SPACING.m,
  },
  missionTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: COLORS.primaryDark, textAlign: 'right' },
  missionRow: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 6 },
  missionText: { fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 20, color: COLORS.text, textAlign: 'right' },
  phraseSummary: { alignSelf: 'stretch', backgroundColor: '#FAF8F4', borderRadius: 16, padding: 12, gap: 8 },
  phraseSummaryTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: COLORS.text, textAlign: 'center' },
  phraseSummaryList: { maxHeight: 150 },
  phraseSummaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  phraseDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#D8D2C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phraseDotUsed: { backgroundColor: '#3DAE74', borderColor: '#3DAE74' },
  phraseSummaryText: { flex: 1, fontFamily: FONT_FAMILY.semiBold, fontSize: 13, color: COLORS.text, textAlign: 'left' },
  phraseSummaryTextMissed: { color: COLORS.muted },
  tryAgainBtn: {
    alignSelf: 'stretch',
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tryAgainText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: COLORS.primary },
  grabber: { width: 44, height: 4, borderRadius: 2, backgroundColor: '#DDD8CE', marginBottom: 14 },
  headerMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' },
  turnChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: '#EFECE6' },
  turnDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#3DAE74' },
  handsFreeChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: '#FFF3EE', borderWidth: 1, borderColor: '#F6CDBE' },
  handsFreeChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  handsFreeChipText: { ...TEXT_STYLES.labelSm, color: COLORS.primary, fontFamily: FONT_FAMILY.semiBold },
  handsFreeChipTextActive: { color: COLORS.white },
  bubbleContext: { alignSelf: 'stretch', backgroundColor: '#F5F2EC', borderWidth: 1, borderColor: '#E8E3D9', opacity: 0.9 },
  bubbleContextText: { color: COLORS.textSecondary, fontSize: 14 },
  contextLabel: { ...TEXT_STYLES.labelSm, color: COLORS.muted, marginBottom: 3 },
  quickActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 6 },
  textComposerBox: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, width: '100%', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8 },
  textComposerInput: { flex: 1, ...TEXT_STYLES.bodyMd, color: COLORS.text, maxHeight: 90, textAlign: 'left' },
  textComposerSendBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  bubbleDivider: { height: 1, backgroundColor: '#E5E0D6', marginTop: 12, marginBottom: 2 },
  micHaloOuter: { width: 128, height: 128, borderRadius: 64, backgroundColor: 'rgba(232,87,47,0.07)', alignItems: 'center', justifyContent: 'center' },
  micHaloInner: { width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(232,87,47,0.12)', alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: '#FDFBF7', paddingHorizontal: SPACING.l },
  centerScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.m,
    backgroundColor: COLORS.background,
  },
  centerText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.l,
    paddingHorizontal: SPACING.l,
    paddingVertical: SPACING.s,
  },
  retryBtnText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.s,
  },
  headerTitle: {
    ...TEXT_STYLES.headlineSm,
    color: COLORS.text,
  },
  headerSub: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  progressText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
    marginTop: SPACING.xs,
  },
  messageList: {
    flex: 1,
  },
  messageListContent: {
    paddingVertical: SPACING.m,
    gap: SPACING.s,
  },
  bubble: { maxWidth: '86%', borderRadius: 22, paddingHorizontal: SPACING.m, paddingVertical: 14, marginBottom: SPACING.s },
  bubbleAssistant: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F0EBE3', shadowColor: '#1A1D26', shadowOpacity: 0.04, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#FF6422',
  },
  bubbleLoading: {
    paddingVertical: SPACING.m,
  },
  bubbleText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.text,
  },
  translationText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  translateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: SPACING.xs,
  },
  translateBtnText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.semiBold,
  },
  bubbleTextUser: {
    color: COLORS.white,
  },
  grammarTip: {
    marginTop: SPACING.xs,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: hexToRgba(COLORS.white, 0.3),
  },
  grammarTipLabel: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: hexToRgba(COLORS.white, 0.85),
  },
  grammarTipText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.white,
    marginTop: 2,
  },
  grammarTipExplanation: {
    ...TEXT_STYLES.labelSm,
    color: hexToRgba(COLORS.white, 0.75),
    marginTop: 2,
  },
  errorText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: SPACING.s,
  },
  recordArea: {
    alignItems: 'center',
    gap: SPACING.s,
    paddingTop: SPACING.s,
  },
  hintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: '#FFF4EE',
    borderWidth: 1,
    borderColor: '#FAD8C7',
    borderRadius: BORDER_RADIUS.l,
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.xs + 2,
  },
  hintBtnDisabled: {
    opacity: 0.5,
  },
  hintBtnText: {
    ...TEXT_STYLES.labelMd,
    color: '#FF6422',
    fontFamily: FONT_FAMILY.semiBold,
  },
  hintBtnCount: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
  },
  hintCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F0EBE3',
    padding: SPACING.m,
    ...SHADOWS.level1,
  },
  hintCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  hintCardTitle: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  hintItem: {
    paddingVertical: SPACING.s,
  },
  hintItemDivider: {
    borderTopWidth: 1,
    borderTopColor: '#F0EBE3',
  },
  hintItemText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.text,
    fontFamily: FONT_FAMILY.semiBold,
  },
  hintItemTranslation: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  recordBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FF6422',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.level2,
  },
  recordBtnDisabled: {
    opacity: 0.4,
  },
  preparingText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6422',
  },
  recordBtnActive: {
    backgroundColor: COLORS.error,
  },
  recordTimer: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.error,
    fontFamily: FONT_FAMILY.semiBold,
  },
  recordLimitHint: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
  },
  recordHint: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  endedCard: {
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F0EBE3',
    padding: SPACING.l,
    ...SHADOWS.level1,
  },
  endedTitle: {
    ...TEXT_STYLES.headlineSm,
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  endedSub: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.s,
  },
  confirmBtn: {
    backgroundColor: '#FF6422',
    borderRadius: 18,
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.l,
    alignItems: 'center',
  },
  confirmBtnText: {
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
  },
});
