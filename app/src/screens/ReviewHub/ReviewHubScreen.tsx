import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookMarked, ChevronLeft, ChevronRight, Layers, Lock, MessageSquareQuote, Zap } from 'lucide-react-native';

import { getSubscriptionStatus } from '../../api/billing';
import { useAuth } from '../../data/AuthContext';
import { useLanguage } from '../../data/i18n';
import { isDue, useVocab } from '../../data/VocabContext';
import { FONT_FAMILY } from '../../theme/typography';
import { WeakWordsBanner } from '../Leitner/WeakWordsBanner';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const ReviewHubScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { box } = useVocab();
  const [isSubscribed, setIsSubscribed] = useState(user?.role === 'admin');
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;

  useFocusEffect(
    useCallback(() => {
      if (user?.role === 'admin') { setIsSubscribed(true); return; }
      getSubscriptionStatus().then((s) => setIsSubscribed(Boolean(s?.active))).catch(() => setIsSubscribed(false));
    }, [user?.role]),
  );

  const dueCount = box.filter(isDue).length;
  const totalCount = box.length;

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 104, 120) }]}
      >
        <View style={[styles.header, rr]}>
          <View style={[styles.headerText, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.title, ta]}>{rtl ? 'مرور و واژگان' : 'Review & Vocab'}</Text>
            <Text style={[styles.subtitle, ta]}>
              {rtl ? 'تثبیت لغات و اصلاح تلفظ در روزی ۳ دقیقه' : 'Lock in vocabulary and polish pronunciation'}
            </Text>
          </View>
        </View>

        <WeakWordsBanner rtl={rtl} />

        <TouchableOpacity
          style={[styles.primaryCard, rr]}
          activeOpacity={0.84}
          onPress={() => navigation.navigate('Leitner')}
        >
          <View style={[styles.iconBox, styles.leitnerIconBg]}>
            <Layers size={22} color="#F24E1E" strokeWidth={2.2} />
          </View>
          <View style={[styles.cardTextCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <View style={[styles.cardTitleRow, rr]}>
              <Text style={[styles.cardTitle, ta]}>{rtl ? 'جعبه لایتنر' : 'Leitner Box'}</Text>
              {dueCount > 0 && (
                <View style={styles.dueBadge}>
                  <Text style={styles.dueBadgeText}>
                    {rtl ? `${toFa(dueCount)} مرور امروز` : `${dueCount} due`}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.cardSub, ta]}>
              {totalCount > 0
                ? rtl
                  ? `${toFa(totalCount)} کارت ذخیره‌شده از صحنه‌ها و کتاب‌ها`
                  : `${totalCount} saved cards from scenes & books`
                : rtl
                  ? 'کلمات تازه را از صحنه‌ها ذخیره کن و اینجا مرور کن'
                  : 'Save new words from scenes to review them here'}
            </Text>
          </View>
          <Chevron size={18} color="#A39D96" />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.primaryCard, rr]} activeOpacity={0.84} onPress={() => navigation.navigate('FourThousandWords')}>
          <View style={[styles.iconBox, styles.wordsIconBg]}><BookMarked size={22} color="#0E7C5B" strokeWidth={2.2} /></View>
          <View style={[styles.cardTextCol, rtl ? styles.alignEnd : styles.alignStart]}>
            <Text style={[styles.cardTitle, ta]}>{rtl ? 'آموزش ۴۰۰۰ واژه ضروری' : '4000 Essential Words'}</Text>
            <Text style={[styles.cardSub, ta]}>{rtl ? 'درس‌های کاربردی با ترجمه فارسی، صوت و نکته همایند' : 'Practical lessons with translations, audio & collocations'}</Text>
          </View>
          <Chevron size={18} color="#A39D96" />
        </TouchableOpacity>

        <Text style={[styles.sectionLabel, ta]}>{rtl ? 'مرور سریع' : 'Quick Access'}</Text>
        <View style={[styles.quickRow, rr]}>
          <TouchableOpacity
            style={styles.quickCard}
            activeOpacity={0.82}
            onPress={() => (isSubscribed ? navigation.navigate('Leitner', { initialTab: 'verbs' }) : navigation.navigate('Paywall'))}
          >
            <View style={[styles.quickTopRow, rr]}>
              <View style={[styles.quickIcon, styles.verbsBg]}>
                <Zap size={18} color="#D97706" strokeWidth={2.2} />
              </View>
              {!isSubscribed && (
                <View style={[styles.proBadge, rr]}>
                  <Lock size={10} color="#C2410C" strokeWidth={2.5} />
                  <Text style={styles.proBadgeText}>{rtl ? 'ویژه' : 'Pro'}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.quickTitle, ta]}>{rtl ? 'فعل‌های پرکاربرد' : 'Key Verbs'}</Text>
            <Text style={[styles.quickSub, ta]}>
              {rtl ? 'مرور سریع با مثال' : 'Practice with examples'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            activeOpacity={0.82}
            onPress={() => navigation.navigate('Leitner', { initialTab: 'idioms' })}
          >
            <View style={[styles.quickIcon, styles.idiomsBg]}>
              <MessageSquareQuote size={18} color="#2563EB" strokeWidth={2.2} />
            </View>
            <Text style={[styles.quickTitle, ta]}>{rtl ? 'اصطلاحات رایج' : 'Idioms'}</Text>
            <Text style={[styles.quickSub, ta]}>
              {rtl ? 'عبارت‌های نیتیو روزمره' : 'Natural daily phrases'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  content: { paddingHorizontal: 18 },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  headerText: { flex: 1, gap: 3 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615' },
  subtitle: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#6B6560' },
  primaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 15,
    marginBottom: 12,
  },
  iconBox: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  leitnerIconBg: { backgroundColor: '#FFF0EB' },
  wordsIconBg: { backgroundColor: '#E9F7F1' },
  cardTextCol: { flex: 1, gap: 4 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  cardTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#181615' },
  cardSub: { fontFamily: FONT_FAMILY.regular, fontSize: 12, lineHeight: 18, color: '#6B6560' },
  dueBadge: { backgroundColor: '#FFF1EC', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  dueBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 10.5, color: '#C2410C' },
  sectionLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#6B6560', marginTop: 8, marginBottom: 10, paddingHorizontal: 4 },
  quickRow: { flexDirection: 'row', gap: 10 },
  quickCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    gap: 6,
  },
  quickIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  quickTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  proBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FFF0EB', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  proBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 10, color: '#C2410C' },
  verbsBg: { backgroundColor: '#FEF3C7' },
  idiomsBg: { backgroundColor: '#EFF6FF' },
  quickTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615' },
  quickSub: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: '#6B6560' },
});

