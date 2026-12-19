import { StyleSheet } from 'react-native';
import { FONT_FAMILY } from '../../../theme/typography';

export const summaryStyles = StyleSheet.create({
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingVertical: 8 },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 28, borderWidth: 1, borderColor: '#ECE7DF',
    paddingHorizontal: 20, paddingVertical: 20, alignItems: 'center', gap: 11,
    shadowColor: '#181615', shadowOpacity: 0.05, shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
  trophyCircle: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFF0EB',
    alignItems: 'center', justifyContent: 'center',
  },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 20, color: '#181615', textAlign: 'center' },
  statsRow: { alignSelf: 'stretch', flexDirection: 'row', gap: 10 },
  statBox: {
    flex: 1, backgroundColor: '#FAF8F5', borderRadius: 16, paddingVertical: 10,
    borderWidth: 1, borderColor: '#EFECE6', alignItems: 'center', gap: 2,
  },
  statValue: { fontFamily: FONT_FAMILY.bold, fontSize: 21, color: '#181615' },
  statLabel: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#6B6560' },
  linesBox: {
    alignSelf: 'stretch', backgroundColor: '#FAF8F5', borderRadius: 16,
    paddingHorizontal: 14, paddingVertical: 10, gap: 8, borderWidth: 1, borderColor: '#EFECE6',
  },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  lineText: {
    flex: 1, fontFamily: FONT_FAMILY.medium, fontSize: 13.5, lineHeight: 20,
    color: '#181615', textAlign: 'left', writingDirection: 'ltr',
  },
  lineScore: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#57534E' },
  weakSection: { alignSelf: 'stretch', gap: 7 },
  weakTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#57534E', textAlign: 'left' },
  weakChipsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, direction: 'ltr' },
  weakChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FEF3C7',
    borderWidth: 1, borderColor: '#FCD34D', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4,
  },
  weakChipText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#B45309' },
  srsPill: {
    alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, backgroundColor: '#ECFDF5', borderRadius: 12, paddingVertical: 7, paddingHorizontal: 10,
  },
  srsText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#047857' },
  challengeCard: {
    alignSelf: 'stretch', backgroundColor: '#FFF5F0', borderRadius: 16,
    borderWidth: 1.5, borderColor: '#FDBA9C', padding: 12, gap: 6,
  },
  challengeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  challengeTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  challengeTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#C2410C', flexShrink: 1 },
  quotaPill: { backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  quotaText: { fontFamily: FONT_FAMILY.bold, fontSize: 11, color: '#9A3412' },
  challengeSub: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#7C2D12' },
  progressChip: {
    alignSelf: 'stretch', backgroundColor: '#F4F1EC', borderRadius: 12,
    paddingVertical: 7, paddingHorizontal: 12, alignItems: 'center',
  },
  progressChipText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#57534E' },
  leitnerBanner: {
    alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 7, backgroundColor: '#F7F5F0', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12,
  },
  leitnerText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5 },
  primaryBtn: {
    alignSelf: 'stretch', minHeight: 52, borderRadius: 16, backgroundColor: '#FF4512',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8,
  },
  primaryBtnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryTextCol: { alignItems: 'center', flexShrink: 1 },
  primaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#FFFFFF' },
  primarySubText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: 'rgba(255,255,255,0.88)' },
  secondaryRow: { alignSelf: 'stretch', flexDirection: 'row', gap: 10 },
  secondaryBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 11, borderRadius: 999, backgroundColor: '#F4F1EC',
  },
  secondaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#3F3B37' },
});

