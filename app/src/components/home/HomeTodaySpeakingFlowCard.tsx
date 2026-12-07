import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CheckCircle2, ChevronLeft, ChevronRight, Mic, Sparkles, Zap } from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import type { DailyFlowState } from '../../data/dailyFlow';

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
      done: flow.shadowing,
      Icon: Mic,
      title: rtl ? '۱. بشنو و با صدای بلند تکرار کن' : '1. Listen & Shadow Out Loud',
      sub: sceneTitle
        ? rtl
          ? `صحنه امروز: ${sceneTitle}`
          : `Today's scene: ${sceneTitle}`
        : rtl
        ? 'اولین تمرین ضبط صدا (زیر ۲ دقیقه)'
        : 'Voice shadowing practice (<2 min)',
      onPress: onStartShadowing,
    },
    {
      key: 'lab' as const,
      done: flow.lab,
      Icon: Sparkles,
      title: rtl ? '۲. جمله رو پله‌به‌پله بساز' : '2. Build Fluency Step-by-Step',
      sub: rtl ? 'تمرین هرم جمله در آزمایشگاه زبان' : 'Sentence pyramid drill in Language Lab',
      onPress: onStartLab,
    },
    {
      key: 'recall' as const,
      done: flow.recall,
      Icon: Zap,
      title: rtl ? '۳. بدون نگاه به متن بگو' : '3. Speak Without Reading Text',
      sub: rtl ? 'تثبیت در ذهن با یادآوری فعال' : 'Lock it into memory with Active Recall',
      onPress: onStartRecall,
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const pct = Math.round((doneCount / steps.length) * 100);
  const firstPendingKey = steps.find((s) => !s.done)?.key;

  return (
    <View style={styles.card}>
      <View style={[styles.headerRow, rr]}>
        <View style={rtl ? styles.alignEnd : styles.alignStart}>
          <Text style={styles.title}>
            {rtl ? 'مسیر ۳ مرحله‌ای مکالمه امروز' : "Today's 3-Step Speaking Flow"}
          </Text>
          <Text style={styles.subtitle}>
            {doneCount === 3
              ? rtl
                ? 'آفرین! هر ۳ مرحله مکالمه امروز کامل شد'
                : 'Awesome! All 3 speaking steps completed today'
              : rtl
              ? `${doneCount} از ۳ مرحله انجام شده — به ترتیب پیش برو`
              : `${doneCount} of 3 steps done — follow in order`}
          </Text>
        </View>
        <View style={[styles.countPill, doneCount === 3 && styles.countPillDone]}>
          <Text style={[styles.countText, doneCount === 3 && styles.countTextDone]}>
            {doneCount}/3
          </Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>

      <View style={styles.stepsList}>
        {steps.map(({ key, done, Icon, title, sub, onPress }) => {
          const isNext = key === firstPendingKey;
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.stepRow,
                rr,
                done && styles.stepRowDone,
                isNext && styles.stepRowNext,
              ]}
              onPress={onPress}
              activeOpacity={0.82}
            >
              <View
                style={[
                  styles.stepIconWrap,
                  done
                    ? { backgroundColor: '#DCFCE7' }
                    : isNext
                    ? { backgroundColor: COLORS.primaryLight }
                    : { backgroundColor: '#F3F4F6' },
                ]}
              >
                {done ? (
                  <CheckCircle2 size={17} color="#16A34A" />
                ) : (
                  <Icon size={17} color={isNext ? COLORS.primary : '#64748B'} />
                )}
              </View>
              <View style={[styles.stepTexts, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text
                  style={[
                    styles.stepTitle,
                    done && { color: '#166534' },
                    isNext && { color: COLORS.primary },
                  ]}
                  numberOfLines={1}
                >
                  {title}
                </Text>
                <Text style={styles.stepSub} numberOfLines={1}>
                  {sub}
                </Text>
              </View>
              <Chevron size={17} color={isNext ? COLORS.primary : COLORS.muted} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 15,
    marginBottom: 14,
    gap: 10,
    shadowColor: '#1A1D26',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: COLORS.text,
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.primaryLight,
  },
  countPillDone: {
    backgroundColor: '#DCFCE7',
  },
  countText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: COLORS.primary,
  },
  countTextDone: {
    color: '#166534',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#F3F0EA',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  stepsList: {
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  stepRowNext: {
    backgroundColor: '#FFF9F5',
    borderColor: '#FAD8C7',
  },
  stepRowDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  stepIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTexts: {
    flex: 1,
  },
  stepTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: COLORS.text,
  },
  stepSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
});

