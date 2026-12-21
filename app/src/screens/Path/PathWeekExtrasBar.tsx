import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Check, Headphones, Layers, Lock, Mic, Video } from 'lucide-react-native';

import type { PathItem, PathWeek } from '../../api/path';
import { FONT_FAMILY } from '../../theme/typography';
import { cleanWeekTitle, formatNum, getWeekBonusItems } from './pathHelpers';

interface PathWeekExtrasBarProps {
  week: PathWeek;
  numPos: string;
  isSubscribed: boolean;
  rtl: boolean;
  onOpenItem: (week: PathWeek, item: PathItem) => void;
  onOpenLeitner: (week: PathWeek) => void;
  onOpenPaywall: () => void;
}

export const PathWeekExtrasBar: React.FC<PathWeekExtrasBarProps> = ({
  week, numPos, isSubscribed, rtl, onOpenItem, onOpenLeitner, onOpenPaywall,
}) => {
  const navigation = useNavigation<any>();
  const { podcast, speaking } = getWeekBonusItems(week);
  const locked = !isSubscribed && !week.is_free;
  const rr = rtl ? styles.rowReverse : undefined;
  const ta = rtl ? styles.textRight : styles.textLeft;
  const align = rtl ? styles.alignEnd : styles.alignStart;

  const sceneIds = week.sessions.flatMap((s) =>
    s.items.filter((i) => i.kind === 'scene' && i.ref_id).map((i) => i.ref_id as string),
  );
  const openWeeklyVideo = () => {
    navigation.navigate('VideoDiaryRecord', {
      weekNumber: week.position,
      weekTitle: cleanWeekTitle(week.title_fa),
      level: week.cefr || 'A2',
      sceneIds,
      openedAt: Date.now(),
    });
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.sectionTitle, ta]}>
        {rtl ? `تثبیت اختیاری هفته ${numPos}` : `Optional week ${week.position} review`}
      </Text>

      <View style={[styles.grid, rr]}>
        <TouchableOpacity style={[styles.tile, align]} onPress={() => onOpenLeitner(week)} activeOpacity={0.82}>
          <Layers size={18} color="#181615" strokeWidth={2} />
          <Text style={[styles.tileTitle, ta]}>{rtl ? 'مرور لایتنر' : 'Leitner review'}</Text>
          <Text style={[styles.tileSub, ta]}>{rtl ? `${formatNum(10, true)} دقیقه` : '10 min'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.tile, align]} onPress={openWeeklyVideo} activeOpacity={0.82}>
          <Video size={18} color="#C2410C" strokeWidth={2} />
          <Text style={[styles.tileTitle, ta]}>{rtl ? 'ویدیوی جمع‌بندی' : 'Weekly video'}</Text>
          <Text style={[styles.tileSub, ta]}>{rtl ? `${formatNum(45, true)} ثانیه` : '45 sec'}</Text>
        </TouchableOpacity>
      </View>

      {(podcast || speaking) && (
        <View style={[styles.grid, rr]}>
          {podcast && (
            <TouchableOpacity
              style={[styles.tile, align]}
              onPress={() => (locked ? onOpenPaywall() : onOpenItem(week, podcast))}
              activeOpacity={0.82}
            >
              <View style={[styles.tileTopRow, rr]}>
                <Headphones size={17} color={podcast.done ? '#059669' : '#181615'} />
                {podcast.done ? <Check size={14} color="#059669" /> : locked ? <Lock size={13} color="#78716C" /> : null}
              </View>
              <Text style={[styles.tileTitle, ta]}>{rtl ? 'پادکست هفته' : 'Weekly podcast'}</Text>
            </TouchableOpacity>
          )}
          {speaking && (
            <TouchableOpacity
              style={[styles.tile, align]}
              onPress={() => (locked ? onOpenPaywall() : onOpenItem(week, speaking))}
              activeOpacity={0.82}
            >
              <View style={[styles.tileTopRow, rr]}>
                <Mic size={17} color={speaking.done ? '#059669' : '#C2410C'} />
                {speaking.done ? <Check size={14} color="#059669" /> : locked ? <Lock size={13} color="#78716C" /> : null}
              </View>
              <Text style={[styles.tileTitle, ta]}>{rtl ? 'صحبت آزاد' : 'Free speaking'}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  wrap: { marginTop: 18, gap: 10 },
  sectionTitle: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#6B6560', paddingHorizontal: 2 },
  grid: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, backgroundColor: '#F3F1EC', borderRadius: 18, padding: 14, gap: 5 },
  tileTopRow: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#181615', marginTop: 2 },
  tileSub: { fontFamily: FONT_FAMILY.regular, fontSize: 11.5, color: '#78716C' },
});
