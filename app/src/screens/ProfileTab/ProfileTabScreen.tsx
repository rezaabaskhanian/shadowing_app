import React, { useCallback, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, HelpCircle, LogOut, Mail, Mic, Video } from 'lucide-react-native';

import {
  getAssessmentTest, getAssessmentTestV2, getMyLevel, setMyLevel,
  type AssessmentItem, type AssessmentTestV2, type MyLevel, type SceneLevel,
} from '../../api/assessment';
import { getSubscriptionStatus, type SubscriptionStatus } from '../../api/billing';
import { getMyPoints } from '../../api/submissions';
import { ConfirmModal } from '../../components/ConfirmModal';
import { DrawerHeaderCards } from '../../components/drawer/DrawerHeaderCards';
import {
  DrawerPersonalizeSection, SCENE_LEVEL_RANK, SCENE_LEVELS,
} from '../../components/drawer/DrawerPersonalizeSection';
import { useAuth } from '../../data/AuthContext';
import { useLanguage } from '../../data/i18n';
import { useNotifications } from '../../data/NotificationContext';
import { useScenes } from '../../data/ScenesContext';
import { useSubscription } from '../../data/SubscriptionContext';
import { useToast } from '../../data/ToastContext';
import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { PlacementTestFlow } from '../PlacementTest';
import { PlacementV2Flow } from '../PlacementTest/PlacementV2Flow';

interface RowProps {
  label: string;
  icon: React.ReactNode;
  iconBg?: string;
  rtl: boolean;
  onPress: () => void;
  showDivider?: boolean;
}

const ProfileRow: React.FC<RowProps> = ({ label, icon, iconBg = '#F5F2EC', rtl, onPress, showDivider = false }) => {
  const Chevron = rtl ? ChevronLeft : ChevronRight;
  return (
    <>
      {showDivider && <View style={styles.divider} />}
      <TouchableOpacity style={[styles.row, rtl && styles.rowReverse]} activeOpacity={0.74} onPress={onPress}>
        <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>{icon}</View>
        <Text style={[styles.rowText, rtl ? styles.textRight : styles.textLeft]}>{label}</Text>
        <Chevron color="#A39D96" size={16} />
      </TouchableOpacity>
    </>
  );
};

