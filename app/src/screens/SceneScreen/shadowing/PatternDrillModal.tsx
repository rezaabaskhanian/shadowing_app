import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Mic,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import type { DialogueItem } from '../../../data/scenarios';
import { evaluateRecording, type EvaluationResult } from '../../../api/shadowing';
import { ensureMicPermission } from '../../../services/micPermission';
import { FONT_FAMILY } from '../../../theme/typography';

export interface DrillAudioHandlers {
  onRecordingStatus: (
    status: 'recording' | 'stopped' | 'error',
    filePath?: string,
    mimeType?: string
  ) => void;
}

export interface PatternDrillData {
  template: string;
  usageFa: string;
  usageEn: string;
  variations: {
    full: string;
    slot: string;
    promptQuestion?: string;
  }[];
}

interface PatternRule {
  regex: RegExp;
  template: string;
  usageFa: string;
  usageEn: string;
  promptQuestion: string;
  slots: string[];
  build: (slot: string) => string;
}

const PATTERN_RULES: PatternRule[] = [
  {
    regex: /\bcan i get (?:a |an |the )?(.+?)(?:,?\s*please)?[.!?]*$/i,
    template: 'Can I get _____, please?',
    usageFa: 'برای سفارش یا درخواست مودبانه در کافه، رستوران و فروشگاه',
    usageEn: 'Polite way to order or ask for something',
    promptQuestion: 'Hi! What can I get for you today?',
    slots: ['a coffee', 'an iced latte', 'the bill'],
    build: (s) => `Can I get ${s}, please?`,
  },
  {
    regex: /\bcould i have (?:a |an |the )?(.+?)(?:,?\s*please)?[.!?]*$/i,
    template: 'Could I have _____, please?',
    usageFa: 'درخواست رسمی‌تر و محترمانه در هتل، هواپیما یا رستوران',
    usageEn: 'Slightly more formal polite request',
    promptQuestion: 'How may I help you?',
    slots: ['the menu', 'a glass of water', 'my receipt'],
    build: (s) => `Could I have ${s}, please?`,
  },
  {
    regex: /\bi(?:'d| would) like (?:to )?(.+?)(?:,?\s*please)?[.!?]*$/i,
    template: "I'd like _____, please.",
    usageFa: 'بیان خواسته یا انتخاب خودتان به شکل طبیعی و روان',
    usageEn: 'Natural way to state what you want',
    promptQuestion: 'Welcome! What would you like?',
    slots: ['a table for two', 'to check in', 'a quiet room'],
    build: (s) => `I'd like ${s}, please.`,
  },
  {
    regex: /\bdo you have (.+?)[.!?]*$/i,
    template: 'Do you have _____?',
    usageFa: 'پرسیدن درباره موجود بودن کالا، جا یا خدمات',
    usageEn: 'Ask if something is available',
    promptQuestion: 'Is there anything special you need?',
    slots: ['a larger size', 'oat milk', 'free Wi-Fi'],
    build: (s) => `Do you have ${s}?`,
  },
  {
    regex: /\bwhere (?:is|can i find) (?:the )?(.+?)[.!?]*$/i,
    template: 'Where is the _____?',
    usageFa: 'پرسیدن آدرس یا محل چیزی در فرودگاه، شهر یا فروشگاه',
    usageEn: 'Ask where a place or item is located',
    promptQuestion: 'Can I help you find something?',
    slots: ['nearest station', 'boarding gate', 'restroom'],
    build: (s) => `Where is the ${s}?`,
  },
  {
    regex: /\bhow much (?:is|does) (.+?)[.!?]*$/i,
    template: 'How much is _____?',
    usageFa: 'پرسیدن قیمت یا هزینه پیش از خرید',
    usageEn: 'Ask about the price of something',
    promptQuestion: 'Would you like to know the price?',
    slots: ['this jacket', 'a ticket', 'the total'],
    build: (s) => `How much is ${s}?`,
  },
  {
    regex: /\bi(?:'m| am) looking for (.+?)[.!?]*$/i,
    template: "I'm looking for _____.",
    usageFa: 'وقتی دنبال جنس، آدرس یا بخش خاصی می‌گردید',
    usageEn: 'Tell someone what you are trying to find',
    promptQuestion: 'What are you looking for?',
    slots: ['a pharmacy', 'a gift', 'the exit'],
    build: (s) => `I'm looking for ${s}.`,
  },
];

/** استخراج الگوی جمله‌سازی + سوال محرک به سبک Speak از دیالوگ‌های صحنه */
export const buildPatternDrillFromDialogues = (items: DialogueItem[]): PatternDrillData | null => {
  for (const item of items) {
    const text = (item.dialogue || '').trim();
    if (!text) continue;
    for (const rule of PATTERN_RULES) {
      const m = text.match(rule.regex);
      if (m && m[1]) {
        const extracted = m[1].trim().replace(/[.!?]+$/, '');
        const uniqueSlots = Array.from(
          new Set([extracted, ...rule.slots].map((s) => s.trim()).filter(Boolean))
        ).slice(0, 3);
        return {
          template: rule.template,
          usageFa: rule.usageFa,
          usageEn: rule.usageEn,
          variations: uniqueSlots.map((slot) => ({
            slot,
            full: rule.build(slot),
            promptQuestion: rule.promptQuestion,
          })),
        };
      }
    }
  }

  const candidates = items
    .map((d) => (d.dialogue || '').trim())
    .filter((t) => {
      const wc = t.split(/\s+/).length;
      return wc >= 3 && wc <= 9;
    });
  if (candidates.length === 0) return null;

  const variations = candidates.slice(0, 3).map((sentence) => ({
    slot: sentence,
    full: sentence,
  }));

  return {
    template: variations[0].full,
    usageFa: 'جمله‌های کلیدی این صحنه را با صدای بلند تکرار کن تا سیستم تلفظت را بسنجد.',
    usageEn: 'Say these key scene lines aloud to check your pronunciation.',
    variations,
  };
};

interface PatternDrillModalProps {
  visible: boolean;
  onClose: () => void;
  dialogueItems: DialogueItem[];
  onSpeakText: (text: string) => void;
  onStartRecord: () => void;
  onStopRecord: () => void;
  registerAudioHandlers: (handlers: DrillAudioHandlers | null) => void;
  rtl: boolean;
}

export const PatternDrillModal: React.FC<PatternDrillModalProps> = ({
  visible,
  onClose,
  dialogueItems,
  onSpeakText,
  onStartRecord,
  onStopRecord,
  registerAudioHandlers,
  rtl,
}) => {
  const drill = useMemo(() => buildPatternDrillFromDialogues(dialogueItems), [dialogueItems]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [doneIndices, setDoneIndices] = useState<number[]>([]);
  const [recordPhase, setRecordPhase] = useState<'idle' | 'recording' | 'scoring'>('idle');
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const recordStartedAtRef = useRef(0);

  const currentVar = drill?.variations[activeIdx] || drill?.variations[0];
  const currentTargetRef = useRef(currentVar?.full || '');
  currentTargetRef.current = currentVar?.full || '';

  useEffect(() => {
    if (visible) {
      setActiveIdx(0);
      setDoneIndices([]);
      setRecordPhase('idle');
      setEvaluation(null);
      setEvalError(null);
    }
  }, [visible]);

  const handleRecordingStopped = useCallback(
    async (filePath: string, mimeType?: string) => {
      const targetText = currentTargetRef.current;
      if (!targetText) {
        setRecordPhase('idle');
        return;
      }
      setRecordPhase('scoring');
      setEvalError(null);
      const duration = Math.max(
        1,
        Math.round((Date.now() - recordStartedAtRef.current) / 1000)
      );
      try {
        const res = await evaluateRecording({
          filePath,
          mimeType,
          targetText,
          duration,
        });
        setEvaluation(res);
        if (res.overall_score >= 60) {
          setDoneIndices((prev) => (prev.includes(activeIdx) ? prev : [...prev, activeIdx]));
        }
      } catch {
        setEvalError(rtl ? 'بررسی صدا ناموفق بود؛ دوباره امتحان کنید' : 'Could not score audio');
      } finally {
        setRecordPhase('idle');
      }
    },
    [activeIdx, rtl]
  );

  useEffect(() => {
    if (!visible) {
      registerAudioHandlers(null);
      return;
    }
    registerAudioHandlers({
      onRecordingStatus: (status, filePath, mimeType) => {
        if (status === 'recording') {
          recordStartedAtRef.current = Date.now();
          setRecordPhase('recording');
          setEvaluation(null);
          setEvalError(null);
        } else if (status === 'stopped' && filePath) {
          handleRecordingStopped(filePath, mimeType);
        } else if (status === 'error') {
          setRecordPhase('idle');
          setEvalError(rtl ? 'خطا در ضبط صدا' : 'Recording failed');
        }
      },
    });
    return () => registerAudioHandlers(null);
  }, [visible, registerAudioHandlers, handleRecordingStopped, rtl]);

  if (!drill || !currentVar) return null;

  const allDone = doneIndices.length >= drill.variations.length;

  const startMic = async () => {
    const granted = await ensureMicPermission();
    if (!granted) {
      setEvalError(rtl ? 'اجازه دسترسی به میکروفون لازم است' : 'Microphone permission required');
      return;
    }
    setEvaluation(null);
    setEvalError(null);
    onStartRecord();
  };

  const goNextVariation = () => {
    setDoneIndices((prev) => (prev.includes(activeIdx) ? prev : [...prev, activeIdx]));
    setEvaluation(null);
    setEvalError(null);
    if (activeIdx + 1 < drill.variations.length) {
      const next = activeIdx + 1;
      setActiveIdx(next);
      onSpeakText(drill.variations[next].full);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />

        {/* Header */}
        <View style={[styles.header, rtl && styles.rowReverse]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={8}>
            <X size={20} color="#181615" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>
              {rtl ? 'تمرین الگومحور (Speak)' : 'Pattern Drill'}
            </Text>
            <Text style={styles.headerSub}>
              {rtl
                ? `${doneIndices.length} از ${drill.variations.length} تکرار موفق`
                : `${doneIndices.length} of ${drill.variations.length} passed`}
            </Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        {/* Progress segments */}
        <View style={styles.progressRow}>
          {drill.variations.map((_, i) => {
            const done = doneIndices.includes(i);
            const active = i === activeIdx;
            return (
              <View
                key={i}
                style={[
                  styles.progressBarSeg,
                  done && styles.progressSegDone,
                  active && !done && styles.progressSegActive,
                ]}
              />
            );
          })}
        </View>

        {/* Pattern Card */}
        <View style={styles.patternCard}>
          <View style={[styles.patternBadge, rtl && styles.rowReverse]}>
            <Sparkles size={13} color="#FF4D15" />
            <Text style={styles.patternBadgeText}>
              {rtl ? 'الگوی طلایی این صحنه' : 'Key Pattern'}
            </Text>
          </View>
          <Text style={styles.templateText}>{drill.template}</Text>
          <Text style={[styles.usageText, rtl && styles.textRight]}>
            {rtl ? drill.usageFa : drill.usageEn}
          </Text>
        </View>

        {/* Active Variation Drill with Q&A + Word-by-Word Feedback */}
        <View style={styles.drillCard}>
          {!!currentVar.promptQuestion && (
            <TouchableOpacity
              style={styles.questionBubble}
              onPress={() => onSpeakText(currentVar.promptQuestion!)}
              activeOpacity={0.8}
            >
              <Volume2 size={14} color="#6B6560" />
              <Text style={styles.questionText}>"{currentVar.promptQuestion}"</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.drillPromptLabel}>
            {rtl
              ? `تکرار ${activeIdx + 1}: با صدای بلند بگو`
              : `Drill ${activeIdx + 1}: Say aloud`}
          </Text>

          {evaluation?.words && evaluation.words.length > 0 ? (
            <View style={styles.scoredWordsWrap}>
              {evaluation.words.map((w, idx) => {
                const color =
                  w.score >= 70
                    ? '#0E7C5B'
                    : w.score >= 45
                    ? '#D97706'
                    : '#DC2626';
                return (
                  <Text key={idx} style={[styles.scoredWord, { color }]}>
                    {w.word}{' '}
                  </Text>
                );
              })}
            </View>
          ) : (
            <Text style={styles.drillSentence}>{currentVar.full}</Text>
          )}

          {evaluation && (
            <View
              style={[
                styles.scorePill,
                evaluation.overall_score >= 60 ? styles.scorePillPass : styles.scorePillRetry,
              ]}
            >
              <Text
                style={[
                  styles.scorePillText,
                  evaluation.overall_score >= 60
                    ? styles.scorePillTextPass
                    : styles.scorePillTextRetry,
                ]}
              >
                {rtl
                  ? `نمره تلفظ: ${Math.round(evaluation.overall_score)}٪`
                  : `Score: ${Math.round(evaluation.overall_score)}%`}
              </Text>
            </View>
          )}

          {!!evalError && <Text style={styles.errorText}>{evalError}</Text>}

          <TouchableOpacity
            style={styles.listenPill}
            onPress={() => onSpeakText(currentVar.full)}
            activeOpacity={0.85}
          >
            <Volume2 size={17} color="#FF4D15" />
            <Text style={styles.listenPillText}>{rtl ? 'شنیدن تلفظ' : 'Listen'}</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom CTA: Real Mic Recording + Next */}
        <View style={styles.footer}>
          {allDone ? (
            <TouchableOpacity style={styles.doneBtn} onPress={onClose} activeOpacity={0.85}>
              <Check size={18} color="#FFFFFF" />
              <Text style={styles.doneBtnText}>
                {rtl ? 'عالی! بازگشت به صحنه' : 'Great! Back to Scene'}
              </Text>
            </TouchableOpacity>
          ) : evaluation && evaluation.overall_score >= 60 ? (
            <View style={styles.footerSplit}>
              <TouchableOpacity style={styles.retryIconBtn} onPress={startMic} activeOpacity={0.8}>
                <RotateCcw size={18} color="#181615" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.doneBtn, { flex: 1 }]}
                onPress={goNextVariation}
                activeOpacity={0.85}
              >
                <Check size={18} color="#FFFFFF" />
                <Text style={styles.doneBtnText}>
                  {activeIdx + 1 < drill.variations.length
                    ? rtl
                      ? 'آفرین! جمله بعدی'
                      : 'Nice! Next Drill'
                    : rtl
                    ? 'تکمیل تمرین ✓'
                    : 'Complete ✓'}
                </Text>
                {activeIdx + 1 < drill.variations.length &&
                  (rtl ? (
                    <ChevronLeft size={16} color="#FFF" />
                  ) : (
                    <ChevronRight size={16} color="#FFF" />
                  ))}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.footerActionsCol}>
              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  recordPhase === 'recording' && styles.recordingBtn,
                  recordPhase === 'scoring' && styles.scoringBtn,
                ]}
                onPress={recordPhase === 'recording' ? onStopRecord : startMic}
                disabled={recordPhase === 'scoring'}
                activeOpacity={0.85}
              >
                {recordPhase === 'scoring' ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>
                      {rtl ? 'در حال بررسی تلفظ...' : 'Scoring...'}
                    </Text>
                  </>
                ) : recordPhase === 'recording' ? (
                  <>
                    <Square size={16} color="#FFFFFF" fill="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>
                      {rtl ? 'در حال ضبط... توقف و بررسی' : 'Recording... Tap to Check'}
                    </Text>
                  </>
                ) : (
                  <>
                    <Mic size={18} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>
                      {evaluation
                        ? rtl
                          ? 'تکرار دوباره با میکروفون'
                          : 'Try Again'
                        : rtl
                        ? 'شروع ضبط و بررسی'
                        : 'Tap to Speak'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={goNextVariation} style={styles.skipLinkBtn}>
                <Text style={styles.skipLinkText}>
                  {rtl ? 'رد شدن و رفتن به جمله بعد' : 'Skip to next'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 20) + 12 : 54,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: '#181615' },
  headerSub: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560', marginTop: 2 },
  progressRow: { flexDirection: 'row', gap: 6, marginBottom: 18 },
  progressBarSeg: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#EAE4DA',
  },
  progressSegActive: { backgroundColor: '#FF4D15' },
  progressSegDone: { backgroundColor: '#0E7C5B' },
  patternCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    marginBottom: 14,
  },
  patternBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#FFF0EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  patternBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#FF4D15' },
  templateText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 18,
    color: '#181615',
    textAlign: 'left',
    marginBottom: 4,
  },
  usageText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560', lineHeight: 19 },
  drillCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  questionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  questionText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: '#6B6560',
  },
  drillPromptLabel: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#6B6560' },
  drillSentence: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 21,
    lineHeight: 30,
    color: '#181615',
    textAlign: 'center',
  },
  scoredWordsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  scoredWord: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 21,
    lineHeight: 30,
  },
  scorePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  scorePillPass: { backgroundColor: '#E9F7F1' },
  scorePillRetry: { backgroundColor: '#FFF0EB' },
  scorePillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5 },
  scorePillTextPass: { color: '#0E7C5B' },
  scorePillTextRetry: { color: '#FF4D15' },
  errorText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#DC2626',
    textAlign: 'center',
  },
  listenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF0EB',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  listenPillText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#FF4D15' },
  footer: { marginTop: 14 },
  footerActionsCol: { gap: 8, alignItems: 'center' },
  footerSplit: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  retryIconBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF4D15',
    borderRadius: 999,
    height: 54,
  },
  recordingBtn: { backgroundColor: '#DC2626' },
  scoringBtn: { opacity: 0.75 },
  primaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0E7C5B',
    borderRadius: 999,
    height: 54,
  },
  doneBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  skipLinkBtn: { paddingVertical: 6 },
  skipLinkText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
});
