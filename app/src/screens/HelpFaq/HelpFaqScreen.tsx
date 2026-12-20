import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  MessageSquare,
  Search,
  X,
} from 'lucide-react-native';

import { useLanguage } from '../../data/i18n';
import { hexToRgba } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { CATEGORY_TABS, FAQ_ICON, FAQ_ITEMS, type FaqCategory } from './faqItems';

export const HelpFaqScreen = () => {
  const navigation = useNavigation<any>();
  const { t, language } = useLanguage();
  const [openId, setOpenId] = useState<string | null>(null);
  const [category, setCategory] = useState<'all' | FaqCategory>('all');
  const [query, setQuery] = useState('');

  const rtl = language === 'fa';
  const row = rtl && styles.rowReverse;
  const align = rtl && styles.textRight;
  const toggle = (id: string) => setOpenId((prev) => (prev === id ? null : id));

  const q = query.trim().toLowerCase();
  const visible = FAQ_ITEMS.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.question[language].toLowerCase().includes(q) ||
      item.answer[language].toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.screen}>
      <View style={[styles.topBar, row]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          {rtl ? <ChevronRight color="#181615" size={22} /> : <ChevronLeft color="#181615" size={22} />}
        </TouchableOpacity>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t('faqSupportBadge')}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.title, align]}>{t('helpFaq')}</Text>
        <Text style={[styles.sub, align]}>{t('helpFaqSub')}</Text>

        <View style={[styles.searchBox, row]}>
          <Search color="#78716C" size={18} />
          <TextInput
            style={[styles.searchInput, align]}
            value={query}
            onChangeText={setQuery}
            placeholder={t('faqSearchPlaceholder')}
            placeholderTextColor="#A39D96"
            returnKeyType="search"
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={10}>
              <X color="#78716C" size={16} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsScroll}
          contentContainerStyle={[styles.tabs, row]}
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tab, active && styles.tabActive]}
                activeOpacity={0.85}
                onPress={() => setCategory(tab.id)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t(tab.key)}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {visible.length === 0 ? (
          <Text style={styles.noResults}>{t('faqNoResults')}</Text>
        ) : (
          visible.map((item) => {
            const isOpen = openId === item.id;
            const { icon: Icon, color } = FAQ_ICON[item.id] || FAQ_ICON['shadowing-flow'];
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.card, isOpen && { borderColor: hexToRgba(color, 0.45) }]}
                activeOpacity={0.85}
                onPress={() => toggle(item.id)}
              >
                <View style={[styles.cardHeader, row]}>
                  <View style={[styles.iconWrap, { backgroundColor: hexToRgba(color, 0.12) }]}>
                    <Icon color={color} size={18} />
                  </View>
                  <Text style={[styles.question, align]}>{item.question[language]}</Text>
                  <View style={isOpen && styles.chevronOpen}>
                    <ChevronDown color={isOpen ? color : '#78716C'} size={18} />
                  </View>
                </View>
                {isOpen && <Text style={[styles.answer, align]}>{item.answer[language]}</Text>}
              </TouchableOpacity>
            );
          })
        )}

        <View style={styles.contactCard}>
          <View style={styles.contactIcon}>
            <MessageSquare color="#F24E1E" size={22} />
          </View>
          <Text style={styles.contactTitle}>{t('faqContactTitle')}</Text>
          <Text style={styles.contactSub}>{t('faqContactSub')}</Text>
          <TouchableOpacity
            style={[styles.contactBtn, row]}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('ContactUs')}
          >
            <Headphones color="#FFFFFF" size={18} />
            <Text style={styles.contactBtnText}>{t('faqContactBtn')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  screen: { flex: 1, backgroundColor: '#FAF8F5', paddingTop: 48, paddingHorizontal: 20 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  backButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: '#F3EFE6', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 14, paddingVertical: 6 },
  badgeText: { color: '#6B6560', fontFamily: FONT_FAMILY.medium, fontSize: 12 },
  content: { paddingBottom: 40 },
  title: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 24, marginBottom: 6 },
  sub: { color: '#6B6560', fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 20, marginBottom: 18 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 14, height: 48 },
  searchInput: { flex: 1, color: '#181615', fontFamily: FONT_FAMILY.regular, fontSize: 14, paddingVertical: 0 },
  tabsScroll: { marginTop: 12, marginBottom: 16, flexGrow: 0 },
  tabs: { flexDirection: 'row', gap: 8, flexGrow: 1 },
  tab: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 16, paddingVertical: 8 },
  tabActive: { backgroundColor: '#181615', borderColor: '#181615' },
  tabText: { color: '#6B6560', fontFamily: FONT_FAMILY.medium, fontSize: 12 },
  tabTextActive: { color: '#FFFFFF', fontFamily: FONT_FAMILY.bold },
  noResults: { color: '#6B6560', fontFamily: FONT_FAMILY.regular, fontSize: 13, textAlign: 'center', paddingVertical: 28 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', padding: 16, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  question: { flex: 1, color: '#181615', fontFamily: FONT_FAMILY.semiBold, fontSize: 14, lineHeight: 22 },
  chevronOpen: { transform: [{ rotate: '180deg' }] },
  answer: { color: '#6B6560', fontFamily: FONT_FAMILY.regular, fontSize: 13, lineHeight: 22, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F0EBE3' },
  contactCard: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6', padding: 22, marginTop: 14 },
  contactIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#FFF0EB', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  contactTitle: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 16, marginBottom: 4 },
  contactSub: { color: '#6B6560', fontFamily: FONT_FAMILY.regular, fontSize: 12, lineHeight: 20, textAlign: 'center', marginBottom: 16 },
  contactBtn: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F24E1E', borderRadius: 999, height: 50 },
  contactBtnText: { color: '#FFFFFF', fontFamily: FONT_FAMILY.bold, fontSize: 14 },
});
