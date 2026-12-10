import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Smile,
  Sparkles,
  Volume2,
  Wind,
  X,
} from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';

import { FONT_FAMILY } from '../../../theme/typography';
import { SHADOWS } from '../../../theme/elevation';

export interface WarmUpStep {
  id: string;
  emoji: string;
  titleFa: string;
  titleEn: string;
  targetMuscleFa: string;
  durationSec: number;
  color: string;
  bgColor: string;
  instructionFa: string;
  whyFa: string;
  proTipFa: string;
}

export const WARM_UP_STEPS: WarmUpStep[] = [
  {
    id: 'jaw_release',
    emoji: '😮',
    titleFa: '۱. رهایی و کشش فک (Jaw Drop)',
    titleEn: '1. Jaw Drop & Release',
    targetMuscleFa: 'مفصل فک (TMJ)',
    durationSec: 8,
    color: '#059669',
    bgColor: 'rgba(5, 150, 105, 0.1)',
    instructionFa:
      'دهان خود را به آرامی به شکل یک بیضی عمودی باز کنید. فک پایین را شل رها کنید و ۲ بار آرام به چپ و راست تکان دهید.',
    whyFa: 'فارسی‌زبانان اغلب با فک بسته صحبت می‌کنند؛ این کشش تنش و انقباض اولیه را رفع می‌کند.',
    proTipFa: 'هیچ فشاری نیاورید؛ فرض کنید فک پایین بدون وزن آویزان است.',
  },
  {
    id: 'lip_trill',
    emoji: '💨',
    titleFa: '۲. لرزش لب‌ها یا موتورقایقی (Lip Trills)',
    titleEn: '2. Lip Trills (Motorboat)',
    targetMuscleFa: 'عضلات لب و کنترل بازدم',
    durationSec: 8,
    color: '#2563EB',
    bgColor: 'rgba(37, 99, 235, 0.1)',
    instructionFa:
      'لب‌ها را آرام بدون انقباض روی هم بگذارید و هوا را با صدای لرزان «بِررررر» (Brrr) به بیرون بدمید تا لب‌ها بلرزند.',
    whyFa: 'خون‌رسانی به لب‌ها را افزایش داده و خشکی و گرفتگی کلام را از بین می‌برد.',
    proTipFa: 'اگر لرزش سخت بود، با دو انگشت گوشه‌های گونه را آرام به بالا نگه دارید.',
  },
  {
    id: 'tongue_circle',
    emoji: '👅',
    titleFa: '۳. چرخش زبان دور دندان‌ها (Tongue Circles)',
    titleEn: '3. Tongue Circles',
    targetMuscleFa: 'نوک زبان و تارهای صوتی',
    durationSec: 8,
    color: '#D97706',
    bgColor: 'rgba(217, 119, 6, 0.1)',
    instructionFa:
      'با دهان بسته، نوک زبان را روی دیواره بیرونی دندان‌ها بچرخانید. ۳ دور در جهت ساعت‌گرد و ۳ دور پادساعت‌گرد.',
    whyFa: 'آمادگی حیاتی عضلات زبان برای ادای دقیق و سریع حروف چالشی مانند /r/ و /l/.',
    proTipFa: 'چرخش را پیوسته و با لمس تمام دندان‌ها انجام دهید.',
  },
  {
    id: 'vowel_shapes',
    emoji: '🗣️',
    titleFa: '۴. فرم‌دهی اغراق‌آمیز واکه‌ها (O - E - A - U)',
    titleEn: '4. Exaggerated Vowel Shapes',
    targetMuscleFa: 'دامنه حرکتی گونه و دهان',
    durationSec: 8,
    color: '#7C3AED',
    bgColor: 'rgba(124, 58, 237, 0.1)',
    instructionFa:
      'حروف «O - E - A - U» را با باز کردن کامل و اغراق‌آمیز دهان و تغییر واضح فرم لب‌ها به ترتیب ادا کنید.',
    whyFa: 'جلوگیری از مِن‌مِن کردن (Mumbling) و ارتقای چشم‌گیر وضوح لهجه در شادوئینگ.',
    proTipFa: 'تصور کنید برای فردی که لب‌خوانی می‌کند صحبت می‌کنید!',
  },
];

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

