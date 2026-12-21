import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, HelpCircle } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

export type SongMode = 'listen' | 'sing';

interface SongHeaderProps {
  mode: SongMode;
  disabled: boolean;
  rate: number;
  rtl: boolean;
  onBack: () => void;
  onSwitchMode: (mode: SongMode) => void;
  onCycleRate: () => void;
  onHint?: () => void;
}

export const SongHeader: React.FC<SongHeaderProps> = ({
  mode,
  disabled,
  rate,
  rtl,
  onBack,
  onSwitchMode,
  onCycleRate,
  onHint,
}) => {
  const BackIcon = rtl ? ArrowRight : ArrowLeft;
  const rr = rtl ? styles.rowReverse : undefined;

  return (
    <View style={[styles.row, rr]}>
      <TouchableOpacity style={styles.circleBtn} onPress={onBack} disabled={disabled} activeOpacity={0.8}>
        <BackIcon size={19} color="#181615" strokeWidth={2.2} />
      </TouchableOpacity>

      <View style={[styles.segment, rr]}>
        <TouchableOpacity
          style={[styles.segBtn, mode === 'listen' && styles.segActive]}
          onPress={() => onSwitchMode('listen')}
          disabled={disabled}
          activeOpacity={0.82}
        >
          <Text style={[styles.segText, mode === 'listen' && styles.segTextActive]}>
            {rtl ? 'گوش بده و بخوان' : 'Listen'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, mode === 'sing' && styles.segActive]}
          onPress={() => onSwitchMode('sing')}
          disabled={disabled}
          activeOpacity={0.82}
        >
          <Text style={[styles.segText, mode === 'sing' && styles.segTextActive]}>
            {rtl ? 'با آهنگ بخوان' : 'Sing'}
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'listen' ? (
        <TouchableOpacity style={styles.rateBtn} onPress={onCycleRate} activeOpacity={0.8}>
          <Text style={styles.rateText}>{`${rate}x`}</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.circleBtn} onPress={onHint} activeOpacity={0.8}>
          <HelpCircle size={19} color="#3F3B37" strokeWidth={2} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F2EFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#EFECE6',
    borderRadius: 999,
    padding: 3,
    maxWidth: 250,
  },
  segBtn: {
    flex: 1,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#181615',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  segTextActive: { fontFamily: FONT_FAMILY.bold, color: '#181615' },
  rateBtn: {
    minWidth: 42,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F2EFEA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  rateText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#181615' },
});

