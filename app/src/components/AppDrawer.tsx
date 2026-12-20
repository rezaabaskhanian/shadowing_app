import React, { useEffect, useRef, useState } from 'react';
import {
  Animated, Dimensions, Modal, ScrollView, StyleSheet,
  Text, TouchableOpacity, TouchableWithoutFeedback, View,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { LogOut } from 'lucide-react-native';

import { setMyLevel, type MyLevel, type SceneLevel } from '../api/assessment';
import { getSubscriptionStatus, type SubscriptionStatus } from '../api/billing';
import { getMyPoints } from '../api/submissions';
import { useAuth } from '../data/AuthContext';
import { getCachedAvailability, loadContentAvailability } from '../data/contentAvailability';
import { useLanguage } from '../data/i18n';
import { useNotifications } from '../data/NotificationContext';
import { useScenes } from '../data/ScenesContext';
import { useToast } from '../data/ToastContext';
import { COLORS, SPACING } from '../theme/colors';
import { FONT_FAMILY } from '../theme/typography';
import { ConfirmModal } from './ConfirmModal';
import { DrawerHeaderCards } from './drawer/DrawerHeaderCards';
import { DrawerMenuGroups } from './drawer/DrawerMenuGroups';
import { DrawerPersonalizeSection, SCENE_LEVEL_RANK, SCENE_LEVELS } from './drawer/DrawerPersonalizeSection';

const DRAWER_WIDTH = Math.min(320, Dimensions.get('window').width * 0.82);

interface AppDrawerProps {
  visible: boolean;
  onClose: () => void;
  onOpenPlacementTest?: () => void;
  speakingLevel?: string;
  myLevel?: MyLevel | null;
  onLevelChange?: (level: MyLevel) => void;
}

export const AppDrawer = ({
  visible, onClose, onOpenPlacementTest, speakingLevel, myLevel, onLevelChange,
}: AppDrawerProps) => {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const { t, language } = useLanguage();
  const rtl = language === 'fa';
  const { user, logout } = useAuth();
  useScenes();
  const toast = useToast();
  const { learningGoal, setLearningGoal } = useNotifications();

  const [savingLevel, setSavingLevel] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [points, setPoints] = useState(0);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [available, setAvailable] = useState(getCachedAvailability);
  const translateX = useRef(new Animated.Value(DRAWER_WIDTH)).current;

  const modalVisible = visible && isFocused;

  useEffect(() => {
    if (modalVisible) {
      getMyPoints().then(setPoints).catch(() => {});
      getSubscriptionStatus().then(setSubscription).catch(() => {});
      loadContentAvailability().then(setAvailable).catch(() => {});
    }
    Animated.timing(translateX, {
      toValue: modalVisible ? 0 : DRAWER_WIDTH,
      duration: modalVisible ? 260 : 220,
      useNativeDriver: true,
    }).start();
  }, [modalVisible, translateX]);

  const changeLevel = async (level: SceneLevel | '') => {
    if (!myLevel || level === myLevel.scene_level) return;
    setSavingLevel(true);
    try {
      const updated = await setMyLevel(level);
      onLevelChange?.(updated);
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

  const go = (screen: string, params?: object) => {
    onClose();
    navigation.navigate(screen, params);
  };

  const activeLevelLabel = myLevel?.scene_level
    ? t(SCENE_LEVELS.find((l) => l.id === myLevel.scene_level)?.labelKey || 'levelBeginner')
    : myLevel
      ? t('myLevelAll')
      : speakingLevel;

  return (
    <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <Animated.View style={[styles.drawer, { transform: [{ translateX }] }]}>
          <ScrollView
            style={styles.drawerScroll}
            contentContainerStyle={styles.drawerScrollContent}
            showsVerticalScrollIndicator={false}
          >
            <DrawerHeaderCards
              rtl={rtl}
              language={language}
              userName={user?.nickname || (rtl ? 'کاربر لینگوفلو' : 'LingoFlow User')}
              activeLevelLabel={activeLevelLabel}
              points={points}
              subscription={subscription}
              onClose={onClose}
              onOpenPaywall={() => go('Paywall')}
              onOpenPoints={() => go('MySubmissions')}
              t={t}
            />

            <DrawerMenuGroups
              rtl={rtl}
              levelId={myLevel?.scene_level || 'starter'}
              available={available}
              onNavigate={go}
              onOpenPlacementTest={onOpenPlacementTest ? () => { onClose(); onOpenPlacementTest(); } : undefined}
              t={t}
            >
              <DrawerPersonalizeSection
                rtl={rtl}
                myLevel={myLevel}
                savingLevel={savingLevel}
                onChangeLevel={changeLevel}
                learningGoal={learningGoal}
                onChangeGoal={setLearningGoal}
                t={t}
              />
            </DrawerMenuGroups>

            <TouchableOpacity
              style={[styles.logoutCard, rtl && styles.rowReverse]}
              activeOpacity={0.75}
              onPress={() => setLogoutModalVisible(true)}
            >
              <View style={styles.logoutIconWrap}>
                <LogOut color="#DC2626" size={17} />
              </View>
              <Text style={[styles.logoutText, rtl ? styles.textRight : styles.textLeft]}>
                {t('logout')}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>

      <ConfirmModal
        visible={logoutModalVisible}
        icon={<LogOut color={COLORS.white} size={26} />}
        color="#EF4444"
        title={t('logout')}
        body={rtl ? 'آیا از خروج از حساب کاربری اطمینان دارید؟' : 'Are you sure you want to log out?'}
        confirmLabel={t('logout')}
        cancelLabel={t('cancel')}
        onConfirm={() => { setLogoutModalVisible(false); onClose(); logout(); }}
        onCancel={() => setLogoutModalVisible(false)}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  overlay: { flex: 1, flexDirection: 'row', justifyContent: 'flex-end', backgroundColor: 'rgba(24, 22, 21, 0.42)' },
  drawer: { width: DRAWER_WIDTH, height: '100%', backgroundColor: '#FAF8F5' },
  drawerScroll: { flex: 1 },
  drawerScrollContent: { paddingTop: 52, paddingHorizontal: SPACING.m, paddingBottom: SPACING.l + 32 },
  logoutCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 10, marginTop: 14 },
  logoutIconWrap: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' },
  logoutText: { flex: 1, color: '#DC2626', fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5 },
});
