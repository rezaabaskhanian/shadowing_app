import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronDown, X } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

interface PathHeaderProps {
  title: string;
  cefrText: string;
  onClose?: () => void;
  onPressLevel?: () => void;
}

export const PathHeader: React.FC<PathHeaderProps> = ({ title, cefrText, onClose, onPressLevel }) => {
  return (
    <View style={styles.row}>
      {onClose ? (
        <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
          <X size={19} color="#181615" />
        </TouchableOpacity>
      ) : (
        <View style={styles.spacer} />
      )}
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {cefrText ? (
        onPressLevel ? (
          <TouchableOpacity style={styles.cefrPill} onPress={onPressLevel} activeOpacity={0.8}>
            <Text style={styles.cefrText}>{cefrText}</Text>
            <ChevronDown size={13} color="#7A422E" />
          </TouchableOpacity>
        ) : (
          <View style={styles.cefrPill}>
            <Text style={styles.cefrText}>{cefrText}</Text>
          </View>
        )
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    marginBottom: 8,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 17,
    color: '#181615',
  },
  cefrPill: {
    flexDirection: 'row',
    gap: 4,
    minWidth: 40,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cefrText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#7A422E',
  },
  spacer: {
    width: 40,
  },
});

