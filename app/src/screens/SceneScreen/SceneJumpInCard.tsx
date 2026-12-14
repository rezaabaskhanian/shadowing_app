import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Check,
  Languages,
  Lightbulb,
  Mic,
  PenLine,
  Radio,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY, TEXT_STYLES } from '../../theme/typography';
import { absUrl } from '../../api/config';
import { ForbiddenError } from '../../api/client';
import { ensureMicPermission } from '../../services/micPermission';
import {
  getConversationSuggestions,
  sendConversationTextTurn,
  sendConversationTurn,
  startConversation,
  type ConversationRole,
  type ConversationSuggestion,
  type SeedTurn,
} from '../../api/conversation';

const VAD_SPEECH_THRESHOLD_DB = -36;
const VAD_SILENCE_STOP_MS = 1400;
const MAX_TURN_RECORD_MS = 20000;

export interface JumpInAudioHandlers {
  onPlaybackStatus: (status: 'loading' | 'playing' | 'paused' | 'finished' | 'error' | 'no_audio') => void;
  onRecordingStatus: (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => void;
  onRecordingMeter: (db: number, positionMs: number) => void;
}

interface JumpInMessage {
  role: ConversationRole;
  text: string;
  textFa?: string;
  audioUrl?: string;
  grammarCorrection?: string;
  grammarExplanation?: string;
}

interface SceneJumpInCardProps {
  scenarioId: string;
  sceneTitle?: string;
  sceneCategory?: string;
  seedLines: SeedTurn[];
  onClose: () => void;
  onOpenPaywall: () => void;
  onPlayAudio: (uri: string) => void;
  onStartRecord: () => void;
  onStopRecord: () => void;
  registerAudioHandlers: (handlers: JumpInAudioHandlers | null) => void;
}

const buildGuidedGoals = (title?: string, category?: string): string[] => {
  const hay = `${title || ''} ${category || ''}`.toLowerCase();
  if (/cafe|café|coffee|latte|bakery|barista/.test(hay)) {
    return ['۱. نوشیدنی سفارش بده', '۲. سایز یا نوع شیر را بگو', '۳. قیمت بپرس و تشکر کن'];
  }
  if (/hotel|check-in|reception|concierge/.test(hay)) {
    return ['۱. رزرو خودت را بگو', '۲. امکانات/ساعت را بپرس', '۳. کلید اتاق را بگیر'];
  }
  if (/airport|flight|taxi|train|travel|boarding/.test(hay)) {
    return ['۱. مقصد یا کارت را بگو', '۲. گیت یا مسیر را بپرس', '۳. تایید و تشکر کن'];
  }
  if (/restaurant|dinner|lunch|food|pizza/.test(hay)) {
    return ['۱. میز یا غذا سفارش بده', '۲. جزئیات/آلرژی را بگو', '۳. صورتحساب را بخواه'];
  }
  if (/doctor|pharmacy|clinic|dentist|hospital/.test(hay)) {
    return ['۱. علائم یا نیازت را بگو', '۲. دوز یا زمان را بپرس', '۳. دستور را تایید کن'];
  }
  return ['۱. گفتگو را شروع کن', '۲. یک سوال کوتاه بپرس', '۳. پاسخ بده و جمع‌بندی کن'];
};

/**
 * کارت مشارکت زنده داخل خودِ صفحه‌ی صحنه: تصویر و دوربین صحنه بالا سر جایش
 * می‌ماند و کاربر وسط درس می‌تواند جمله‌ای اضافه کند یا مکالمه‌ی زنده داشته باشد.
 */
export const SceneJumpInCard: React.FC<SceneJumpInCardProps> = ({
  scenarioId,
  sceneTitle,
  sceneCategory,
  seedLines,
  onClose,
  onOpenPaywall,
  onPlayAudio,
  onStartRecord,
  onStopRecord,
  registerAudioHandlers,
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const autoListenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopRequestedRef = useRef(false);
  const vadSpeechDetectedRef = useRef(false);
  const vadLastSpeechAtRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<JumpInMessage[]>([]);
  const [shownFa, setShownFa] = useState<Record<number, boolean>>({});
  const [recordPhase, setRecordPhase] = useState<'idle' | 'recording' | 'sending'>('idle');
  const [handsFree, setHandsFree] = useState(true);
  const [textOpen, setTextOpen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [suggestions, setSuggestions] = useState<ConversationSuggestion[] | null>(null);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [isEnded, setIsEnded] = useState(false);

  const guidedGoals = React.useMemo(
    () => buildGuidedGoals(sceneTitle, sceneCategory),
    [sceneTitle, sceneCategory]
  );
  const userTurnsCount = messages.filter((m) => m.role === 'user').length;

  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const recordPhaseRef = useRef(recordPhase);
  recordPhaseRef.current = recordPhase;
  const isEndedRef = useRef(isEnded);
  isEndedRef.current = isEnded;
  const textOpenRef = useRef(textOpen);
  textOpenRef.current = textOpen;

  const lastSeedLine = seedLines.length > 0 ? seedLines[seedLines.length - 1] : null;

  const beginListening = useCallback(async () => {
    if (autoListenTimerRef.current) {
      clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
    const granted = await ensureMicPermission();
    if (!granted) {
      setError('برای مکالمه زنده اجازه میکروفون لازم است');
      setHandsFree(false);
      return;
    }
    stopRequestedRef.current = false;
    vadSpeechDetectedRef.current = false;
    vadLastSpeechAtRef.current = 0;
    onStartRecord();
  }, [onStartRecord]);

  const endListening = useCallback(() => {
    stopRequestedRef.current = true;
    onStopRecord();
  }, [onStopRecord]);

  const applyTurnResult = useCallback(
    (res: Awaited<ReturnType<typeof sendConversationTurn>>) => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'user',
          text: res.user_transcript,
          grammarCorrection: res.user_grammar_correction,
          grammarExplanation: res.user_grammar_explanation,
        },
        {
          role: 'assistant',
          text: res.assistant_text,
          textFa: res.assistant_text_fa,
          audioUrl: res.assistant_audio_url,
        },
      ]);
      setSuggestions(null);
      setIsEnded(res.is_ended);
      if (res.assistant_audio_url) {
        onPlayAudio(absUrl(res.assistant_audio_url));
      } else if (handsFreeRef.current && !res.is_ended && !textOpenRef.current) {
        autoListenTimerRef.current = setTimeout(() => {
          if (handsFreeRef.current && !isEndedRef.current && recordPhaseRef.current === 'idle') {
            beginListening();
          }
        }, 300);
      }
    },
    [beginListening, onPlayAudio]
  );

