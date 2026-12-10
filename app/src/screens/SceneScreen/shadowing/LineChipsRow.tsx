import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Check } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';

const CHIP_SIZE = 34;
const CHIP_GAP = 8;
const CHIP_PITCH = CHIP_SIZE + CHIP_GAP;
const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

/**
 * نوار افقیِ شماره‌ی جمله‌ها، همیشه بالای صفحه و بدون نیاز به اسکرول.
 *
 * قبل از این، تنها راهِ رفتن سراغ یک جمله‌ی مشخص، اسکرول‌کردنِ کل پنل تا
 * `RecordingsList` در پایین صفحه بود — برای صحنه‌های پرجمله همین یک پرش
 * ساده را به یک کار چندمرحله‌ای تبدیل می‌کرد. این نوار با یک لمس مستقیم
 * می‌پرد؛ `RecordingsList` هم می‌ماند چون برای پخشِ تکی/پخشِ همه لازم است.
 */
export const LineChipsRow: React.FC<{
  lineCount: number;
  recordedLines: number[];
  passedLines?: number[];
  activeLineIndex: number;
  onSelectLine: (index: number) => void;
  /** دیگر قفل اجباری نداریم؛ برای سازگاری نگه داشته شده */
  sequentialLockEnabled?: boolean;
  /** رنگ اختصاصیِ مرحله‌ی فعلی (Record نارنجی، Compare سبز و ...) برای چیپِ انتخاب‌شده. */
  accentColor?: string;
  /** نسخه‌ی کم‌رنگِ همون accentColor، برای پس‌زمینه‌ی نرمِ چیپِ انتخاب‌شده. */
  accentLightColor?: string;
  /** در فارسی جمله‌ی ۱ سمت راست است و نوار از راست شروع می‌شود. */
  rtl?: boolean;
}> = ({
  lineCount,
  recordedLines,
  passedLines = [],
  activeLineIndex,
  onSelectLine,
  accentColor: _accentColor = COLORS.primary,
  rtl = false,
}) => {
  const scrollRef = useRef<ScrollView>(null);
  const [viewW, setViewW] = useState(0);
  const contentW = lineCount * CHIP_PITCH - CHIP_GAP + 4;

  useEffect(() => {
    // چیپِ فعال را وسطِ نوار نگه می‌داریم تا با جلورفتنِ جمله‌ها (دستی یا با
    // «پخش همه») کاربر مجبور نباشد خودش این نوار را هم اسکرول کند.
    const ltrOffset = Math.max(0, activeLineIndex * CHIP_PITCH - CHIP_PITCH * 2);
    // در فارسی ترتیب چیپ‌ها برعکس است، پس از انتهای نوار حساب می‌کنیم.
    const offset = rtl ? Math.max(0, contentW - viewW - ltrOffset) : ltrOffset;
    scrollRef.current?.scrollTo({ x: offset, animated: true });
  }, [activeLineIndex, rtl, contentW, viewW]);

  const indexes = Array.from({ length: lineCount }, (_, i) => i);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.row}
      onLayout={(e) => setViewW(e.nativeEvent.layout.width)}
      contentContainerStyle={[styles.rowContent, rtl && styles.rowContentRtl]}
    >
      {(rtl ? [...indexes].reverse() : indexes).map((idx) => {
        const passed = passedLines.includes(idx);
        const recorded = recordedLines.includes(idx);
        const active = idx === activeLineIndex;
        return (
          <TouchableOpacity
            key={idx}
            style={[
              styles.chip,
              recorded && !passed ? styles.chipRecorded : null,
              passed ? styles.chipPassed : null,
              active ? styles.chipActiveBase : null,
            ]}
            onPress={() => onSelectLine(idx)}
          >
            {passed && !active ? (
              <Check size={14} color="#0E7C5B" strokeWidth={2.6} />
            ) : (
              <Text
                style={[
                  styles.chipText,
                  recorded ? styles.chipTextRecorded : null,
                  passed ? styles.chipTextPassed : null,
                  active ? styles.chipTextActive : null,
                ]}
              >
                {rtl ? toFa(idx + 1) : idx + 1}
              </Text>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    flexGrow: 0,
  },
  rowContentRtl: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  rowContent: {
    flexDirection: 'row',
    gap: CHIP_GAP,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  chip: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: CHIP_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  chipRecorded: {
    backgroundColor: '#FFF0EB',
    borderColor: '#FF4D15',
  },
  chipPassed: {
    backgroundColor: '#E9F7F1',
    borderColor: '#0E7C5B',
  },
  chipActiveBase: {
    backgroundColor: '#181615',
    borderColor: '#181615',
    borderWidth: 1.5,
  },
  chipText: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
  },
  chipTextRecorded: {
    color: '#FF4D15',
  },
  chipTextPassed: {
    color: '#0E7C5B',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
  },
});
