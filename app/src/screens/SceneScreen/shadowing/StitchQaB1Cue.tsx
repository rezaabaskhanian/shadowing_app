import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';

import { FONT_FAMILY } from '../../../theme/typography';
import {
  getTierConnectorChips,
  getTierCueTitle,
  type SpeakingTier,
} from './b1ExtendedQa';

interface StitchQaB1CueProps {
  rtl: boolean;
  tier: SpeakingTier;
}

export const StitchQaB1Cue: React.FC<StitchQaB1CueProps> = ({ rtl, tier }) => {
  if (tier === 'basic') return null;
  const chips = getTierConnectorChips(tier);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{getTierCueTitle(tier, rtl)}</Text>
      <View style={styles.chipsRow}>
        {chips.map((word) => (
          <View key={word} style={styles.chip}>
            <Text style={styles.chipText}>{word}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

interface StitchQaUpgradeBoxProps {
  rtl: boolean;
  nativeUpgrade: string;
  tier: SpeakingTier;
  onContinue: () => void;
}

export const StitchQaUpgradeBox: React.FC<StitchQaUpgradeBoxProps> = ({
  rtl,
  nativeUpgrade,
  tier,
  onContinue,
}) => {
  const label = tier === 'c1' ? 'C1' : 'B2';
  return (
    <View style={styles.upgradeBox}>
      <View style={[styles.upgradeHeader, rtl && styles.rowReverse]}>
        <Sparkles size={14} color="#0F766E" />
        <Text style={styles.upgradeTitle}>
          {rtl ? `نسخه نیتیوتر (${label})` : `More natural (${label})`}
        </Text>
      </View>
      <Text style={styles.upgradeText}>{nativeUpgrade}</Text>
      <TouchableOpacity style={styles.continueBtn} onPress={onContinue} activeOpacity={0.86}>
        <Text style={styles.continueBtnText}>{rtl ? 'ادامه' : 'Continue'}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  container: {
    alignSelf: 'stretch', backgroundColor: '#FFF5F0', borderWidth: 1, borderColor: '#FCD7C7',
    borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, gap: 6, alignItems: 'center',
  },
  title: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#B94A2A', textAlign: 'center' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  chip: {
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#F5D0C0',
    borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3,
  },
  chipText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#7A422E', writingDirection: 'ltr' },
  upgradeBox: {
    alignSelf: 'stretch', marginTop: 6, padding: 12, borderRadius: 14,
    backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#A7F3D0', gap: 8, alignItems: 'center',
  },
  upgradeHeader: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  upgradeTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#0F766E' },
  upgradeText: {
    fontFamily: FONT_FAMILY.semiBold, fontSize: 16, lineHeight: 24,
    color: '#134E4A', textAlign: 'center', writingDirection: 'ltr',
  },
  continueBtn: {
    marginTop: 2, paddingHorizontal: 24, paddingVertical: 8,
    borderRadius: 999, backgroundColor: '#0E7C5B',
  },
  continueBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#FFFFFF' },
});
