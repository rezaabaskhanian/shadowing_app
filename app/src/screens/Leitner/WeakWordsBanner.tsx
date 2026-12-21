import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ChevronLeft, ChevronRight, Mic } from 'lucide-react-native';

import { getTopWeakWords, getWeakWordCount, type WeakWordEntry } from '../../data/weakWords';
import { FONT_FAMILY } from '../../theme/typography';
import { WeakWordsDrillModal } from './WeakWordsDrillModal';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const WeakWordsBanner: React.FC<{ rtl: boolean }> = ({ rtl }) => {
  const [count, setCount] = useState(0);
  const [drillItems, setDrillItems] = useState<WeakWordEntry[]>([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    let active = true;
    Promise.all([getWeakWordCount(), getTopWeakWords(5)])
      .then(([c, list]) => {
        if (!active) return;
        setCount(c);
        setDrillItems(list);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useFocusEffect(load);

  if (count === 0 || drillItems.length === 0) return null;

  const Chevron = rtl ? ChevronLeft : ChevronRight;

  return (
    <>
      <TouchableOpacity
        style={[styles.banner, rtl && styles.rowReverse]}
        activeOpacity={0.84}
        onPress={() => setOpen(true)}
      >
        <View style={styles.iconWrap}>
          <Mic size={16} color="#C2410C" />
        </View>
        <View style={styles.textCol}>
          <Text style={[styles.title, rtl && styles.textRight]}>
            {rtl ? 'تمرین ۶۰ ثانیه‌ای کلمات ضعیف تو' : '60-second weak words drill'}
          </Text>
          <Text style={[styles.sub, rtl && styles.textRight]}>
            {rtl
              ? `${toFa(count)} کلمه زرد و قرمز از تمرین‌های قبلی آماده اصلاح`
              : `${count} words from recent practice ready to polish`}
          </Text>
        </View>
        <Chevron size={16} color="#C2410C" />
      </TouchableOpacity>

      <WeakWordsDrillModal
        visible={open}
        items={drillItems}
        rtl={rtl}
        onClose={() => { setOpen(false); load(); }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF5F0',
    borderWidth: 1,
    borderColor: '#FFD6C4',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#FFEDE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: 1 },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#9A3412' },
  sub: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#C2410C' },
});

