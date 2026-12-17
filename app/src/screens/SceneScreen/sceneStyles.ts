import { StyleSheet } from 'react-native';
import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';

export const sceneStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F7F4',
  },
  scrollView: {
    flex: 1,
  },
  scrollablePlayerContainer: {
    flexGrow: 1,
    backgroundColor: '#F9F7F4',
  },
  stickyFooter: {
    backgroundColor: '#F9F7F4',
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  playerSheet: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderColor: '#EFECE6',
    justifyContent: 'flex-start',
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
    elevation: 3,
  },
  playerSheetExplore: {
    backgroundColor: '#FFFFFF',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E4DDD3',
    alignSelf: 'center',
    marginBottom: 10,
  },
  jumpInBtn: {
    alignSelf: 'center',
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: '#F6CDBE',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginBottom: 10,
  },
  jumpInBtnText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: COLORS.primary,
  },
  hotspotSelfCheckBar: {
    alignSelf: 'center',
    backgroundColor: '#E9F7F1',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 8,
  },
  hotspotSelfCheckText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#0E7C5B',
  },
});

