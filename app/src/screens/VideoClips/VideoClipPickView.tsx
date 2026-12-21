import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

const HIDE_OPTIONS = [100, 70, 50, 0] as const;
type HideOption = (typeof HIDE_OPTIONS)[number];

interface SpeakerOption {
  name: string;
  count: number;
  sampleLine?: string;
}

interface VideoClipPickViewProps {
  speakers: SpeakerOption[];
  selectedSpeaker: string | null;
  suggestedSpeaker?: string | null;
  hideLevel: HideOption;
  rtl: boolean;
  onSelectSpeaker: (name: string) => void;
  onSelectHideLevel: (level: HideOption) => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const VideoClipPickView: React.FC<VideoClipPickViewProps> = ({
  speakers,
  selectedSpeaker,
  suggestedSpeaker,
  hideLevel,
  rtl,
  onSelectSpeaker,
  onSelectHideLevel,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  const hideLabel = (h: number) => {
    if (h === 0) return rtl ? 'کامل' : 'Full';
    if (h === 100) return rtl ? 'همه پنهان' : 'Hidden';
    return rtl ? `${toFa(h)}٪ پنهان` : `${h}%`;
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <Text style={[styles.title, ta]}>
          {rtl ? 'جای کدام شخصیت صحبت می‌کنی؟' : 'Which character will you play?'}
        </Text>
        <Text style={[styles.sub, ta]}>
          {rtl
            ? 'سر نوبت این شخصیت صدای ویدیو قطع می‌شود و تو جمله‌اش را می‌خوانی.'
            : 'The video mutes on this character’s turn so you can read their line.'}
        </Text>
      </View>

      <View style={styles.cards}>
        {speakers.map((sp) => {
          const active = selectedSpeaker === sp.name;
          const suggested = sp.name === suggestedSpeaker;
          return (
            <TouchableOpacity
              key={sp.name}
              style={[styles.card, active && styles.cardActive]}
              onPress={() => onSelectSpeaker(sp.name)}
              activeOpacity={0.84}
            >
              <View style={[styles.topRow, rr]}>
                <View style={[styles.nameRow, rr]}>
                  <Text style={styles.name}>{sp.name}</Text>
                  {suggested && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{rtl ? 'پیشنهادی' : 'Suggested'}</Text>
                    </View>
                  )}
                </View>

                <View style={[styles.rightMeta, rr]}>
                  <Text style={styles.countText}>
                    {rtl ? `${toFa(sp.count)} جمله` : `${sp.count} lines`}
                  </Text>
                  <View style={[styles.checkCircle, active && styles.checkCircleActive]}>
                    {active && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>
              </View>

              {!!sp.sampleLine && (
                <>
                  <View style={styles.divider} />
                  <Text style={styles.sampleText} numberOfLines={2}>
                    {`"${sp.sampleLine}"`}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.maskBlock}>
        <Text style={[styles.maskLabel, ta]}>
          {rtl ? 'نمایش متن جمله‌های تو' : 'Your line visibility'}
        </Text>
        <View style={styles.segment}>
          {HIDE_OPTIONS.map((h) => {
            const active = hideLevel === h;
            return (
              <TouchableOpacity
                key={h}
                style={[styles.segBtn, active && styles.segActive]}
                onPress={() => onSelectHideLevel(h)}
                activeOpacity={0.82}
              >
                <Text style={[styles.segText, active && styles.segTextActive]}>{hideLabel(h)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  wrap: { gap: 22, paddingTop: 18 },
  head: { gap: 8 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615' },
  sub: { fontFamily: FONT_FAMILY.regular, fontSize: 14, lineHeight: 22, color: '#57534E' },
  cards: { gap: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#EFECE6',
    padding: 18,
    gap: 12,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardActive: { borderWidth: 2, borderColor: '#F24E1E' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: FONT_FAMILY.bold, fontSize: 18.5, color: '#181615', writingDirection: 'ltr' },
  badge: { backgroundColor: '#FCEEE8', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#B8320A' },
  rightMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  countText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#6B6560' },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: '#3F3B37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleActive: { backgroundColor: '#B8320A', borderColor: '#B8320A' },
  divider: { height: 1, backgroundColor: '#EFECE6' },
  sampleText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14.5,
    lineHeight: 22,
    color: '#57534E',
    writingDirection: 'ltr',
    textAlign: 'left',
  },
  maskBlock: { gap: 10 },
  maskLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#57534E' },
  segment: { flexDirection: 'row', backgroundColor: '#ECE8E1', borderRadius: 999, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: '#FFFFFF' },
  segText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#57534E' },
  segTextActive: { fontFamily: FONT_FAMILY.bold, color: '#181615' },
});
