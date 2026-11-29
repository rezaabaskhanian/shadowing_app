import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowUp, Bot, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';
import { askCoach, type CoachAction, type CoachAdvice } from '../../api/coach';

interface ChatTurn {
  role: 'coach' | 'user';
  text: string;
  actions?: CoachAction[];
}

interface PersonalCoachModalProps {
  visible: boolean;
  onClose: () => void;
  initialAdvice: CoachAdvice | null;
  onRunAction: (action: CoachAction) => void;
  isFirstVisit?: boolean;
  rtl: boolean;
}

const GOAL_CHOICES = [
  { id: 'daily', labelFa: '🗣️ مکالمه روزمره و روان', labelEn: 'Everyday Speaking' },
  { id: 'travel', labelFa: '✈️ سفر و موقعیت‌های واقعی', labelEn: 'Travel & Real Life' },
  { id: 'work', labelFa: '💼 کار و مصاحبه شغلی', labelEn: 'Work & Interviews' },
  { id: 'ielts', labelFa: '🎓 آیلتس و مهاجرت', labelEn: 'IELTS & Migration' },
];

const TIME_CHOICES = [
  { id: '5m', labelFa: '⚡ روزی ۵ دقیقه (سبک)', labelEn: '5 min/day' },
  { id: '15m', labelFa: '🔥 روزی ۱۵ دقیقه (استاندارد)', labelEn: '15 min/day' },
  { id: '30m', labelFa: '🚀 روزی ۳۰ دقیقه (جدی)', labelEn: '30 min/day' },
];

const QUICK_PROMPTS_FA = [
  'امروز چی تمرین کنم؟',
  'لغت‌های مرور نشده‌ام چقدرن؟',
  'برای مصاحبه کاری یا سفر یک سناریو بساز',
  'می‌خوام شنیداریم رو قوی کنم',
];

