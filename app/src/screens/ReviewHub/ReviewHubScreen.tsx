import React, { useCallback } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookOpen, ChevronLeft, ChevronRight, Layers, Lock, Play, Quote, Zap } from 'lucide-react-native';

import { useLanguage } from '../../data/i18n';
import { useSubscription } from '../../data/SubscriptionContext';
import { isDue, useVocab } from '../../data/VocabContext';
import { FONT_FAMILY } from '../../theme/typography';
import { WeakWordsBanner } from '../Leitner/WeakWordsBanner';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface RowProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  rtl: boolean;
  lockedBadge?: boolean;
  showDivider?: boolean;
  onPress: () => void;
}

const ResourceRow: React.FC<RowProps> = ({ title, subtitle, icon, rtl, lockedBadge, showDivider, onPress }) => {
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  return (
    <>
      {showDivider && <View style={styles.hairline} />}
      <TouchableOpacity style={[styles.resourceRow, rr]} activeOpacity={0.76} onPress={onPress}>
        <View style={styles.resourceIcon}>{icon}</View>
        <View style={[styles.resourceTextCol, rtl ? styles.alignEnd : styles.alignStart]}>
          <View style={[styles.resourceTitleRow, rr]}>
            <Text style={[styles.resourceTitle, ta]}>{title}</Text>
            {lockedBadge && (
              <View style={[styles.proBadge, rr]}>
                <Lock size={10} color="#C2410C" strokeWidth={2.5} />
                <Text style={styles.proBadgeText}>{rtl ? 'ویژه' : 'Pro'}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.resourceSub, ta]} numberOfLines={1}>{subtitle}</Text>
        </View>
        <Chevron size={17} color="#78716C" />
      </TouchableOpacity>
    </>
  );
};

export const ReviewHubScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { language } = useLanguage();
  const { isSubscribed, refreshSubscription } = useSubscription();
  const { box } = useVocab();
  const rtl = language === 'fa';
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;

  useFocusEffect(useCallback(() => { refreshSubscription(); }, [refreshSubscription]));

  const dueCount = box.filter(isDue).length;
  const totalCount = box.length;
  const leitnerSub = totalCount > 0
    ? rtl
      ? `${toFa(totalCount)} کارت ذخیره‌شده از صحنه‌ها و کتاب‌ها`
      : `${totalCount} saved cards from scenes & books`
    : rtl
      ? 'کلمات تازه را از صحنه‌ها ذخیره کن و اینجا مرور کن'
      : 'Save new words from scenes to review them here';
  const ctaText = dueCount > 0
    ? rtl ? 'شروع مرور امروز' : 'Start today’s review'
    : rtl ? 'بازکردن جعبه لایتنر' : 'Open Leitner Box';

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 104, 120) }]}
      >
        <View style={[styles.header, rtl ? styles.alignEnd : styles.alignStart]}>
          <Text style={[styles.title, ta]}>{rtl ? 'مرور و واژگان' : 'Review & Vocab'}</Text>
          <Text style={[styles.subtitle, ta]}>
            {rtl ? 'تثبیت لغات و تلفظ در روزی ۳ دقیقه' : 'Lock in vocabulary and pronunciation'}
          </Text>
        </View>

        <WeakWordsBanner rtl={rtl} />

        <TouchableOpacity style={styles.heroCard} activeOpacity={0.92} onPress={() => navigation.navigate('Leitner')}>
          <View style={[styles.heroTopRow, rr]}>
            {dueCount > 0 ? (
              <View style={styles.dueBadge}>
                <Text style={styles.dueBadgeText}>{rtl ? `${toFa(dueCount)} مرور امروز` : `${dueCount} due`}</Text>
              </View>
            ) : <View />}
            <Layers size={20} color="#7A3E2A" strokeWidth={2} />
          </View>

          <Text style={[styles.heroTitle, ta]}>{rtl ? 'جعبه لایتنر' : 'Leitner Box'}</Text>
          <Text style={[styles.heroSub, ta]}>{leitnerSub}</Text>

          <TouchableOpacity style={[styles.ctaBtn, rr]} activeOpacity={0.88} onPress={() => navigation.navigate('Leitner')}>
            <Play size={14} color="#181615" fill="#181615" />
            <Text style={styles.ctaText}>{ctaText}</Text>
          </TouchableOpacity>
        </TouchableOpacity>

        <Text style={[styles.sectionLabel, ta]}>{rtl ? 'منابع و مرور سریع' : 'Resources & Quick Review'}</Text>
        <View style={styles.listWrap}>
          <ResourceRow
            title={rtl ? 'آموزش ۴۰۰۰ واژه ضروری' : '4000 Essential Words'}
            subtitle={rtl ? 'درس‌های کاربردی با ترجمه، صوت و همایند' : 'Practical lessons with translations, audio & collocations'}
            icon={<BookOpen size={20} color="#181615" strokeWidth={1.9} />}
            rtl={rtl}
            onPress={() => navigation.navigate('FourThousandWords')}
          />
          <ResourceRow
            title={rtl ? 'فعل‌های پرکاربرد' : 'Key Verbs'}
            subtitle={rtl ? 'مرور سریع با مثال' : 'Practice with real examples'}
            icon={<Zap size={20} color="#181615" strokeWidth={1.9} />}
            rtl={rtl}
            lockedBadge={!isSubscribed}
            showDivider
            onPress={() => (isSubscribed ? navigation.navigate('Leitner', { initialTab: 'verbs' }) : navigation.navigate('Paywall'))}
          />
          <ResourceRow
            title={rtl ? 'اصطلاحات رایج' : 'Idioms'}
            subtitle={rtl ? 'عبارت‌های نیتیو روزمره' : 'Natural daily phrases'}
            icon={<Quote size={19} color="#181615" strokeWidth={1.9} />}
            rtl={rtl}
            showDivider
            onPress={() => navigation.navigate('Leitner', { initialTab: 'idioms' })}
          />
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
  header: { marginBottom: 18, gap: 4 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615' },
  subtitle: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#6B6560' },
  heroCard: {
    backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 1, borderColor: '#EFECE6',
    padding: 20, marginBottom: 22, gap: 6,
    shadowColor: '#181615', shadowOpacity: 0.03, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  dueBadge: { backgroundColor: '#FFF0EB', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4 },
  dueBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11.5, color: '#C2410C' },
  heroTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 21, color: '#181615' },
  heroSub: { fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 20, color: '#6B6560' },
  ctaBtn: {
    height: 50, borderRadius: 999, backgroundColor: '#FF440A', marginTop: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615' },
  sectionLabel: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#6B6560', marginBottom: 8, paddingHorizontal: 2 },
  listWrap: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#EFECE6' },
  hairline: { height: 1, backgroundColor: '#EFECE6' },
  resourceRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 18, paddingHorizontal: 2 },
  resourceIcon: { width: 28, alignItems: 'center', justifyContent: 'center' },
  resourceTextCol: { flex: 1, gap: 3 },
  resourceTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resourceTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: '#181615' },
  resourceSub: { fontFamily: FONT_FAMILY.regular, fontSize: 12.5, color: '#6B6560' },
  proBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#FFF0EB', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  proBadgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 10, color: '#C2410C' },
});