  const sendVoiceTurn = useCallback(
    async (filePath: string, mimeType?: string) => {
      if (!conversationId) return;
      setError(null);
      setRecordPhase('sending');
      try {
        const res = await sendConversationTurn(conversationId, filePath, mimeType);
        applyTurnResult(res);
      } catch (err) {
        if (err instanceof ForbiddenError) {
          onClose();
          onOpenPaywall();
          return;
        }
        setError(err instanceof Error ? err.message : 'ارسال صدا ناموفق بود؛ دوباره تلاش کنید');
      } finally {
        setRecordPhase('idle');
      }
    },
    [applyTurnResult, conversationId, onClose, onOpenPaywall]
  );

  const handleSendText = useCallback(async () => {
    const trimmed = customText.trim();
    if (!conversationId || !trimmed || recordPhase === 'sending') return;
    setError(null);
    setRecordPhase('sending');
    try {
      const res = await sendConversationTextTurn(conversationId, trimmed);
      setCustomText('');
      setTextOpen(false);
      applyTurnResult(res);
    } catch (err) {
      if (err instanceof ForbiddenError) {
        onClose();
        onOpenPaywall();
        return;
      }
      setError(err instanceof Error ? err.message : 'ارسال جمله ناموفق بود');
    } finally {
      setRecordPhase('idle');
    }
  }, [applyTurnResult, conversationId, customText, onClose, onOpenPaywall, recordPhase]);

  const handleSuggest = useCallback(async () => {
    if (!conversationId || suggestLoading) return;
    setSuggestLoading(true);
    try {
      const res = await getConversationSuggestions(conversationId);
      setSuggestions(res.suggestions);
    } catch {
      setError('دریافت پیشنهاد جمله ناموفق بود');
    } finally {
      setSuggestLoading(false);
    }
  }, [conversationId, suggestLoading]);

