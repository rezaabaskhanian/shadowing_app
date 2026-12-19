import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { RtlHorizontalScroll } from '../../components/RtlHorizontalScroll';
import { FONT_FAMILY } from '../../theme/typography';
import { BOOKS } from './booksConfig';

interface BookSelectorBarProps {
  selectedBookId: number;
  onSelectBook: (id: number) => void;
  rtl: boolean;
}

export const BookSelectorBar: React.FC<BookSelectorBarProps> = ({
  selectedBookId,
  onSelectBook,
  rtl,
}) => {
  return (
    <View style={styles.wrap}>
      <RtlHorizontalScroll rtl={rtl} contentContainerStyle={styles.scroll}>
        {BOOKS.map((book) => {
          const active = book.id === selectedBookId;
          const title = rtl ? book.titleFa : book.titleEn;
          const label = book.ready
            ? `${title} · ${book.cefr}`
            : rtl
              ? `${title} (به‌زودی)`
              : `${title} (Soon)`;

          return (
            <TouchableOpacity
              key={book.id}
              activeOpacity={0.82}
              onPress={() => onSelectBook(book.id)}
              style={[
                styles.pill,
                active && styles.pillActive,
                !book.ready && !active && styles.pillSoon,
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  active && styles.pillTextActive,
                  !book.ready && !active && styles.pillTextSoon,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </RtlHorizontalScroll>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 12,
  },
  scroll: {
    paddingHorizontal: 18,
    gap: 8,
    alignItems: 'center',
  },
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
  pillSoon: {
    backgroundColor: '#F4F1EC',
    borderColor: '#E8E3DC',
  },
  pillText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#181615',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  pillTextSoon: {
    color: '#78716C',
  },
});
