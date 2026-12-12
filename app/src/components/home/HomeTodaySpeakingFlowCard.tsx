import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Lock, Mic, Sparkles, Zap } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';
import type { DailyFlowState } from '../../data/dailyFlow';

const CORAL = '#FF4D15';
const CORAL_SOFT = '#FFF0EB';
const EMERALD = '#0E7C5B';
const INK = '#181615';
const MUTED = '#66605B';
const BORDER = '#EFECE6';

interface HomeTodaySpeakingFlowCardProps {
  flow: DailyFlowState;
  sceneTitle?: string;
  onStartShadowing: () => void;
  onStartLab: () => void;
  onStartRecall: () => void;
  rtl: boolean;
}

export const HomeTodaySpeakingFlowCard: React.FC<HomeTodaySpeakingFlowCardProps> = ({
  flow,
  sceneTitle,
  onStartShadowing,
  onStartLab,
  onStartRecall,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  const steps = [
    {
      key: 'shadowing' as const,
      num: '۰۱',
      done: flow.shadowing,
      Icon: Mic,
      shortTitle: rtl ? 'بشنو و تکرار کن' : 'Shadow',
      actionTitle: sceneTitle
        ? rtl
          ? `تکرار صحنه: ${sceneTitle}`
          : `Shadow: ${sceneTitle}`
        : rtl
        ? 'بشنو و با صدای بلند تکرار کن'
        : 'Listen & Shadow Out Loud',
      onPress: onStartShadowing,
    },
    {
      key: 'lab' as const,
      num: '۰۲',
      done: flow.lab,
      Icon: Sparkles,
      shortTitle: rtl ? 'جمله‌سازی' : 'Build',
      actionTitle: rtl ? 'جمله رو پله‌به‌پله بساز' : 'Build Sentences Step-by-Step',
      onPress: onStartLab,
    },
    {
      key: 'recall' as const,
      num: '۰۳',
      done: flow.recall,
      Icon: Zap,
      shortTitle: rtl ? 'بدون متن بگو' : 'Recall',
      actionTitle: rtl ? 'بدون نگاه به متن بگو' : 'Speak Without Reading Text',
      onPress: onStartRecall,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const activeStep = steps.find((s) => !s.done) || steps[steps.length - 1];
  const activeIndex = steps.findIndex((s) => s.key === activeStep.key);
  const ActiveIcon = activeStep.Icon;

  return (
    <View style={styles.section}>
      {/* Top Section Header directly on cream canvas */}
      <View style={[styles.headerRow, rr]}>
        <Text style={styles.title}>
          {rtl ? 'روند یادگیری امروز (۳ قدم)' : "Today's 3-Step Method"}
        </Text>
        <Text style={styles.stageLabel}>
          {doneCount === 3
            ? rtl
              ? '۳ از ۳ تکمیل شد ✓'
              : '3 of 3 done ✓'
            : rtl
            ? `مرحله ${Math.min(doneCount + 1, 3)} از ۳`
            : `Step ${Math.min(doneCount + 1, 3)} of 3`}
        </Text>
      </View>

      {/* Connected 3-Circle Stepper */}
      <View style={[styles.stepperWrap, rr]}>
        {steps.map((st, idx) => {
          const isCurrent = st.key === activeStep.key && doneCount < 3;
          const isLocked = !st.done && idx > activeIndex;
          const StepIcon = st.Icon;
          const showConnector = idx < steps.length - 1;
          const connectorDone = st.done;

          return (
            <React.Fragment key={st.key}>
              <TouchableOpacity
                style={styles.stepItem}
                onPress={st.onPress}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.circle,
                    st.done && styles.circleDone,
                    isCurrent && styles.circleActive,
                  ]}
                >
                  {st.done ? (
                    <Check size={15} color="#FFFFFF" strokeWidth={2.8} />
                  ) : isLocked ? (
                    <Lock size={14} color={MUTED} />
                  ) : (
                    <StepIcon size={15} color={isCurrent ? '#FFFFFF' : MUTED} />
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    st.done && { color: INK },
                    isCurrent && { color: CORAL, fontFamily: FONT_FAMILY.bold },
                  ]}
                  numberOfLines={1}
                >
                  {st.shortTitle}
                </Text>
              </TouchableOpacity>

              {showConnector && (
                <View
                  style={[
                    styles.connector,
                    connectorDone && { backgroundColor: EMERALD },
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      {/* Focused White Action Card */}
      <TouchableOpacity
        style={[styles.focusCard, rr]}
        onPress={activeStep.onPress}
        activeOpacity={0.88}
      >
        <View style={styles.focusIconWrap}>
          <ActiveIcon size={18} color={doneCount === 3 ? EMERALD : CORAL} />
        </View>
        <View style={[styles.focusTexts, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.focusKicker, doneCount === 3 && { color: EMERALD }]}>
            {doneCount === 3
              ? rtl
                ? 'برنامه امروز تکمیل شد'
                : 'Daily flow complete'
              : rtl
              ? `گام ${activeStep.num} در حال انجام`
              : `Step ${activeIndex + 1} in progress`}
          </Text>
          <Text style={styles.focusTitle} numberOfLines={1}>
            {activeStep.actionTitle}
          </Text>
        </View>
        <View style={[styles.focusArrowBtn, doneCount === 3 && { backgroundColor: EMERALD }]}>
          <Chevron size={16} color="#FFFFFF" />
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 14,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: INK,
  },
  stageLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: CORAL,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  stepItem: {
    alignItems: 'center',
    gap: 6,
    width: 86,
  },
  circle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8E3DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: {
    backgroundColor: EMERALD,
    borderColor: EMERALD,
  },
  circleActive: {
    backgroundColor: CORAL,
    borderColor: '#FFCCBC',
    borderWidth: 3,
    shadowColor: CORAL,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: '#E8E3DC',
    marginTop: 16,
    marginHorizontal: -6,
  },
  stepLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: MUTED,
    textAlign: 'center',
  },
  focusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDER,
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  focusIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CORAL_SOFT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusTexts: {
    flex: 1,
    gap: 2,
  },
  focusKicker: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: CORAL,
  },
  focusTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: INK,
  },
  focusArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CORAL,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