  useEffect(() => {
    registerAudioHandlers({
      onPlaybackStatus: (status) => {
        if (
          status === 'finished' &&
          handsFreeRef.current &&
          !isEndedRef.current &&
          recordPhaseRef.current === 'idle' &&
          !textOpenRef.current
        ) {
          if (autoListenTimerRef.current) clearTimeout(autoListenTimerRef.current);
          autoListenTimerRef.current = setTimeout(() => {
            if (
              handsFreeRef.current &&
              !isEndedRef.current &&
              recordPhaseRef.current === 'idle' &&
              !textOpenRef.current
            ) {
              beginListening();
            }
          }, 250);
        }
      },
      onRecordingStatus: (status, filePath, mimeType) => {
        if (status === 'recording') {
          stopRequestedRef.current = false;
          setRecordPhase('recording');
          return;
        }
        if (status === 'error') {
          setRecordPhase('idle');
          setError('مشکل در دسترسی به میکروفون');
          return;
        }
        if (status === 'stopped' && filePath) {
          sendVoiceTurn(filePath, mimeType);
        }
      },
      onRecordingMeter: (db, positionMs) => {
        if (stopRequestedRef.current) return;
        if (positionMs >= MAX_TURN_RECORD_MS) {
          endListening();
          return;
        }
        if (!handsFreeRef.current || positionMs < 400) return;
        const now = Date.now();
        if (db > VAD_SPEECH_THRESHOLD_DB) {
          vadSpeechDetectedRef.current = true;
          vadLastSpeechAtRef.current = now;
        } else if (vadSpeechDetectedRef.current && now - vadLastSpeechAtRef.current >= VAD_SILENCE_STOP_MS) {
          endListening();
        }
      },
    });
    return () => {
      registerAudioHandlers(null);
      if (autoListenTimerRef.current) clearTimeout(autoListenTimerRef.current);
    };
  }, [beginListening, endListening, registerAudioHandlers, sendVoiceTurn]);

