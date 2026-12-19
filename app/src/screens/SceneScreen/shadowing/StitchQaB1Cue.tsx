import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FONT_FAMILY } from '../../../theme/typography';
import { B1_CONNECTOR_CHIPS } from './b1ExtendedQa';

interface StitchQaB1CueProps {
  rtl: boolean;
}

export const StitchQaB1Cue: React.FC<StitchQaB1CueProps> = ({ rtl }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {rtl ? 'پاسخ در ۲ جمله + دلیل' : 'Answer in 2 sentences + reason'}
      </Text>
      <View style={styles.chipsRow}>
        {B1_CONNECTOR_CHIPS.map((word) => (
          <View key={word} style={styles.chip}>
            <Text style={styles.chipText}>{word}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    backgroundColor: '#FFF5F0',
    borderWidth: 1,
    borderColor: '#FCD7C7',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 6,
    alignItems: 'center',
  },
  title: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#B94A2A',
    textAlign: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  chip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F5D0C0',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  chipText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#7A422E',
    writingDirection: 'ltr',
  },
});

