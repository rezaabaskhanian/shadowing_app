import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { X } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

interface PodcastHeaderProps {
  title: string;
  showTranscript: boolean;
  rtl: boolean;
  onClose: () => void;
  onSetMode: (showTranscript: boolean) => void;
}

export const PodcastHeader: React.FC<PodcastHeaderProps> = ({
  title,
  showTranscript,
  rtl,
  onClose,
  onSetMode,
}) => {
  return (
    <View style={styles.row}>
      <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.78} hitSlop={8}>
        <X size={20} color="#181615" strokeWidth={2.2} />
      </TouchableOpacity>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>

      <View style={styles.segment}>
        <TouchableOpacity
          style={[styles.segBtn, showTranscript && styles.segBtnActive]}
          onPress={() => onSetMode(true)}
          activeOpacity={0.82}
        >
          <Text style={[styles.segText, showTranscript && styles.segTextActive]}>
            {rtl ? 'متن' : 'Text'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, !showTranscript && styles.segBtnActive]}
          onPress={() => onSetMode(false)}
          activeOpacity={0.82}
        >
          <Text style={[styles.segText, !showTranscript && styles.segTextActive]}>
            {rtl ? 'شنیداری' : 'Audio'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16.5,
    color: '#181615',
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFECE6',
    borderRadius: 999,
    padding: 3,
  },
  segBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  segBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#181615',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#6B6560',
  },
  segTextActive: {
    fontFamily: FONT_FAMILY.bold,
    color: '#181615',
  },
});