  useEffect(() => {
    let active = true;
    startConversation({ sceneId: scenarioId, seedLines })
      .then((res) => {
        if (!active) return;
        setConversationId(res.conversation_id);
        setMessages([
          {
            role: res.opening_turn.role,
            text: res.opening_turn.text,
            textFa: res.opening_turn.text_fa,
            audioUrl: res.opening_turn.audio_url,
          },
        ]);
        setLoading(false);
        if (res.opening_turn.audio_url) {
          onPlayAudio(absUrl(res.opening_turn.audio_url));
        } else if (handsFreeRef.current) {
          autoListenTimerRef.current = setTimeout(() => {
            if (active && handsFreeRef.current) beginListening();
          }, 300);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ForbiddenError) {
          onClose();
          onOpenPaywall();
          return;
        }
        setError('شروع مشارکت زنده ناموفق بود');
        setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, suggestions]);

  // پیشنهادهای آماده در هر نوبت به‌صورت خودکار لود می‌شوند تا کاربر قفل نکند
  useEffect(() => {
    if (!conversationId || isEnded || loading || suggestions !== null || suggestLoading) return;
    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || lastMsg.role !== 'assistant') return;
    let active = true;
    setSuggestLoading(true);
    getConversationSuggestions(conversationId)
      .then((res) => {
        if (active) setSuggestions(res.suggestions);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSuggestLoading(false);
      });
    return () => {
      active = false;
    };
  }, [conversationId, isEnded, loading, messages, suggestions, suggestLoading]);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.title}>مشارکت زنده در صحنه</Text>
          <TouchableOpacity
            style={[styles.livePill, handsFree && styles.livePillActive]}
            onPress={() => setHandsFree((v) => !v)}
            activeOpacity={0.8}
          >
            <Radio size={12} color={handsFree ? COLORS.white : COLORS.primary} />
            <Text style={[styles.livePillText, handsFree && styles.livePillTextActive]}>
              {handsFree ? 'زنده روشن' : 'زنده خاموش'}
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
          <X size={18} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* اهداف ۳تایی Guided Roleplay به سبک Speak */}
      <View style={styles.goalsCard}>
        <Text style={styles.goalsTitle}>
          اهداف این گفتگو ({Math.min(userTurnsCount, 3)} از ۳)
        </Text>
        <View style={styles.goalsList}>
          {guidedGoals.map((g, idx) => {
            const done = userTurnsCount > idx;
            return (
              <View key={idx} style={[styles.goalRow, done && styles.goalRowDone]}>
                <View style={[styles.goalCheckCircle, done && styles.goalCheckCircleDone]}>
                  {done && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
                </View>
                <Text style={[styles.goalText, done && styles.goalTextDone]} numberOfLines={1}>
                  {g}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {lastSeedLine && (
        <View style={styles.seedBanner}>
          <Text style={styles.seedLabel}>ادامه‌ی صحنه از این جمله:</Text>
          <Text style={styles.seedText} numberOfLines={2}>
            {lastSeedLine.speaker ? `${lastSeedLine.speaker}: ` : ''}
            {lastSeedLine.text}
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.loadingText}>شخصیت صحنه در حال آماده شدن است...</Text>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          style={styles.chatList}
          contentContainerStyle={styles.chatListContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {messages.map((msg, idx) => (
            <View
              key={idx}
              style={[styles.bubble, msg.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant]}
            >
              <Text style={[styles.bubbleText, msg.role === 'user' && styles.bubbleTextUser]}>
                {msg.text}
              </Text>
              {msg.role === 'user' && !!msg.grammarCorrection && (
                <Text style={styles.grammarHint}>
                  اصلاح بهتر: {msg.grammarCorrection}
                </Text>
              )}
              {msg.role === 'assistant' && (
                <View style={styles.assistantActions}>
                  {!!msg.audioUrl && (
                    <TouchableOpacity
                      style={styles.miniAction}
                      onPress={() => onPlayAudio(absUrl(msg.audioUrl!))}
                    >
                      <Volume2 size={13} color={COLORS.primary} />
                      <Text style={styles.miniActionText}>پخش</Text>
                    </TouchableOpacity>
                  )}
                  {!!msg.textFa && (
                    <TouchableOpacity
                      style={styles.miniAction}
                      onPress={() => setShownFa((p) => ({ ...p, [idx]: !p[idx] }))}
                    >
                      <Languages size={13} color={COLORS.primary} />
                      <Text style={styles.miniActionText}>
                        {shownFa[idx] ? 'بستن معنی' : 'معنی'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
              {msg.role === 'assistant' && shownFa[idx] && !!msg.textFa && (
                <Text style={styles.faText}>{msg.textFa}</Text>
              )}
            </View>
          ))}
        </ScrollView>
      )}

      {suggestions && suggestions.length > 0 && (
        <View style={styles.suggestBox}>
          <Text style={styles.suggestTitle}>می‌تونی یکی از این جمله‌ها رو بگی:</Text>
          {suggestions.map((s, i) => (
            <TouchableOpacity
              key={i}
              style={styles.suggestItem}
              onPress={() => {
                setCustomText(s.text);
                setTextOpen(true);
              }}
            >
              <Text style={styles.suggestEn}>{s.text}</Text>
              <Text style={styles.suggestFa}>{s.translation_fa}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {!!error && <Text style={styles.errorText}>{error}</Text>}

      {textOpen && !isEnded && (
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={customText}
            onChangeText={setCustomText}
            placeholder="جمله‌ی انگلیسی خودت را بنویس..."
            placeholderTextColor={COLORS.muted}
            editable={recordPhase !== 'sending'}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!customText.trim() || recordPhase === 'sending') && styles.disabledBtn]}
            onPress={handleSendText}
            disabled={!customText.trim() || recordPhase === 'sending'}
          >
            <Send size={16} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      )}

      {!loading && !isEnded && (
        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={styles.sideBtn}
            onPress={handleSuggest}
            disabled={suggestLoading || recordPhase === 'sending'}
          >
            {suggestLoading ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Lightbulb size={16} color={COLORS.primary} />
            )}
            <Text style={styles.sideBtnText}>پیشنهاد</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.micBtn,
              recordPhase === 'recording' && styles.micBtnRecording,
              recordPhase === 'sending' && styles.disabledBtn,
            ]}
            onPress={recordPhase === 'recording' ? endListening : beginListening}
            disabled={recordPhase === 'sending'}
            activeOpacity={0.85}
          >
            {recordPhase === 'sending' ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : recordPhase === 'recording' ? (
              <Square size={20} color={COLORS.white} fill={COLORS.white} />
            ) : (
              <Mic size={22} color={COLORS.white} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.sideBtn}
            onPress={() => setTextOpen((v) => !v)}
            disabled={recordPhase === 'sending'}
          >
            <PenLine size={16} color={COLORS.primary} />
            <Text style={styles.sideBtnText}>{textOpen ? 'بستن' : 'نوشتن'}</Text>
          </TouchableOpacity>
        </View>
      )}

      {!loading && (
        <Text style={styles.statusHint}>
          {isEnded
            ? 'این بخش تمام شد — می‌توانید به درس برگردید'
            : recordPhase === 'recording'
            ? handsFree
              ? 'حرف بزن، می‌شنوم...'
              : 'در حال ضبط... برای ارسال بزنید'
            : recordPhase === 'sending'
            ? 'در حال پاسخ...'
            : handsFree
            ? 'آماده‌ی شنیدن — نوبت شماست'
            : 'برای صحبت میکروفون را بزنید یا بنویسید'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  title: {
    ...TEXT_STYLES.headlineSm,
    fontSize: 15,
    color: COLORS.text,
    fontFamily: FONT_FAMILY.bold,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: '#F6CDBE',
  },
  livePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  livePillText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.semiBold,
  },
  livePillTextActive: {
    color: COLORS.white,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 12,
    backgroundColor: '#F4F1EA',
  },
  seedBanner: {
    backgroundColor: '#F7F4EE',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E9E3D8',
  },
  seedLabel: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
    marginBottom: 2,
  },
  seedText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
    textAlign: 'left',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 120,
  },
  loadingText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  chatList: {
    flex: 1,
    minHeight: 110,
  },
  chatListContent: {
    gap: 8,
    paddingVertical: 4,
  },
  bubble: {
    maxWidth: '88%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  bubbleAssistant: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
  },
  bubbleText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.text,
    textAlign: 'left',
  },
  bubbleTextUser: {
    color: COLORS.white,
  },
  grammarHint: {
    ...TEXT_STYLES.labelSm,
    color: '#FFF3EE',
    marginTop: 4,
    textAlign: 'left',
  },
  assistantActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  miniAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniActionText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.semiBold,
  },
  faText: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
  },
  suggestBox: {
    backgroundColor: '#FFF8F4',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#F6CDBE',
    gap: 4,
  },
  suggestTitle: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
  },
  suggestItem: {
    paddingVertical: 3,
  },
  suggestEn: {
    ...TEXT_STYLES.bodyMd,
    fontSize: 14,
    color: COLORS.text,
    textAlign: 'left',
  },
  suggestFa: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.textSecondary,
  },
  errorText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.error,
    textAlign: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FAF8F4',
    borderWidth: 1,
    borderColor: '#E5E0D6',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    ...TEXT_STYLES.bodyMd,
    fontSize: 14,
    color: COLORS.text,
    textAlign: 'left',
    paddingVertical: 2,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 4,
  },
  sideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: '#F6CDBE',
  },
  sideBtnText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.semiBold,
  },
  micBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnRecording: {
    backgroundColor: COLORS.error,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  statusHint: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
    textAlign: 'center',
  },
  goalsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 6,
  },
  goalsTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#181615',
    textAlign: 'right',
  },
  goalsList: {
    gap: 4,
  },
  goalRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  goalRowDone: {
    opacity: 0.75,
  },
  goalCheckCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#D6D3CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalCheckCircleDone: {
    backgroundColor: '#0E7C5B',
    borderColor: '#0E7C5B',
  },
  goalText: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#181615',
    textAlign: 'right',
  },
  goalTextDone: {
    textDecorationLine: 'line-through',
    color: '#0E7C5B',
  },
});