export const ProfileTabScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const { user, logout } = useAuth();
  const { reload: reloadScenes } = useScenes();
  const { subscription, refreshSubscription } = useSubscription();
  const { learningGoal, setLearningGoal } = useNotifications();
  const toast = useToast();

  const [myLevel, setMyLevelState] = useState<MyLevel | null>(null);
  const [savingLevel, setSavingLevel] = useState(false);
  const [points, setPoints] = useState(0);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [placementOpen, setPlacementOpen] = useState(false);
  const [placementItems, setPlacementItems] = useState<AssessmentItem[] | null>(null);
  const [placementV2, setPlacementV2] = useState<AssessmentTestV2 | null>(null);

  const load = useCallback(() => {
    getMyPoints().then(setPoints).catch(() => {});
    refreshSubscription();
    getMyLevel().then(setMyLevelState).catch(() => {});
    getAssessmentTestV2().then(setPlacementV2).catch(() => setPlacementV2(null));
    getAssessmentTest().then((items) => setPlacementItems(items && items.length > 0 ? items : null)).catch(() => setPlacementItems(null));
  }, [refreshSubscription]);

  useFocusEffect(load);

  const changeLevel = async (level: SceneLevel | '') => {
    if (!myLevel || level === myLevel.scene_level) return;
    setSavingLevel(true);
    try {
      const updated = await setMyLevel(level);
      setMyLevelState(updated);
      reloadScenes();
      const baseline = updated.test_scene_level || 'beginner';
      if (level && SCENE_LEVEL_RANK[level] > SCENE_LEVEL_RANK[baseline]) {
        toast.warning(t('myLevelHarderWarning'));
      }
    } catch {
      toast.error(t('myLevelSaveFailed'));
    } finally {
      setSavingLevel(false);
    }
  };

  const activeLevelLabel = myLevel?.scene_level
    ? t(SCENE_LEVELS.find((l) => l.id === myLevel.scene_level)?.labelKey || 'levelBeginner')
    : myLevel
      ? t('myLevelAll')
      : undefined;

  const ta = rtl ? styles.textRight : styles.textLeft;
  const placementHandlers = {
    onSkip: () => setPlacementOpen(false),
    onDone: () => { setPlacementOpen(false); load(); reloadScenes(); },
  };

  return (
    <View style={[styles.screen, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom + 104, 120) }]}
      >
        <Text style={[styles.title, ta]}>{rtl ? 'پروفایل' : 'Profile'}</Text>

        <DrawerHeaderCards
          rtl={rtl}
          language={language}
          userName={user?.nickname || (rtl ? 'کاربر لینگوفلو' : 'LingoFlow User')}
          activeLevelLabel={activeLevelLabel}
          points={points}
          subscription={subscription}
          onOpenPaywall={() => navigation.navigate('Paywall')}
          onOpenPoints={() => navigation.navigate('MySubmissions')}
          t={t}
        />

        <Text style={[styles.groupTitle, ta]}>{rtl ? 'رشد و ارزیابی' : 'Growth & Assessment'}</Text>
        <View style={styles.card}>
          <ProfileRow label={rtl ? 'آلبوم رشد من (ویدیو)' : 'My Growth Album (Video)'} icon={<Video color="#F24E1E" size={18} />} iconBg="#FFF0EB" rtl={rtl} onPress={() => navigation.navigate('VideoDiaryAlbum', { openedAt: Date.now() })} />
          <ProfileRow label={t('placementDrawerTitle')} icon={<Mic color="#181615" size={18} />} rtl={rtl} showDivider onPress={() => { if (!placementItems && !placementV2) load(); setPlacementOpen(true); }} />
        </View>

        <DrawerPersonalizeSection
          rtl={rtl}
          myLevel={myLevel}
          savingLevel={savingLevel}
          onChangeLevel={changeLevel}
          learningGoal={learningGoal}
          onChangeGoal={setLearningGoal}
          t={t}
        />

        <Text style={[styles.groupTitle, ta]}>{t('drawerGroupSupport')}</Text>
        <View style={styles.card}>
          <ProfileRow label={t('helpFaq')} icon={<HelpCircle color="#F24E1E" size={17} />} iconBg="#FFF0EB" rtl={rtl} onPress={() => navigation.navigate('HelpFaq')} />
          <ProfileRow label={t('habitContactUs')} icon={<Mail color="#57534E" size={17} />} rtl={rtl} showDivider onPress={() => navigation.navigate('ContactUs')} />
        </View>

        <TouchableOpacity style={[styles.logoutCard, rtl && styles.rowReverse]} activeOpacity={0.76} onPress={() => setLogoutVisible(true)}>
          <View style={styles.logoutIconWrap}><LogOut color="#DC2626" size={17} /></View>
          <Text style={[styles.logoutText, ta]}>{t('logout')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={placementOpen} animationType="slide" onRequestClose={() => setPlacementOpen(false)}>
        {placementV2 ? <PlacementV2Flow test={placementV2} {...placementHandlers} /> : <PlacementTestFlow items={placementItems} {...placementHandlers} />}
      </Modal>

      <ConfirmModal
        visible={logoutVisible}
        icon={<LogOut color={COLORS.white} size={26} />}
        color="#EF4444"
        title={t('logout')}
        body={rtl ? 'آیا از خروج از حساب کاربری اطمینان دارید؟' : 'Are you sure you want to log out?'}
        confirmLabel={t('logout')}
        cancelLabel={t('cancel')}
        onConfirm={() => { setLogoutVisible(false); logout(); }}
        onCancel={() => setLogoutVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' }, content: { paddingHorizontal: 18 },
  rowReverse: { flexDirection: 'row-reverse' }, textRight: { textAlign: 'right' }, textLeft: { textAlign: 'left' },
  title: { fontFamily: FONT_FAMILY.bold, fontSize: 22, color: '#181615', marginBottom: 14 },
  groupTitle: { color: '#6B6560', fontFamily: FONT_FAMILY.bold, fontSize: 11.5, marginTop: 12, marginBottom: 7, paddingHorizontal: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EFECE6', paddingHorizontal: 12 },
  divider: { height: 1, backgroundColor: '#F4F0EA' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12 },
  iconWrap: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, color: '#181615', fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5 },
  logoutCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 11, marginTop: 14 },
  logoutIconWrap: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  logoutText: { flex: 1, color: '#DC2626', fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5 },
});
