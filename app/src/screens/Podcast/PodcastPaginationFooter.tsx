import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface PodcastPaginationFooterProps {
  shown: number;
  total: number;
  pageSize: number;
  rtl: boolean;
  onLoadMore: () => void;
}

export const PodcastPaginationFooter: React.FC<PodcastPaginationFooterProps> = ({
  shown,
  total,
  pageSize,
  rtl,
  onLoadMore,
}) => {
  if (total <= pageSize) return null;
  const remaining = Math.max(0, total - shown);
  const nextBatch = Math.min(pageSize, remaining);

  return (
    <View style={styles.wrap}>
      <Text style={styles.meta}>
        {rtl
          ? `نمایش ${toFa(shown)} از ${toFa(total)} قسمت`
          : `Showing ${shown} of ${total} episodes`}
      </Text>

      {remaining > 0 && (
        <TouchableOpacity
          style={[styles.btn, rtl && styles.rowReverse]}
          onPress={onLoadMore}
          activeOpacity={0.82}
        >
          <Text style={styles.btnText}>
            {rtl ? `نمایش ${toFa(nextBatch)} قسمت دیگر` : `Load ${nextBatch} more`}
          </Text>
          <ChevronDown size={16} color="#B8320A" strokeWidth={2.4} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  wrap: { alignItems: 'center', gap: 10, paddingTop: 16, paddingBottom: 8 },
  meta: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FCEEE8',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  btnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#B8320A' },
});

