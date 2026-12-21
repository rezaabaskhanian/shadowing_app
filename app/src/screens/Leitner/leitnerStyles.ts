import { StyleSheet } from 'react-native';

import { FONT_FAMILY } from '../../theme/typography';

export const leitnerStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  body: { flex: 1, paddingHorizontal: 18, paddingBottom: 28 },
  rowReverse: { flexDirection: 'row-reverse' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 20, color: '#181615' },
  duePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#FFF1EC' },
  duePillText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 11.5, color: '#C2410C' },
  reviewArea: { flex: 1, gap: 14 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressCount: { fontFamily: FONT_FAMILY.semiBold, fontSize: 12.5, color: '#6B6560' },
  track: { flex: 1, flexDirection: 'row', height: 6, borderRadius: 999, backgroundColor: '#EFECE6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: '#F24E1E' },
  moreBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', justifyContent: 'center' },
  revealBtn: { height: 52, borderRadius: 999, backgroundColor: '#181615', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  revealText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, height: 52, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  forgotBtn: { backgroundColor: '#FEE2E2' },
  forgotText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#DC2626' },
  knewBtn: { backgroundColor: '#0E7C5B' },
  knewText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#FFFFFF' },
  doneWrap: { flex: 1, justifyContent: 'center', gap: 14 },
  reviewAgainBtn: { height: 50, borderRadius: 999, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, alignSelf: 'center' },
  reviewAgainText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: '#181615' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 8 },
  emptyIcon: { marginBottom: 6 },
  emptyTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615', textAlign: 'center' },
  emptyText: { fontFamily: FONT_FAMILY.regular, fontSize: 13.5, lineHeight: 22, color: '#6B6560', textAlign: 'center' },
});

