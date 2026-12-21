import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

interface PathBottomCtaProps {
  label: string;
  rtl: boolean;
  bottomInset: number;
  onPress: () => void;
}

export const PathBottomCta: React.FC<PathBottomCtaProps> = ({
  label,
  rtl,
  bottomInset,
  onPress,
}) => {
  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(bottomInset, 12) + 82 }]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        style={[styles.button, rtl && styles.rowReverse]}
        onPress={onPress}
        activeOpacity={0.9}
      >
        <Text style={styles.text} numberOfLines={1}>
          {label}
        </Text>
        {rtl ? (
          <ArrowLeft size={18} color="#181615" strokeWidth={2.2} />
        ) : (
          <ArrowRight size={18} color="#181615" strokeWidth={2.2} />
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    backgroundColor: 'rgba(250, 248, 245, 0.94)',
  },
  button: {
    height: 54,
    borderRadius: 999,
    backgroundColor: '#F24E1E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 22,
    shadowColor: '#F24E1E',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  text: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
    flexShrink: 1,
  },
});

