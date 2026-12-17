import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Languages, Mic, Volume2 } from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { GradientFill } from '../../components/GradientFill';
import type { DialogueItem, Hotspot } from '../../data/scenarios';

interface SceneExploreModeProps {
  currentDialogue: DialogueItem;
  sceneHotspots: Hotspot[];
  activeHotspotIndex: number;
  onGoToHotspot: (hotspotIdx: number) => void;
  onStartShadowing: () => void;
  /** پخش دوباره‌ی جمله‌ی نمایش‌داده‌شده. */
  onPlayLine: () => void;
  repeatsPerStep: 0 | 1 | 3 | 5;
  onChangeRepeatsPerStep: (n: 0 | 1 | 3 | 5) => void;
  repeatCount: number;
  rtl: boolean;
  t: (key: string) => string;
}

const toFa = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

/**
 * حالت «اکسپلور»: قبل از شروع تمرین ۴مرحله‌ای، کاربر بین شخصیت‌های صحنه
 * جابه‌جا می‌شود، جمله‌ی اول هر کدام را می‌بیند/می‌شنود و نقشش را انتخاب می‌کند.
 */
export const SceneExploreMode: React.FC<SceneExploreModeProps> = ({
  currentDialogue,
  sceneHotspots,
  activeHotspotIndex,
  onGoToHotspot,
  onStartShadowing,
  onPlayLine,
  repeatsPerStep,
  onChangeRepeatsPerStep,
  repeatCount,
  rtl,
  t,
}) => {
  const [showMeaning, setShowMeaning] = useState(false);

  useEffect(() => {
    setShowMeaning(false);
  }, [currentDialogue.dialogue]);

  const row = rtl && styles.rowReverse;
  return (
    <View style={styles.exploreModeContainer}>
      <View style={styles.lineCard}>
        <View style={[styles.cardHeader, row]}>
          <View style={[styles.speakerGroup, row]}>
            <View style={styles.speakerPill}>
              <Text style={styles.speakerText}>{(currentDialogue.speaker || 'SPEAKER').toUpperCase()}</Text>
            </View>
            <Text style={styles.firstLineLabel}>{t('exploreFirstLine')}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              style={styles.meaningToggleBtn}
              onPress={() => setShowMeaning((v) => !v)}
              activeOpacity={0.8}
            >
              <Languages size={14} color="#4B5563" />
              <Text style={styles.meaningToggleText}>
                {rtl ? (showMeaning ? 'مخفی کردن معنی' : 'نمایش معنی') : (showMeaning ? 'Hide' : 'Meaning')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.speakerBtn} onPress={onPlayLine} activeOpacity={0.8}>
              <Volume2 size={18} color={COLORS.primary} fill={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.centeredTextBlock}>
          <Text style={styles.englishText}>{currentDialogue.dialogue}</Text>
          {showMeaning && !!currentDialogue.translation && (
            <Text style={styles.translationText}>{currentDialogue.translation}</Text>
          )}
        </View>
      </View>

      <View style={[styles.repeatBar, row]}>
        <Text style={styles.repeatLabel}>
          {rtl
            ? `تکرار خودکار${repeatsPerStep > 0 ? ` (دور ${toFa(String(Math.min(repeatCount, repeatsPerStep)))} از ${toFa(String(repeatsPerStep))})` : ''}`
            : `Auto repeat${repeatsPerStep > 0 ? ` (${Math.min(repeatCount, repeatsPerStep)}/${repeatsPerStep})` : ''}`}
        </Text>
        <View style={styles.repeatOptions}>
          {([1, 3, 5] as const).map((n) => {
            const active = repeatsPerStep === n;
            return (
              <TouchableOpacity
                key={n}
                style={[styles.repeatChip, active && styles.repeatChipActive]}
                onPress={() => onChangeRepeatsPerStep(n)}
                activeOpacity={0.8}
              >
                <Text style={[styles.repeatChipText, active && styles.repeatChipTextActive]}>
                  {rtl ? `${toFa(String(n))} بار` : `${n}x`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <TouchableOpacity activeOpacity={0.88} style={styles.startShadowingCtaBtn} onPress={onStartShadowing}>
        <GradientFill from="#FF4D15" to="#FF7043" horizontal />
        <View style={[styles.ctaInner, row]}>
          <Mic size={20} color={COLORS.white} />
          <Text style={styles.startShadowingCtaText}>
            {rtl ? 'شروع شدویینگ' : 'Start Shadowing'}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  exploreModeContainer: {
    flex: 1,
    paddingTop: 6,
    gap: 18,
  },
  repeatBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  repeatLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#6B6560',
  },
  repeatOptions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  repeatChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3EFEA',
    borderWidth: 1,
    borderColor: '#E8E2D9',
  },
  repeatChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  repeatChipText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#4B5563',
  },
  repeatChipTextActive: {
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
  },
  lineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  speakerGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  speakerPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  speakerText: {
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    letterSpacing: 0.8,
  },
  firstLineLabel: { color: COLORS.muted, fontFamily: FONT_FAMILY.regular, fontSize: 11 },
  speakerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meaningToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3EFEA',
  },
  meaningToggleText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#4B5563',
  },
  centeredTextBlock: {
    paddingTop: 18,
    paddingBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  englishText: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 22,
    lineHeight: 32,
    textAlign: 'center',
    writingDirection: 'ltr',
    marginBottom: 2,
  },
  translationText: {
    color: COLORS.textSecondary,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14.5,
    textAlign: 'center',
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  roleTitle: { color: COLORS.text, fontFamily: FONT_FAMILY.bold, fontSize: 12 },
  roleCount: { color: COLORS.muted, fontFamily: FONT_FAMILY.regular, fontSize: 11 },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  roleBtn: {
    flexGrow: 1,
    flexBasis: '28%',
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4E1DB',
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  // انتخاب‌شده با کادر نارنجی، نه پس‌زمینه‌ی پر؛ تا با دکمه‌ی اصلی تمرین رقابت نکند.
  roleBtnActive: {
    backgroundColor: '#FFF0EB',
    borderColor: '#FF4D15',
    borderWidth: 1.5,
  },
  roleBtnText: { color: '#6B6560', fontFamily: FONT_FAMILY.semiBold, fontSize: 13 },
  roleBtnTextActive: { color: '#FF4D15', fontFamily: FONT_FAMILY.bold },
  startShadowingCtaBtn: {
    marginTop: 'auto',
    height: 52,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#FF4D15',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  ctaInner: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  startShadowingCtaText: { color: COLORS.white, fontFamily: FONT_FAMILY.bold, fontSize: 15 },
});
