import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { WeeklySpeakingStats } from '../../data/spokenVolume';
import { useCountUp } from '../../hooks/useCountUp';
import { FONT_FAMILY } from '../../theme/typography';

interface HomeSpeakingVolumeCardProps {
  stats: WeeklySpeakingStats | null;
  rtl: boolean;
}

const toFa = (v: number | string) =>
  String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export const HomeSpeakingVolumeCard: React.FC<HomeSpeakingVolumeCardProps> = ({
  stats,
  rtl,
}) => {
  const animatedSentences = useCountUp(stats?.weekSentences ?? 0, 680);
  const animatedWords = useCountUp(stats?.weekWords ?? 0, 680);

  if (!stats || stats.weekSentences <= 0) {
    const rrEmpty = rtl ? styles.rowReverse : undefined;
    return (
      <View style={styles.goalStrip}>
        <View style={[styles.goalTop, rrEmpty]}>
          <Text style={styles.goalTitle}>
            {rtl ? 'هدف امروز: ۵ دقیقه صحبت با صدای بلند' : "Today's goal: 5 min speaking"}
          </Text>
          <Text style={styles.goalCount}>
            {rtl ? '۰ از ۵ دقیقه' : '0 / 5 min'}
          </Text>
        </View>
        <View style={styles.goalTrack}>
          <View style={styles.goalFill} />
        </View>
      </View>
    );
  }

  const rr = rtl ? styles.rowReverse : undefined;
  const headline = rtl
    ? `این هفته ${toFa(animatedSentences)} جمله گفتی`
    : `${animatedSentences} sentences spoken this week`;
  const subtext = rtl
    ? `${toFa(animatedWords)} کلمه با صدای بلند · ${toFa(stats.activeDaysThisWeek)} روز فعال`
    : `${animatedWords} words out loud · ${stats.activeDaysThisWeek} active days`;

  return (
    <View style={[styles.card, rr]}>
      <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
        <Text style={[styles.headline, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
          {headline}
        </Text>
        <Text style={[styles.subtext, rtl ? styles.textRight : styles.textLeft]} numberOfLines={1}>
          {subtext}
        </Text>
      </View>

      <View style={[styles.dotsCol, rtl ? styles.alignStart : styles.alignEnd]}>
        <View style={[styles.dotsRow, rr]}>
          {stats.dailyDots.map((active, idx) => (
            <View
              key={idx}
              style={[styles.dot, active ? styles.dotActive : styles.dotIdle]}
            />
          ))}
        </View>
        <Text style={styles.dotsCaption}>{rtl ? '۷ روز اخیر' : 'Last 7d'}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 18,
    marginBottom: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  textCol: { flex: 1, gap: 3 },
  headline: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
  },
  subtext: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#6B6560',
  },
  dotsCol: { gap: 5 },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: { borderRadius: 999 },
  dotActive: {
    width: 8,
    height: 8,
    backgroundColor: '#F24E1E',
  },
  dotIdle: {
    width: 7,
    height: 7,
    backgroundColor: '#E8E3DC',
  },
  dotsCaption: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 10.5,
    color: '#78716C',
  },
  goalStrip: {
    marginHorizontal: 18,
    marginBottom: 18,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 9,
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  goalTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#181615',
  },
  goalCount: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#B8320A',
  },
  goalTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#EFECE6',
    overflow: 'hidden',
  },
  goalFill: {
    width: '6%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#F24E1E',
  },
});

