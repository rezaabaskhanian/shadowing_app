import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, Coins, Crown, User as UserIcon, X } from 'lucide-react-native';

import { formatSubscriptionEnd, type SubscriptionStatus } from '../../api/billing';
import { FONT_FAMILY } from '../../theme/typography';

interface DrawerHeaderCardsProps {
  rtl: boolean;
  language: 'en' | 'fa';
  userName: string;
  activeLevelLabel?: string;
  points: number;
  subscription: SubscriptionStatus | null;
  onClose?: () => void;
  onOpenPaywall: () => void;
  onOpenPoints: () => void;
  t: (k: string) => string;
}

export const DrawerHeaderCards: React.FC<DrawerHeaderCardsProps> = ({
  rtl, language, userName, activeLevelLabel, points, subscription,
  onClose, onOpenPaywall, onOpenPoints, t,
}) => {
  const ta = rtl ? styles.textRight : styles.textLeft;
  const subActive = Boolean(subscription?.active);

  return (
    <>
      <View style={[styles.userCard, rtl && styles.rowReverse]}>
        <View style={styles.avatarCircle}>
          <UserIcon size={21} color="#F24E1E" strokeWidth={2.2} />
        </View>
        <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.userName, ta]} numberOfLines={1}>
            {userName}
          </Text>
          <View style={[styles.badgesRow, rtl && styles.rowReverse]}>
            {!!activeLevelLabel && (
              <View style={styles.levelChip}>
                <Text style={styles.levelChipText}>
                  {t('placementLevelBadge').replace('{level}', activeLevelLabel)}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={[styles.pointsPill, rtl && styles.rowReverse]}
              onPress={onOpenPoints}
              activeOpacity={0.8}
            >
              <Coins size={12} color="#D97706" strokeWidth={2.3} />
              <Text style={styles.pointsPillText} numberOfLines={1}>
                {`${points} ${t('myPoints')}`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        {onClose && (
          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.75} hitSlop={8}>
            <X size={17} color="#181615" strokeWidth={2.2} />
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity
        style={[styles.subDarkCard, rtl && styles.rowReverse]}
        activeOpacity={0.88}
        onPress={onOpenPaywall}
      >
        <View style={[styles.subIconWrap, subActive && styles.subIconActive]}>
          <Crown color={subActive ? '#34D399' : '#F24E1E'} size={19} strokeWidth={2.2} />
        </View>
        <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.subDarkTitle, ta]}>
            {subActive ? t('subscriptionActive') : t('subscriptionBuy')}
          </Text>
          <Text style={[styles.subDarkSub, ta]} numberOfLines={1}>
            {subActive && subscription
              ? t('subscriptionUntil').replace('{date}', formatSubscriptionEnd(subscription, language))
              : t('subscriptionBuySub')}
          </Text>
        </View>
        <View style={styles.subChevronPill}>
          {rtl ? <ChevronLeft color="#FFFFFF" size={14} /> : <ChevronRight color="#FFFFFF" size={14} />}
        </View>
      </TouchableOpacity>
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
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', padding: 12, marginBottom: 10 },
  avatarCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFF0EB', borderWidth: 1, borderColor: '#FFCCBC', alignItems: 'center', justifyContent: 'center' },
  userName: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 15, flexShrink: 1 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 5 },
  levelChip: { backgroundColor: '#E9F7F1', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  levelChipText: { color: '#0E7C5B', fontFamily: FONT_FAMILY.bold, fontSize: 10.5 },
  pointsPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFF4DE', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  pointsPillText: { color: '#B45309', fontFamily: FONT_FAMILY.bold, fontSize: 10.5 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F2EC', borderWidth: 1, borderColor: '#EFECE6' },
  subDarkCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#181615', borderRadius: 20, padding: 13, marginBottom: 14 },
  subIconWrap: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(242, 78, 30, 0.18)', alignItems: 'center', justifyContent: 'center' },
  subIconActive: { backgroundColor: 'rgba(14, 124, 91, 0.22)' },
  subDarkTitle: { color: '#FFFFFF', fontFamily: FONT_FAMILY.bold, fontSize: 13.5 },
  subDarkSub: { color: '#B5AFA8', fontFamily: FONT_FAMILY.regular, fontSize: 11, marginTop: 2 },
  subChevronPill: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
});
