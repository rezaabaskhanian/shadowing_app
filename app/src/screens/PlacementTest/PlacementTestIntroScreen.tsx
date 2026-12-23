import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, AudioLines, Headphones, Languages, Mic } from 'lucide-react-native';

import { useLanguage } from '../../data/i18n';
import { FONT_FAMILY } from '../../theme/typography';

interface PlacementTestIntroScreenProps {
  onStart: () => void;
  onSkip: () => void;
  bullets?: string[];
  timeEstimate?: string;
  body?: string;
}

const DEFAULT_STEPS = [
  { Icon: Languages, warm: true, faTitle: '۱. لغت', faSub: 'کلمه‌هایی که بلدی را مشخص کن', enTitle: '1. Vocabulary', enSub: 'Mark words you already know' },
  { Icon: Headphones, warm: false, faTitle: '۲. شنیدن', faSub: 'یک جمله گوش بده و معنی‌اش را انتخاب کن', enTitle: '2. Listening', enSub: 'Listen and pick the meaning' },
  { Icon: AudioLines, warm: true, faTitle: '۳. صحبت', faSub: 'جمله‌هایی را که کم‌کم بلندتر می‌شوند تکرار کن', enTitle: '3. Speaking', enSub: 'Repeat lines that gradually get longer' },
];

export const PlacementTestIntroScreen: React.FC<PlacementTestIntroScreenProps> = ({
  onStart,
  onSkip,
  bullets: customBullets,
  timeEstimate,
  body,
}) => {
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const insets = useSafeAreaInsets();
  const StartArrow = rtl ? ArrowLeft : ArrowRight;

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.head, rtl ? styles.alignEnd : styles.alignStart]}>
          <View style={styles.iconBox}>
            <Mic size={26} color="#B8320A" strokeWidth={2.2} />
          </View>

          <Text style={[styles.eyebrow, ta]}>
            {timeEstimate || (rtl ? '۳ بخش · حدود ۴ تا ۵ دقیقه' : '3 parts · about 4–5 min')}
          </Text>
          <Text style={[styles.title, ta]}>{t('placementIntroTitle')}</Text>
          <Text style={[styles.body, ta]}>{body || t('placementIntroBody')}</Text>
        </View>

        <View style={styles.listCard}>
          {DEFAULT_STEPS.map((st, idx) => {
            const custom = customBullets?.[idx];
            const titleText = custom
              ? (custom.includes(':') ? custom.slice(0, custom.indexOf(':')) : `${idx + 1}.`)
              : (rtl ? st.faTitle : st.enTitle);
            const subText = custom
              ? (custom.includes(':') ? custom.slice(custom.indexOf(':') + 1).trim() : custom)
              : (rtl ? st.faSub : st.enSub);

            return (
              <View key={idx} style={[styles.row, idx > 0 && styles.hairline, rr]}>
                <View style={[styles.rowIcon, st.warm ? styles.iconWarm : styles.iconSoft]}>
                  <st.Icon size={18} color={st.warm ? '#B8320A' : '#3F3B37'} strokeWidth={2.1} />
                </View>
                <View style={[styles.rowMeta, rtl ? styles.alignEnd : styles.alignStart]}>
                  <Text style={[styles.rowTitle, ta]}>{titleText}</Text>
                  <Text style={[styles.rowSub, ta]}>{subText}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={[styles.startBtn, rr]} onPress={onStart} activeOpacity={0.86}>
          <Text style={styles.startText}>{t('placementStartBtn')}</Text>
          <StartArrow size={17} color="#181615" strokeWidth={2.4} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.skipBtn} onPress={onSkip} activeOpacity={0.7}>
          <Text style={styles.skipText}>{t('placementSkipBtn')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingHorizontal: 20 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: 20, gap: 24 },
  head: { gap: 10 },
  iconBox: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#FCEEE8', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  eyebrow: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#B8320A' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 27, color: '#181615' },
  body: { fontFamily: FONT_FAMILY.regular, fontSize: 14.5, lineHeight: 23, color: '#57534E' },
  listCard: { backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 16, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  hairline: { borderTopWidth: 1, borderTopColor: '#F2EFEA' },
  rowIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  iconWarm: { backgroundColor: '#FCEEE8' },
  iconSoft: { backgroundColor: '#F2EFEA' },
  rowMeta: { flex: 1, gap: 3 },
  rowTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  rowSub: { fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 19, color: '#57534E' },
  footer: { gap: 10, paddingTop: 10 },
  startBtn: { height: 52, borderRadius: 999, backgroundColor: '#F24E1E', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  startText: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
  skipBtn: { paddingVertical: 8, alignItems: 'center' },
  skipText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5, color: '#57534E' },
});
