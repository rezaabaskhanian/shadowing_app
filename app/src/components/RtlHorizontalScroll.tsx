import React, { useRef } from 'react';
import { ScrollView, type ScrollViewProps } from 'react-native';

interface RtlHorizontalScrollProps extends ScrollViewProps {
  rtl?: boolean;
}

/**
 * اسکرول افقی سازگار با راست‌به‌چپ (RTL):
 * در حالت فارسی، چیدمان آیتم‌ها را از راست به چپ (`row-reverse`) می‌کند و
 * هنگام باز شدن، اسکرول را روی ابتدای سمت راست قرار می‌دهد.
 */
export const RtlHorizontalScroll: React.FC<RtlHorizontalScrollProps> = ({
  rtl = false,
  contentContainerStyle,
  onContentSizeChange,
  onScrollBeginDrag,
  children,
  ...rest
}) => {
  const ref = useRef<ScrollView>(null);
  const userDraggedRef = useRef(false);

  return (
    <ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      {...rest}
      contentContainerStyle={[
        contentContainerStyle,
        rtl && { flexDirection: 'row-reverse' },
      ]}
      onScrollBeginDrag={(e) => {
        userDraggedRef.current = true;
        onScrollBeginDrag?.(e);
      }}
      onContentSizeChange={(w, h) => {
        if (rtl && !userDraggedRef.current) {
          ref.current?.scrollToEnd({ animated: false });
        }
        onContentSizeChange?.(w, h);
      }}
    >
      {children}
    </ScrollView>
  );
};