export const PersonalCoachModal: React.FC<PersonalCoachModalProps> = ({
  visible,
  onClose,
  initialAdvice,
  onRunAction,
  isFirstVisit = false,
  rtl,
}) => {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [setupStep, setSetupStep] = useState<'goal' | 'time' | 'done'>(isFirstVisit ? 'goal' : 'done');
  const [selectedGoal, setSelectedGoal] = useState<string>('');

  useEffect(() => {
    if (isFirstVisit) {
      setSetupStep('goal');
      setSelectedGoal('');
    } else {
      setSetupStep('done');
    }
  }, [isFirstVisit]);

  useEffect(() => {
    if (visible && turns.length === 0 && setupStep === 'done') {
      if (initialAdvice) {
        setTurns([
          {
            role: 'coach',
            text: initialAdvice.reply_fa,
            actions: initialAdvice.actions,
          },
        ]);
      } else {
        setTurns([
          {
            role: 'coach',
            text: rtl
              ? 'سلام! من مربی شخصی تو در لینگوفلو هستم. هر سوالی درباره مسیر، لغات یا تمرین امروز داری بپرس یا یکی از گزینه‌های زیر را بزن.'
              : 'Hi! I am your Personal AI Coach. Ask me what to practice next or pick a quick prompt below.',
          },
        ]);
      }
    }
  }, [visible, initialAdvice, turns.length, setupStep, rtl]);

  const sendMessage = async (msgText?: string) => {
    const q = (msgText ?? input).trim();
    if (!q || sending) return;
    setInput('');
    setTurns((prev) => [...prev, { role: 'user', text: q }]);
    setSending(true);
    try {
      const res = await askCoach(q);
      setTurns((prev) => [
        ...prev,
        { role: 'coach', text: res.reply_fa, actions: res.actions },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: 'coach',
          text: rtl
            ? 'الان ارتباط با مربی برقرار نشد؛ می‌تونی مستقیم از پیشنهاد قبلی استفاده کنی.'
            : 'Could not reach the coach right now. Please try again.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const row = rtl ? styles.rowReverse : undefined;
  const tr = rtl ? styles.textRight : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const ctx = initialAdvice?.context;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={[styles.header, row]}>
            <View style={[styles.headerTitleGroup, row]}>
              <View style={styles.avatar}>
                <Bot size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={[styles.title, tr]}>
                  {rtl ? 'مربی هوشمند مسیر' : 'Personal AI Coach'}
                </Text>
                <Text style={[styles.sub, tr]}>
                  {ctx
                    ? (rtl
                        ? `سطح: ${ctx.level} • لایتنر سررسید: ${ctx.due_leitner_count}`
                        : `Level: ${ctx.level} • Due words: ${ctx.due_leitner_count}`)
                    : (rtl ? 'آماده راهنمایی شما' : 'Ready to guide you')}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={10}>
              <X size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.chatScroll} contentContainerStyle={styles.chatContent}>
            {setupStep === 'goal' && (
              <View style={[styles.bubble, styles.coachBubble]}>
                <Text style={[styles.bubbleText, tr, { fontFamily: FONT_FAMILY.bold, marginBottom: 6 }]}>
                  {rtl
                    ? 'سلام! من مربی شخصی تو در لینگوفلو هستم 👋'
                    : 'Hi! I am your Personal AI Coach 👋'}
                </Text>
                <Text style={[styles.bubbleText, tr, { marginBottom: 10 }]}>
                  {rtl
                    ? 'همیشه حواسم به پیشرفت و تمرین‌هات هست تا دقیقاً بدونی قدم بعدی چیه. برای شروع، هدفت از یادگیری انگلیسی چیه؟'
                    : 'I track your progress step-by-step so you always know what to do next. What is your main goal?'}
                </Text>
                <View style={{ gap: 8 }}>
                  {GOAL_CHOICES.map((g) => (
                    <TouchableOpacity
                      key={g.id}
                      style={[styles.choiceBtn, row]}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSelectedGoal(rtl ? g.labelFa : g.labelEn);
                        setSetupStep('time');
                      }}
                    >
                      <Text style={[styles.choiceBtnText, tr]}>
                        {rtl ? g.labelFa : g.labelEn}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {setupStep === 'time' && (
              <View style={[styles.bubble, styles.coachBubble]}>
                <Text style={[styles.bubbleText, tr, { fontFamily: FONT_FAMILY.bold, marginBottom: 6 }]}>
                  {rtl ? `عالی! هدف انتخاب‌شده: ${selectedGoal}` : `Great! Goal: ${selectedGoal}`}
                </Text>
                <Text style={[styles.bubbleText, tr, { marginBottom: 10 }]}>
                  {rtl
                    ? 'حالا بگو روزانه چقدر وقت می‌تونی بذاری تا همین الان اولین قدم مسیرت رو آماده کنم:'
                    : 'How much time can you practice daily?'}
                </Text>
                <View style={{ gap: 8 }}>
                  {TIME_CHOICES.map((tc) => (
                    <TouchableOpacity
                      key={tc.id}
                      style={[styles.choiceBtn, row]}
                      activeOpacity={0.8}
                      onPress={() => {
                        const timeLabel = rtl ? tc.labelFa : tc.labelEn;
                        setSetupStep('done');
                        sendMessage(
                          rtl
                            ? `هدف من «${selectedGoal}» است و روزی «${timeLabel}» وقت دارم. مسیر مرحله‌به‌مرحله امروز رو بهم بگو.`
                            : `My goal is ${selectedGoal} and I have ${timeLabel} daily. Give me my first step.`
                        );
                      }}
                    >
                      <Text style={[styles.choiceBtnText, tr]}>
                        {rtl ? tc.labelFa : tc.labelEn}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {turns.map((turn, idx) => (
              <View
                key={idx}
                style={[
                  styles.bubble,
                  turn.role === 'user' ? styles.userBubble : styles.coachBubble,
                ]}
              >
                <Text
                  style={[
                    styles.bubbleText,
                    turn.role === 'user' && styles.userBubbleText,
                    tr,
                  ]}
                >
                  {turn.text}
                </Text>
                {turn.actions && turn.actions.length > 0 && (
                  <View style={styles.actionsWrap}>
                    {turn.actions.map((act, aIdx) => (
                      <TouchableOpacity
                        key={aIdx}
                        style={[styles.actionPill, row]}
                        activeOpacity={0.85}
                        onPress={() => {
                          onClose();
                          onRunAction(act);
                        }}
                      >
                        <Sparkles size={13} color="#FFFFFF" />
                        <Text style={styles.actionPillText}>{act.label}</Text>
                        <Chevron size={14} color="#FFFFFF" />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ))}
            {sending && (
              <View style={[styles.bubble, styles.coachBubble, { flexDirection: 'row', gap: 8, alignItems: 'center' }]}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.bubbleText}>
                  {rtl ? 'در حال بررسی وضعیت و مسیر شما...' : 'Checking your progress...'}
                </Text>
              </View>
            )}
          </ScrollView>

          {/* پیشنهادهای سریع */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.chipsRow, row]}
          >
            {QUICK_PROMPTS_FA.map((p, i) => (
              <TouchableOpacity
                key={i}
                style={styles.quickChip}
                onPress={() => sendMessage(p)}
                activeOpacity={0.8}
              >
                <Text style={styles.quickChipText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* کادر ارسال پیام */}
          <View style={[styles.inputRow, row]}>
            <TextInput
              style={[styles.input, tr]}
              value={input}
              onChangeText={setInput}
              placeholder={rtl ? 'بپرس چی تمرین کنی یا هدفت چیه...' : 'Ask what to practice next...'}
              placeholderTextColor="#9CA3AF"
              returnKeyType="send"
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!input.trim() || sending) && { opacity: 0.45 }]}
              onPress={() => sendMessage()}
              disabled={!input.trim() || sending}
            >
              <ArrowUp size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FDFBF7',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 16,
    paddingBottom: 24,
    maxHeight: '85%',
    ...SHADOWS.level2,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEAE0',
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: COLORS.text,
  },
  sub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatScroll: {
    maxHeight: 340,
  },
  chatContent: {
    padding: 16,
    gap: 10,
  },
  bubble: {
    borderRadius: 16,
    padding: 12,
    maxWidth: '92%',
  },
  coachBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE0',
    alignSelf: 'flex-start',
  },
  userBubble: {
    backgroundColor: COLORS.primary,
    alignSelf: 'flex-end',
  },
  bubbleText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.text,
  },
  userBubbleText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.medium,
  },
  actionsWrap: {
    marginTop: 10,
    gap: 6,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  actionPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  chipsRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  quickChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DFD3',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  quickChipText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#4B5563',
  },
  choiceBtn: {
    backgroundColor: '#FFF7F2',
    borderWidth: 1,
    borderColor: '#FFD5BE',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  choiceBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: COLORS.primary,
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DFD3',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: COLORS.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

