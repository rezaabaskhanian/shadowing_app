import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { X } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

interface VideoClipHeaderProps {
  title: string;
  label: string;
  rightText?: string;
  rtl: boolean;
  onClose: () => void;
}

export const VideoClipHeader: React.FC<VideoClipHeaderProps> = ({
  title,
  label,
  rightText,
  rtl,
  onClose,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;

  return (
    <View style={[styles.row, rr]}>
      <TouchableOpacity style={styles.closeBtn} onPress={onClose} hitSlop={8} activeOpacity={0.78}>
        <X size={20} color="#181615" strokeWidth={2.2} />
      </TouchableOpacity>

      <View style={styles.center}>
        {!!label && (
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
        )}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={styles.side}>
        {!!rightText && (
          <View style={styles.pill}>
            <Text style={styles.pillText} numberOfLines={1}>
              {rightText}
            </Text>
          </View>
        )}
      </View>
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
    paddingVertical: 10,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { flex: 1, alignItems: 'center', gap: 2 },
  label: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#B8320A' },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: '#181615',
    writingDirection: 'ltr',
  },
  side: { minWidth: 52, alignItems: 'flex-end' },
  pill: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontFamily: FONT_FAMILY.bold, fontSize: 11, color: '#B8320A' },
});