const STEP_ICONS = [Smile, Wind, Sparkles, Volume2];

interface VocalWarmUpModalProps {
  visible: boolean;
  onClose: () => void;
  onComplete?: () => void;
  rtl?: boolean;
}

export const VocalWarmUpModal: React.FC<VocalWarmUpModalProps> = ({
  visible,
  onClose,
  onComplete,
  rtl = true,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(8);
  const [isRunning, setIsRunning] = useState(true);
  const [isFinished, setIsFinished] = useState(false);

  const currentStep = WARM_UP_STEPS[stepIdx] || WARM_UP_STEPS[0];
  const timerRef = useRef<any>(null);

  // ریست هنگام باز شدن مجدد مودال
  useEffect(() => {
    if (visible) {
      setStepIdx(0);
      setSecondsLeft(WARM_UP_STEPS[0].durationSec);
      setIsRunning(true);
      setIsFinished(false);
    } else {
      setIsRunning(false);
    }
  }, [visible]);

  // شمارشگر معکوس زمان هر تمرین
  useEffect(() => {
    if (!visible || isFinished) return;

    if (isRunning && secondsLeft > 0) {
      timerRef.current = setTimeout(() => {
        setSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (isRunning && secondsLeft === 0) {
      // رفتن به تمرین بعدی یا اتمام
      if (stepIdx < WARM_UP_STEPS.length - 1) {
        const nextIdx = stepIdx + 1;
        setStepIdx(nextIdx);
        setSecondsLeft(WARM_UP_STEPS[nextIdx].durationSec);
      } else {
        setIsFinished(true);
        setIsRunning(false);
      }
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [visible, isRunning, secondsLeft, stepIdx, isFinished]);

  const handleNextStep = () => {
    if (stepIdx < WARM_UP_STEPS.length - 1) {
      const nextIdx = stepIdx + 1;
      setStepIdx(nextIdx);
      setSecondsLeft(WARM_UP_STEPS[nextIdx].durationSec);
      setIsRunning(true);
    } else {
      setIsFinished(true);
      setIsRunning(false);
    }
  };

  const handlePrevStep = () => {
    if (stepIdx > 0) {
      const prevIdx = stepIdx - 1;
      setStepIdx(prevIdx);
      setSecondsLeft(WARM_UP_STEPS[prevIdx].durationSec);
      setIsRunning(true);
      setIsFinished(false);
    }
  };

  const handleResetCurrent = () => {
    setSecondsLeft(currentStep.durationSec);
    setIsRunning(true);
  };

  const handleFinishAndStart = () => {
    onClose();
    if (onComplete) onComplete();
  };

  const row = rtl && styles.rowReverse;
  const ta = rtl ? styles.textRight : styles.textLeft;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Header */}
          <View style={[styles.header, row]}>
            <View style={[styles.titleGroup, row]}>
              <View style={styles.headerIconCircle}>
                <Flame size={18} color="#FF4D15" />
              </View>
              <View>
                <Text style={[styles.headerTitle, ta]}>
                  {rtl ? 'آماده‌سازی عضلات گفتاری' : 'Vocal & Jaw Warm-up'}
                </Text>
                <Text style={[styles.headerSubtitle, ta]}>
                  {rtl ? 'روتین ۳۰ ثانیه‌ای تقویت فک و زبان' : '30-second articulatory warm-up'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={18} color="#181615" />
            </TouchableOpacity>
          </View>

          {/* Segmented Progress Bar */}
          <View style={[styles.progressRow, row]}>
            {WARM_UP_STEPS.map((s, idx) => {
              const completed = idx <= stepIdx || isFinished;
              return (
                <View
                  key={s.id}
                  style={[
                    styles.progressSegment,
                    completed && { backgroundColor: '#0E7C5B' },
                  ]}
                />
              );
            })}
          </View>

          {/* Body Content */}
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {isFinished ? (
              // صفحه تبریک و اتمام گرم کردن
              <View style={styles.finishedCard}>
                <View style={styles.finishedIconCircle}>
                  <Award size={40} color="#059669" />
                </View>
                <Text style={styles.finishedTitle}>
                  {rtl ? 'عالی بود! عضلات شما آماده شدند 🎉' : 'Awesome! You are warmed up 🎉'}
                </Text>
                <Text style={styles.finishedDesc}>
                  {rtl
                    ? 'فک، لب‌ها و زبان شما اکنون در حالت ایده‌آل برای تلفظ روان، دقیق و بدون گرفتگی کلمات انگلیسی هستند.'
                    : 'Your jaw, lips, and tongue are now fully prepared for fluent and natural shadowing practice.'}
                </Text>

                <TouchableOpacity
                  style={[styles.primaryActionBtn, { backgroundColor: '#059669' }]}
                  activeOpacity={0.88}
                  onPress={handleFinishAndStart}
                >
                  <Sparkles size={18} color="#FFFFFF" />
                  <Text style={styles.primaryActionBtnText}>
                    {rtl ? 'شروع تمرین شادوئینگ 🎙️' : 'Start Shadowing Now 🎙️'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.repeatBtn} activeOpacity={0.7} onPress={handleResetCurrent}>
                  <RotateCcw size={14} color="#6B7280" />
                  <Text style={styles.repeatBtnText}>
                    {rtl ? 'تکرار مجدد تمرینات' : 'Repeat Warm-up'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              // کارت تمرین فعلی
              <View style={styles.exerciseCard}>
                {/* Step Meta Row */}
                <View style={[styles.stepMetaRow, row]}>
                  <Text style={styles.muscleLabelText}>
                    {currentStep.targetMuscleFa}
                  </Text>
                  <Text style={styles.stepCounterText}>
                    {rtl
                      ? `تمرین ${toFa(stepIdx + 1)} از ${toFa(WARM_UP_STEPS.length)}`
                      : `Exercise ${stepIdx + 1} of ${WARM_UP_STEPS.length}`}
                  </Text>
                </View>

                {/* Center Soft Coral Icon */}
                <View style={styles.emojiWrap}>
                  {(() => {
                    const StepIcon = STEP_ICONS[stepIdx] || Wind;
                    return <StepIcon size={26} color="#FF4D15" />;
                  })()}
                </View>

                {/* Exercise Title */}
                <Text style={styles.exerciseTitle}>{currentStep.titleFa}</Text>

                {/* SVG Countdown Ring + Pause/Play */}
                <View style={styles.timerWrap}>
                  <TouchableOpacity
                    style={styles.timerToggleBtn}
                    onPress={() => setIsRunning((prev) => !prev)}
                    activeOpacity={0.75}
                  >
                    {isRunning ? (
                      <Pause size={16} color="#181615" />
                    ) : (
                      <Play size={16} color="#FF4D15" fill="#FF4D15" />
                    )}
                  </TouchableOpacity>
                  <View style={styles.timerSvgBox}>
                    <Svg width={88} height={88} viewBox="0 0 88 88">
                      <Circle
                        cx={44}
                        cy={44}
                        r={38}
                        stroke="#EFECE6"
                        strokeWidth={5}
                        fill="#FFFFFF"
                      />
                      <Circle
                        cx={44}
                        cy={44}
                        r={38}
                        stroke="#FF4D15"
                        strokeWidth={5}
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 38}
                        strokeDashoffset={
                          2 * Math.PI * 38 * (1 - secondsLeft / Math.max(1, currentStep.durationSec))
                        }
                        transform="rotate(-90 44 44)"
                      />
                    </Svg>
                    <View style={styles.timerCenterOverlay}>
                      <Text style={styles.timerDigits}>
                        {rtl ? toFa(secondsLeft) : secondsLeft}
                      </Text>
                      <Text style={styles.timerUnit}>{rtl ? 'ثانیه' : 'sec'}</Text>
                    </View>
                  </View>
                </View>

                {/* Instruction Box */}
                <View style={styles.instructionBox}>
                  <Text style={[styles.instructionText, ta]}>{currentStep.instructionFa}</Text>
                </View>

                {/* Why it works */}
                <View style={styles.whyBox}>
                  <Text style={[styles.whyHeaderText, ta]}>
                    {rtl ? 'چرا این تمرین موثر است؟' : 'Why it works:'}
                  </Text>
                  <Text style={[styles.whyText, ta]}>{currentStep.whyFa}</Text>
                </View>

                {/* Pro tip */}
                <View style={[styles.proTipBox, row]}>
                  <Lightbulb size={15} color="#0E7C5B" style={{ marginTop: 2 }} />
                  <Text style={[styles.proTipText, ta, { flex: 1 }]}>{currentStep.proTipFa}</Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer Controls */}
          {!isFinished && (
            <View style={[styles.footer, row]}>
              <TouchableOpacity
                style={[styles.navBtn, stepIdx === 0 && styles.navBtnDisabled]}
                disabled={stepIdx === 0}
                onPress={handlePrevStep}
                activeOpacity={0.7}
              >
                {rtl ? <ChevronRight size={18} color="#4B5563" /> : <ChevronLeft size={18} color="#4B5563" />}
                <Text style={styles.navBtnText}>{rtl ? 'قبلی' : 'Back'}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryActionBtn, styles.flex1, { backgroundColor: '#FF4D15' }, row]}
                activeOpacity={0.88}
                onPress={handleNextStep}
              >
                <Text style={styles.primaryActionBtnText}>
                  {stepIdx === WARM_UP_STEPS.length - 1
                    ? rtl
                      ? 'اتمام و آماده‌ام'
                      : 'Finish'
                    : rtl
                    ? 'تمرین بعدی'
                    : 'Next'}
                </Text>
                {rtl ? (
                  <ChevronLeft size={17} color="#FFFFFF" />
                ) : (
                  <ChevronRight size={17} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.62)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: '#F9F7F4',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#EFECE6',
    overflow: 'hidden',
    ...SHADOWS.level2,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  textRight: {
    textAlign: 'right',
  },
  textLeft: {
    textAlign: 'left',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF0EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
  },
  headerSubtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#6B6560',
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F2EDE4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#E8E3DC',
  },
  scrollContent: {
    padding: 18,
    paddingTop: 8,
  },
  exerciseCard: {
    alignItems: 'center',
  },
  stepMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
  },
  muscleLabelText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FF4D15',
  },
  stepCounterText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#6B6560',
  },
  emojiWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF0EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  emojiText: {
    fontSize: 30,
  },
  exerciseTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16.5,
    color: '#181615',
    marginBottom: 14,
    textAlign: 'center',
  },
  timerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  timerSvgBox: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerCenterOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerDigits: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 26,
    lineHeight: 30,
    color: '#181615',
  },
  timerUnit: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 10.5,
    color: '#6B6560',
    marginTop: -2,
  },
  timerToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F2EDE4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
    marginBottom: 10,
  },
  instructionText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 22,
    color: '#181615',
  },
  whyBox: {
    width: '100%',
    backgroundColor: '#FFF0EB',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  whyHeaderText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FF4D15',
    marginBottom: 4,
  },
  whyText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    lineHeight: 19,
    color: '#181615',
  },
  proTipBox: {
    width: '100%',
    backgroundColor: '#E9F7F1',
    borderRadius: 16,
    padding: 12,
    gap: 8,
    alignItems: 'flex-start',
  },
  proTipText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#0E7C5B',
    lineHeight: 19,
  },
  finishedCard: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  finishedIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  finishedTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 17,
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  finishedDesc: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 12,
  },
  repeatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    padding: 8,
  },
  repeatBtnText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#6B7280',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
    backgroundColor: '#F9F7F4',
  },
  flex1: {
    flex: 1,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#F2EDE4',
  },
  navBtnDisabled: {
    opacity: 0.35,
  },
  navBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#181615',
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  primaryActionBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
