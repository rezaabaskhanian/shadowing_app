import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronDown, ChevronUp, GraduationCap } from 'lucide-react-native';
// موقتاً غیرفعال (هدف یادگیری):
// import { Compass } from 'lucide-react-native';

import type { MyLevel, SceneLevel } from '../../api/assessment';
import type { LearningGoal } from '../../api/notifications';
import { FONT_FAMILY } from '../../theme/typography';

export const SCENE_LEVELS: { id: SceneLevel; labelKey: string }[] = [
  { id: 'starter', labelKey: 'levelStarter' },
  { id: 'beginner', labelKey: 'levelBeginner' },
  { id: 'intermediate', labelKey: 'levelIntermediate' },
  { id: 'advanced', labelKey: 'levelAdvanced' },
  { id: 'proficient', labelKey: 'levelProficient' },
];

export const SCENE_LEVEL_RANK: Record<string, number> = {
  starter: 0,
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  proficient: 4,
};

interface DrawerPersonalizeSectionProps {
  rtl: boolean;
  myLevel?: MyLevel | null;
  savingLevel: boolean;
  onChangeLevel: (level: SceneLevel | '') => void;
  learningGoal: LearningGoal;
  onChangeGoal: (goal: LearningGoal) => void;
  t: (k: string) => string;
}

export const DrawerPersonalizeSection: React.FC<DrawerPersonalizeSectionProps> = ({
  rtl,
  myLevel,
  savingLevel,
  onChangeLevel,
  // learningGoal,
  // onChangeGoal,
  t,
}) => {
  const [levelOpen, setLevelOpen] = useState(false);
  // const [goalOpen, setGoalOpen] = useState(false);
  const ta = rtl ? styles.textRight : styles.textLeft;

  if (!myLevel) return null;

  /* موقتاً غیرفعال (هدف یادگیری): بعد از تعیین سطح اثر مستقیمی روی مسیر ندارد
  const goalOptions: { id: LearningGoal; label: string }[] = [
    { id: '', label: t('learningGoalNone') },
    { id: 'Migration', label: t('learningGoalMigration') },
    { id: 'Travel', label: t('learningGoalTravel') },
    { id: 'Work', label: t('learningGoalWork') },
    { id: 'Daily Life', label: t('learningGoalDailyLife') },
    { id: 'Study', label: t('learningGoalStudy') },
  ];
  const goalLabel = goalOptions.find((g) => g.id === learningGoal)?.label || t('learningGoalNone');
  */
  const levelLabel = myLevel.scene_level
    ? t(SCENE_LEVELS.find((l) => l.id === myLevel.scene_level)?.labelKey || 'levelBeginner')
    : t('myLevelAll');

  return (
    <>
      <Text style={[styles.groupTitle, ta]}>{rtl ? 'شخصی‌سازی مسیر' : 'Personalization'}</Text>
      <View style={styles.card}>
        {myLevel && (
          <>
            <TouchableOpacity
              style={[styles.row, rtl && styles.rowReverse]}
              activeOpacity={0.75}
              onPress={() => setLevelOpen((v) => !v)}
            >
              <View style={[styles.iconWrap, styles.levelIconBg]}>
                <GraduationCap color="#F24E1E" size={18} />
              </View>
              <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text style={[styles.rowTitle, ta]}>{t('myLevelTitle')}</Text>
                <Text style={[styles.rowSub, ta]}>{levelLabel}</Text>
              </View>
              {levelOpen ? <ChevronUp color="#6B6560" size={18} /> : <ChevronDown color="#6B6560" size={18} />}
            </TouchableOpacity>

            {levelOpen && (
              <View style={styles.choicesWrap}>
                <View style={[styles.grid, rtl && styles.rowReverse]}>
                  {SCENE_LEVELS.map((opt) => {
                    const active = myLevel.scene_level === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[styles.tile, rtl && styles.rowReverse, active && styles.tileLevelActive]}
                        activeOpacity={0.75}
                        disabled={savingLevel}
                        onPress={() => onChangeLevel(opt.id)}
                      >
                        <Text style={[styles.tileText, ta, active && styles.tileTextLevel]} numberOfLines={1}>
                          {t(opt.labelKey)}
                        </Text>
                        {active && <Check color="#F24E1E" size={14} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {myLevel.source === 'manual' && !!myLevel.test_scene_level && (
                  <TouchableOpacity disabled={savingLevel} onPress={() => onChangeLevel('')} hitSlop={8}>
                    <Text style={[styles.resetLink, ta]}>{t('myLevelResetToTest')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            {/* موقتاً غیرفعال (هدف یادگیری):
            <View style={styles.divider} />
            */}
          </>
        )}

        {/* موقتاً غیرفعال (هدف یادگیری) برای هم‌سویی با Speak و کاهش شلوغی دراور
        <TouchableOpacity
          style={[styles.row, rtl && styles.rowReverse]}
          activeOpacity={0.75}
          onPress={() => setGoalOpen((v) => !v)}
        >
          <View style={[styles.iconWrap, styles.goalIconBg]}>
            <Compass color="#0E7C5B" size={18} />
          </View>
          <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.rowTitle, ta]}>{t('learningGoalTitle')}</Text>
            <Text style={[styles.rowSub, ta]}>{goalLabel}</Text>
          </View>
          {goalOpen ? <ChevronUp color="#6B6560" size={18} /> : <ChevronDown color="#6B6560" size={18} />}
        </TouchableOpacity>

        {goalOpen && (
          <View style={styles.choicesWrap}>
            <View style={[styles.grid, rtl && styles.rowReverse]}>
              {goalOptions.map((opt) => {
                const active = learningGoal === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id || 'none'}
                    style={[styles.tile, rtl && styles.rowReverse, active && styles.tileGoalActive]}
                    activeOpacity={0.75}
                    onPress={() => onChangeGoal(opt.id)}
                  >
                    <Text style={[styles.tileText, ta, active && styles.tileTextGoal]} numberOfLines={1}>
                      {opt.label}
                    </Text>
                    {active && <Check color="#0E7C5B" size={14} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
        */}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  flex1: { flex: 1 },
  groupTitle: { color: '#6B6560', fontFamily: FONT_FAMILY.bold, fontSize: 11.5, marginTop: 12, marginBottom: 7, paddingHorizontal: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 12 },
  divider: { height: 1, backgroundColor: '#F4F0EA' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11 },
  iconWrap: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  levelIconBg: { backgroundColor: '#FFF0EB' },
  goalIconBg: { backgroundColor: '#E9F7F1' },
  rowTitle: { color: '#181615', fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5 },
  rowSub: { color: '#66605B', fontFamily: FONT_FAMILY.regular, fontSize: 11, marginTop: 2 },
  choicesWrap: { paddingBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  tile: { width: '48%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: '#EFECE6', backgroundColor: '#FAF8F5' },
  tileLevelActive: { borderColor: '#F24E1E', backgroundColor: '#FFF0EB' },
  tileGoalActive: { borderColor: '#0E7C5B', backgroundColor: '#E9F7F1' },
  tileText: { flex: 1, color: '#66605B', fontFamily: FONT_FAMILY.medium, fontSize: 12 },
  tileTextLevel: { color: '#F24E1E', fontFamily: FONT_FAMILY.semiBold },
  tileTextGoal: { color: '#0E7C5B', fontFamily: FONT_FAMILY.semiBold },
  resetLink: { color: '#F24E1E', fontFamily: FONT_FAMILY.semiBold, fontSize: 12, marginTop: 10 },
});

