import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Lock, Play } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';
import { formatNum, getItemDisplayTitle, type DisplaySession } from './pathHelpers';

interface PathSessionRowProps {
  entry: DisplaySession;
  isNext: boolean;
  isSubscribed: boolean;
  rtl: boolean;
  lockHintVisible: boolean;
  onPress: () => void;
  t: (k: string) => string;
}

export const PathSessionRow: React.FC<PathSessionRowProps> = ({
  entry,
  isNext,
  isSubscribed,
  rtl,
  lockHintVisible,
  onPress,
  t,
}) => {
  const { session, primaryItem, displayNo } = entry;
  const title = getItemDisplayTitle(primaryItem, session, t);
  const minutes = primaryItem.minutes ?? (primaryItem.kind === 'checkpoint' ? 8 : 5);
  const minutesText = rtl
    ? `${formatNum(minutes, true)} دقیقه`
    : `${minutes} min`;

  const locked = !session.unlocked;
  let subtitle = minutesText;
  let subtitleStyle = styles.subMuted;
  if (locked && !isSubscribed) {
    subtitle = rtl ? 'اشتراک ویژه' : 'Premium';
    subtitleStyle = styles.subCoral;
  } else if (locked) {
    subtitle = rtl ? 'قفل' : 'Locked';
    subtitleStyle = styles.subMuted;
  } else if (isNext) {
    subtitle = rtl ? `فعالیت بعدی · ${minutesText}` : `Next up · ${minutesText}`;
    subtitleStyle = styles.subCoralBold;
  } else if (session.done) {
    subtitle = rtl ? 'تکمیل شده' : 'Completed';
    subtitleStyle = styles.subDone;
  }

  return (
    <View>
      <TouchableOpacity
        style={[
          styles.row,
          isNext ? styles.rowNext : styles.rowRegular,
          rtl && styles.rowReverse,
        ]}
        onPress={onPress}
        activeOpacity={0.82}
      >
        <View
          style={[
            styles.badge,
            isNext && styles.badgeNext,
            session.done && !isNext && styles.badgeDone,
            locked && styles.badgeLocked,
          ]}
        >
          {isNext ? (
            <Text style={styles.badgeTextNext}>{formatNum(displayNo, rtl)}</Text>
          ) : session.done ? (
            <Check size={16} color="#059669" strokeWidth={2.5} />
          ) : locked ? (
            <Lock size={14} color="#9A948E" />
          ) : (
            <Text style={styles.badgeText}>{formatNum(displayNo, rtl)}</Text>
          )}
        </View>

        <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text
            style={[styles.title, locked && styles.titleLocked, rtl ? styles.textRight : styles.textLeft]}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text style={[styles.subtitle, subtitleStyle, rtl ? styles.textRight : styles.textLeft]}>
            {subtitle}
          </Text>
        </View>

        {isNext ? (
          <View style={styles.playCircle}>
            <Play size={13} color="#FFFFFF" fill="#FFFFFF" style={styles.playIcon} />
          </View>
        ) : locked ? (
          <Lock size={16} color="#9A948E" />
        ) : rtl ? (
          <ChevronLeft size={18} color="#78716C" />
        ) : (
          <ChevronRight size={18} color="#78716C" />
        )}
      </TouchableOpacity>

      {lockHintVisible && locked && isSubscribed && (
        <Text style={[styles.lockHint, rtl ? styles.textRight : styles.textLeft]}>
          {t('pathSessionLockedHint')}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowReverse: { flexDirection: 'row-reverse' },
  rowNext: {
    backgroundColor: '#FFF1EC',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  rowRegular: {
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F2EFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeNext: { backgroundColor: '#F24E1E' },
  badgeDone: { backgroundColor: '#DCFCE7' },
  badgeLocked: { backgroundColor: '#F2EFEA' },
  badgeText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: '#44403C' },
  badgeTextNext: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#FFFFFF' },
  textCol: { flex: 1, gap: 2 },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  titleLocked: { color: '#78716C' },
  subtitle: { fontFamily: FONT_FAMILY.regular, fontSize: 12 },
  subMuted: { color: '#78716C' },
  subCoral: { color: '#C2410C', fontFamily: FONT_FAMILY.medium },
  subCoralBold: { color: '#C2410C', fontFamily: FONT_FAMILY.semiBold },
  subDone: { color: '#059669', fontFamily: FONT_FAMILY.medium },
  playCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#C84319',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { marginLeft: 1 },
  lockHint: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#78716C',
    paddingHorizontal: 14,
    paddingBottom: 6,
  },
});

