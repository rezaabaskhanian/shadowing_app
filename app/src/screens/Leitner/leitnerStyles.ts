import { StyleSheet } from 'react-native';

import { FONT_FAMILY } from '../../theme/typography';

export const leitnerStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  body: { flex: 1, paddingHorizontal: 18, paddingBottom: 28 },
  rowReverse: { flexDirection: 'row-reverse' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  headerBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, color: '#181615' },
  duePill: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: '#EFECE6' },
  duePillText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#3F3B37' },
  reviewArea: { flex: 1, justifyContent: 'space-between', paddingTop: 4 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  progressCount: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#6B6560' },
  track: { flex: 1, flexDirection: 'row', height: 4, borderRadius: 999, backgroundColor: '#EFECE6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#FF440A' },
  moreBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  cardSlot: { flex: 1, justifyContent: 'center', paddingVertical: 16 },
  revealBtn: {
    height: 54, borderRadius: 999, backgroundColor: '#FF440A',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  revealText: { fontFamily: FONT_FAMILY.bold, fontSize: 15.5, color: '#181615' },
  actionsRow: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1, height: 54, borderRadius: 999,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
  },
  forgotBtn: { backgroundColor: '#F6E8EC', borderWidth: 1, borderColor: '#EDD6DC' },
  forgotText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#A5364A' },
  knewBtn: { backgroundColor: '#E7F0EE', borderWidth: 1, borderColor: '#D3E3DF' },
  knewText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#0E7C5B' },
  doneWrap: { flex: 1, justifyContent: 'center', gap: 14 },
  reviewAgainBtn: {
    height: 50, borderRadius: 999, backgroundColor: '#FF440A',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, alignSelf: 'center',
  },
  reviewAgainText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 8 },
  emptyIcon: { marginBottom: 6 },
  emptyTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615', textAlign: 'center' },
  emptyText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#6B6560', textAlign: 'center' },
});
