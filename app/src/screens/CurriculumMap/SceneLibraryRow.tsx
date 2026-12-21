import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react-native';

import { absUrl } from '../../api/config';
import type { Scenario } from '../../data/scenarios';
import { FONT_FAMILY } from '../../theme/typography';

const FALLBACK_IMAGES = [
  require('../../assets/scenes/clothes_shopping.png'),
  require('../../assets/scenes/hotel_reception.png'),
  require('../../assets/scenes/driving_lesson.png'),
];

const LEVEL_FA: Record<string, string> = {
  Starter: 'شروع',
  Beginner: 'مبتدی',
  Intermediate: 'متوسط',
  Advanced: 'پیشرفته',
  Proficient: 'تسلط کامل',
};

interface SceneLibraryRowProps {
  scenario: Scenario;
  index: number;
  locked: boolean;
  rtl: boolean;
  showDivider: boolean;
  onPress: () => void;
}

export const SceneLibraryRow: React.FC<SceneLibraryRowProps> = ({
  scenario,
  index,
  locked,
  rtl,
  showDivider,
  onPress,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  const levelText = rtl ? LEVEL_FA[scenario.level] || scenario.level : scenario.level;
  const metaParts = [levelText, scenario.time].filter(Boolean);

  let thumb: any = FALLBACK_IMAGES[index % FALLBACK_IMAGES.length];
  if (typeof scenario.imageUri === 'string' && scenario.imageUri.length > 0) {
    thumb = { uri: scenario.imageUri.startsWith('http') ? scenario.imageUri : absUrl(scenario.imageUri) };
  } else if (typeof scenario.imageUri === 'number') {
    thumb = scenario.imageUri;
  } else if (scenario.imageUri && typeof scenario.imageUri === 'object' && scenario.imageUri.uri) {
    thumb = scenario.imageUri;
  }

  return (
    <TouchableOpacity
      style={[styles.row, showDivider && styles.hairline, rr]}
      onPress={onPress}
      activeOpacity={0.78}
    >
      <Image source={thumb} style={styles.thumb} resizeMode="cover" />

      <View style={[styles.meta, rtl ? styles.alignEnd : styles.alignStart]}>
        <Text style={[styles.title, ta]} numberOfLines={1}>
          {scenario.title}
        </Text>
        <Text style={[styles.sub, ta]} numberOfLines={1}>
          {metaParts.join(' · ')}
        </Text>
      </View>

      {scenario.isCompleted ? (
        <View style={styles.doneBadge}>
          <Check size={14} color="#0E7C5B" strokeWidth={2.6} />
        </View>
      ) : locked ? (
        <Lock size={16} color="#9A948E" />
      ) : (
        <Chevron size={18} color="#78716C" />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, minHeight: 86 },
  hairline: { borderTopWidth: 1, borderTopColor: '#ECE7DF' },
  thumb: { width: 68, height: 68, borderRadius: 16, backgroundColor: '#EFECE6' },
  meta: { flex: 1, gap: 4, minWidth: 0 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615', writingDirection: 'ltr' },
  sub: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#6B6560' },
  doneBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E7F0EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
