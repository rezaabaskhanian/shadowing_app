import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { RtlHorizontalScroll } from '../../components/RtlHorizontalScroll';
import { FONT_FAMILY } from '../../theme/typography';

export type LeitnerTabKey = 'today' | 'all' | 'verbs' | 'idioms';

interface LeitnerTabsBarProps {
  activeTab: LeitnerTabKey;
  dueCount: number;
  totalCount: number;
  rtl: boolean;
  labels: {
    today: string;
    all: string;
    verbs: string;
    idioms: string;
  };
  onSelect: (tab: LeitnerTabKey) => void;
}

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const LeitnerTabsBar: React.FC<LeitnerTabsBarProps> = ({
  activeTab,
  dueCount,
  totalCount,
  rtl,
  labels,
  onSelect,
}) => {
  const num = (v: number) => (rtl ? toFa(v) : String(v));
  const tabs: Array<{ key: LeitnerTabKey; text: string }> = [
    { key: 'today', text: `${labels.today} (${num(dueCount)})` },
    { key: 'all', text: `${labels.all} (${num(totalCount)})` },
    { key: 'verbs', text: labels.verbs },
    { key: 'idioms', text: labels.idioms },
  ];

  return (
    <View style={styles.wrap}>
      <RtlHorizontalScroll rtl={rtl} contentContainerStyle={styles.scroll}>
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.82}
              onPress={() => onSelect(tab.key)}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{tab.text}</Text>
            </TouchableOpacity>
          );
        })}
      </RtlHorizontalScroll>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  scroll: { gap: 8, alignItems: 'center' },
  pill: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: '#181615',
    borderColor: '#181615',
  },
  pillText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#57534E',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
});

