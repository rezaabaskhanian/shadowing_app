import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Clapperboard, Headphones, Languages, Music } from 'lucide-react-native';
// موقتاً غیرفعال برای تمرکز بیشتر روی مکالمه و شادویینگ:
// import { BookOpen } from 'lucide-react-native';
import { FONT_FAMILY } from '../../theme/typography';

interface HomeExploreCardProps {
  onOpenStories: () => void;
  onOpenVideos: () => void;
  onOpenSongs: () => void;
  onOpenFourThousandWords?: () => void;
  onOpenPodcasts?: () => void;
  onOpenAll: () => void;
  rtl: boolean;
}

export const HomeExploreCard: React.FC<HomeExploreCardProps> = ({
  onOpenVideos,
  onOpenSongs,
  onOpenFourThousandWords,
  onOpenPodcasts,
  rtl,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;

  return (
    <View style={styles.container}>
      <View style={[styles.headerRow, rr]}>
        <Text style={[styles.sectionTitle, rtl ? styles.textRight : styles.textLeft]}>
          {rtl ? 'کاوش و کتابخانه' : 'Explore library'}
        </Text>
      </View>

      <View style={styles.gridWrap}>
        <View style={[styles.gridRow, rr]}>
          {!!onOpenFourThousandWords && (
            <TouchableOpacity style={[styles.card, rr]} onPress={onOpenFourThousandWords} activeOpacity={0.84}>
              <View style={[styles.iconBox, styles.iconWarm]}>
                <Languages size={17} color="#F24E1E" strokeWidth={2.1} />
              </View>
              <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text style={styles.cardTitle}>{rtl ? '۴۰۰۰ واژه' : '4000 Words'}</Text>
                <Text style={styles.cardSub}>{rtl ? 'واژگان پرکاربرد' : 'Essential words'}</Text>
              </View>
            </TouchableOpacity>
          )}
          {!!onOpenPodcasts && (
            <TouchableOpacity style={[styles.card, rr]} onPress={onOpenPodcasts} activeOpacity={0.84}>
              <View style={[styles.iconBox, styles.iconSoft]}>
                <Headphones size={17} color="#181615" strokeWidth={2.1} />
              </View>
              <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text style={styles.cardTitle}>{rtl ? 'پادکست‌ها' : 'Podcasts'}</Text>
                <Text style={styles.cardSub}>{rtl ? 'شنیدن و تکرار' : 'Listen & repeat'}</Text>
              </View>
            </TouchableOpacity>
          )}
          {/* موقتاً غیرفعال (داستان‌ها): تمرکز اپ روی مکالمه و شادویینگ
          <TouchableOpacity style={[styles.card, rr]} onPress={onOpenStories} activeOpacity={0.84}>
            <View style={[styles.iconBox, styles.iconSoft]}>
              <BookOpen size={17} color="#181615" strokeWidth={2.1} />
            </View>
            <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
              <Text style={styles.cardTitle}>{rtl ? 'داستان‌ها' : 'Stories'}</Text>
              <Text style={styles.cardSub}>{rtl ? 'خواندن سطح‌بندی‌شده' : 'Graded reading'}</Text>
            </View>
          </TouchableOpacity>
          */}
        </View>

        <View style={[styles.gridRow, rr]}>
          <TouchableOpacity style={[styles.card, rr]} onPress={onOpenVideos} activeOpacity={0.84}>
            <View style={[styles.iconBox, styles.iconSoft]}>
              <Clapperboard size={17} color="#181615" strokeWidth={2.1} />
            </View>
            <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
              <Text style={styles.cardTitle}>{rtl ? 'کلیپ‌ها' : 'Clips'}</Text>
              <Text style={styles.cardSub}>{rtl ? 'مکالمه در ویدئو' : 'Real video clips'}</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.card, rr]} onPress={onOpenSongs} activeOpacity={0.84}>
            <View style={[styles.iconBox, styles.iconWarm]}>
              <Music size={17} color="#F24E1E" strokeWidth={2.1} />
            </View>
            <View style={[styles.textCol, rtl ? styles.alignEnd : styles.alignStart]}>
              <Text style={styles.cardTitle}>{rtl ? 'ترانه‌ها' : 'Songs'}</Text>
              <Text style={styles.cardSub}>{rtl ? 'ریتم و تلفظ' : 'Lyrics & rhythm'}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 18,
    marginTop: 2,
    marginBottom: 12,
    gap: 10,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: '#181615',
  },
  allBtn: { paddingVertical: 4, paddingHorizontal: 2 },
  allText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#C2410C',
  },
  gridWrap: { gap: 10 },
  gridRow: { flexDirection: 'row', gap: 10 },
  card: {
    flex: 1,
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWarm: { backgroundColor: '#FFF1EC' },
  iconSoft: { backgroundColor: '#F4F1EC' },
  textCol: { flex: 1, gap: 1 },
  cardTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  cardSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#78716C',
  },
});
