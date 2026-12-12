import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  BookMarked,
  Coins,
  Crown,
  Compass,
  GraduationCap,
  Headphones,
  HelpCircle,
  Layers,
  LayoutGrid,
  LogOut,
  Mail,
  Mic,
  Sprout,
  Target,
  User as UserIcon,
  Music,
  PlusCircle,
  Map as MapIcon,
  Zap,
  Sparkles,
  X,
} from 'lucide-react-native';
import { COLORS, SPACING } from '../theme/colors';
import { FONT_FAMILY } from '../theme/typography';
import { useLanguage } from '../data/i18n';
import { useAuth } from '../data/AuthContext';
import { useNotifications } from '../data/NotificationContext';
import { ConfirmModal } from './ConfirmModal';
import { useScenes } from '../data/ScenesContext';
import { useToast } from '../data/ToastContext';
import { getMyPoints } from '../api/submissions';
import { formatSubscriptionEnd, getSubscriptionStatus, type SubscriptionStatus } from '../api/billing';
import type { LearningGoal } from '../api/notifications';
import { setMyLevel, type MyLevel, type SceneLevel } from '../api/assessment';
import { getCachedAvailability, loadContentAvailability } from '../data/contentAvailability';

const DRAWER_WIDTH = Math.min(320, Dimensions.get('window').width * 0.82);

interface AppDrawerProps {
  visible: boolean;
  onClose: () => void;
  /**
   * وقتی داده شود یعنی ادمین محتوای تست تعیین سطح را ساخته — یک ردیف «تست
   * تعیین سطح» نشان داده می‌شود که همیشه در دسترس است، چه کاربر هنوز پروفایل
   * نداشته باشد (اولین بار) چه داشته باشد (برای گرفتنِ دوباره‌ی تست). اگر
   * ندهی (یعنی ادمین هنوز محتوایی نساخته)، این ردیف اصلاً رندر نمی‌شود.
   */
  onOpenPlacementTest?: () => void;
  /** سطح گفتاری فعلی کاربر (مثلاً "B1")؛ اگر هنوز تست نداده باشد undefined است. */
  speakingLevel?: string;
  /** سطح مؤثر کاربر (دستی یا از تست) برای بخش «سطح من»؛ تا لود نشده null. */
  myLevel?: MyLevel | null;
  /** بعد از تغییر سطح صدا زده می‌شود تا خانه/لیست صحنه‌ها به‌روز شوند. */
  onLevelChange?: (level: MyLevel) => void;
}

const SCENE_LEVELS: { id: SceneLevel; labelKey: string }[] = [
  { id: 'starter', labelKey: 'levelStarter' },
  { id: 'beginner', labelKey: 'levelBeginner' },
  { id: 'intermediate', labelKey: 'levelIntermediate' },
  { id: 'advanced', labelKey: 'levelAdvanced' },
  { id: 'proficient', labelKey: 'levelProficient' },
];
const SCENE_LEVEL_RANK: Record<string, number> = { starter: 0, beginner: 1, intermediate: 2, advanced: 3, proficient: 4 };

// کشوی کناری (راست) شامل خلاصه کاربر، عادت زبانی، راهنما و خروج از حساب.
export const AppDrawer = ({
  visible,
  onClose,
  onOpenPlacementTest,
  speakingLevel,
  myLevel,
  onLevelChange,
}: AppDrawerProps) => {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const { t, language } = useLanguage();
  // فارسی: آیکون‌ها و آواتار سمت راست، متن‌ها راست‌چین، فلش‌ها به چپ.
  const rtl = language === 'fa';
  const ta = rtl ? styles.textRight : styles.textLeft;
  const { user, logout } = useAuth();
  useScenes();
  const toast = useToast();
  const [savingLevel, setSavingLevel] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const [libraryExpanded, setLibraryExpanded] = useState(false);
  const [levelExpanded, setLevelExpanded] = useState(false);
  const [goalExpanded, setGoalExpanded] = useState(false);

  // انتخاب سطح بالاتر از نتیجه‌ی تست مجاز است (محدودیت سطح آموزشی است نه
  // پولی)، فقط یک هشدار کوتاه می‌دهیم.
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
  const {
    learningGoal,
    setLearningGoal,
  } = useNotifications();
  const [points, setPoints] = useState(0);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  // بخش‌های تازه فقط وقتی در منو می‌آیند که ادمین برایشان محتوا ساخته باشد.
  const [available, setAvailable] = useState(getCachedAvailability);
  const translateX = useRef(new Animated.Value(DRAWER_WIDTH)).current;

  // مودال فقط وقتی صفحه‌ی میزبان (مثلاً Home) فوکوس داره نمایش داده میشه؛
  // با رفتن به صفحه‌ی دیگه مخفی میشه ولی state باز بودنش (visible) دست‌نخورده می‌مونه
  // تا با برگشت به این صفحه، دراور خودکار دوباره باز بشه.
  const modalVisible = visible && isFocused;

  useEffect(() => {
    if (modalVisible) {
      getMyPoints()
        .then(setPoints)
        .catch(() => {});
      getSubscriptionStatus()
        .then(setSubscription)
        .catch(() => {});
      loadContentAvailability()
        .then(setAvailable)
        .catch(() => {});
      Animated.timing(translateX, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(translateX, {
        toValue: DRAWER_WIDTH,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [modalVisible, translateX]);

  // ناوبری از دراور، خودِ دراور را می‌بندد تا پنجره‌ی Modal نیتیو روی صفحه باز نماند.
  const go = (screen: string, params?: object) => {
    onClose();
    navigation.navigate(screen, params);
  };

  return (
    <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <Animated.View style={[styles.drawer, { transform: [{ translateX }] }]}>
          {/* کل دراور به صورت یکپارچه داخل اسکرول قرار می‌گیرد */}
          <ScrollView
            style={styles.drawerScroll}
            contentContainerStyle={styles.drawerScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Top Bar + User Summary Card */}
            <View style={[styles.userCard, rtl && styles.rowReverse]}>
              <View style={styles.avatarCircle}>
                <UserIcon size={22} color="#FF4D15" strokeWidth={2.2} />
              </View>
              <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text style={[styles.userName, ta]} numberOfLines={1}>
                  {user?.nickname || (rtl ? 'کاربر لینگوفلو' : 'LingoFlow User')}
                </Text>
                {(() => {
                  const activeLevelLabel = myLevel?.scene_level
                    ? t(SCENE_LEVELS.find((l) => l.id === myLevel.scene_level)?.labelKey || 'levelBeginner')
                    : myLevel
                    ? t('myLevelAll')
                    : speakingLevel;
                  return activeLevelLabel ? (
                    <View style={styles.levelChip}>
                      <Text style={styles.levelChipText}>
                        {t('placementLevelBadge').replace('{level}', activeLevelLabel)}
                      </Text>
                    </View>
                  ) : null;
                })()}
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                activeOpacity={0.75}
                hitSlop={8}
              >
                <X size={18} color="#181615" strokeWidth={2.2} />
              </TouchableOpacity>
            </View>

            {/* اشتراک: کارت مشکیِ Editorial Luxury هم‌سبک بنر مربی */}
            <TouchableOpacity
              style={[styles.subDarkCard, rtl && styles.rowReverse]}
              activeOpacity={0.88}
              onPress={() => go('Paywall')}
            >
              <View
                style={[
                  styles.subIconWrap,
                  subscription?.active && { backgroundColor: 'rgba(14, 124, 91, 0.22)' },
                ]}
              >
                <Crown color={subscription?.active ? '#34D399' : '#FF4D15'} size={20} strokeWidth={2.2} />
              </View>
              <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text style={[styles.subDarkTitle, ta]}>
                  {subscription?.active ? t('subscriptionActive') : t('subscriptionBuy')}
                </Text>
                <Text style={[styles.subDarkSub, ta]} numberOfLines={1}>
                  {subscription?.active
                    ? t('subscriptionUntil').replace('{date}', formatSubscriptionEnd(subscription, language))
                    : t('subscriptionBuySub')}
                </Text>
              </View>
              <View style={styles.subChevronPill}>
                {rtl ? <ChevronLeft color="#FFFFFF" size={14} /> : <ChevronRight color="#FFFFFF" size={14} />}
              </View>
            </TouchableOpacity>

            {/* My Points card */}
            <TouchableOpacity
              style={[styles.pointsCard, rtl && styles.rowReverse]}
              activeOpacity={0.85}
              onPress={() => go('MySubmissions')}
            >
              <View style={styles.pointsIconWrap}>
                <Coins color="#D97706" size={20} strokeWidth={2.2} />
              </View>
              <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
                <Text style={[styles.pointsValue, ta]}>
                  {points} · {t('myPoints')}
                </Text>
                <Text style={[styles.pointsSub, ta]} numberOfLines={1}>
                  {points > 0 ? t('myPointsSub') : t('myPointsEarnHint')}
                </Text>
              </View>
              {rtl ? <ChevronLeft color="#A39D96" size={16} /> : <ChevronRight color="#A39D96" size={16} />}
            </TouchableOpacity>

            {/* مسیر اصلی یادگیری */}
            <Text style={[styles.groupTitle, ta]}>{t('drawerGroupLearn')}</Text>
            <View style={styles.sectionCard}>
              <TouchableOpacity
                style={[styles.row, styles.rowFirst, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('PathHome', { level: myLevel?.scene_level || 'starter' })}
              >
                <View style={[styles.rowIconWrap, { backgroundColor: '#FFF0EB' }]}>
                  <Compass color="#FF4D15" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>
                  {rtl ? 'مسیر آموزشی من' : 'My Learning Path'}
                </Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('Scenes')}
              >
                <View style={styles.neutralIconWrap}>
                  <BookOpen color="#181615" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>
                  {rtl ? 'همه صحنه‌ها' : 'All Scenes'}
                </Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('CurriculumMap')}
              >
                <View style={styles.neutralIconWrap}>
                  <MapIcon color="#181615" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>
                  {rtl ? 'نقشه مسیر صحنه‌ها' : 'Scene Roadmap'}
                </Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('GoalMap', { openedAt: Date.now() })}
              >
                <View style={[styles.rowIconWrap, { backgroundColor: '#FFF0EB' }]}>
                  <MapIcon color="#FF4D15" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>{t('goalMapDrawer')}</Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('LanguageLab')}
              >
                <View style={[styles.rowIconWrap, { backgroundColor: '#E9F7F1' }]}>
                  <Sparkles color="#0E7C5B" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>{t('languageLabDrawer')}</Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('ActiveRecall', { openedAt: Date.now() })}
              >
                <View style={styles.neutralIconWrap}>
                  <Zap color="#181615" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>{t('activeRecallTitle')}</Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('Leitner')}
              >
                <View style={styles.neutralIconWrap}>
                  <Layers color="#181615" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>
                  {rtl ? 'جعبه لایتنر' : 'Leitner Box'}
                </Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('FourThousandWords')}
              >
                <View style={styles.neutralIconWrap}>
                  <BookMarked color="#181615" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>
                  {rtl ? 'آموزش ۴۰۰۰ کلمه' : '4000 Essential Words'}
                </Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              {available.podcasts && (
                <>
                  <View style={styles.rowDivider} />
                  <TouchableOpacity
                    style={[styles.row, rtl && styles.rowReverse]}
                    activeOpacity={0.7}
                    onPress={() => go('PodcastList')}
                  >
                    <View style={styles.neutralIconWrap}>
                      <Headphones color="#181615" size={18} />
                    </View>
                    <Text style={[styles.rowText, styles.flex1, ta]}>{t('podcastTitle')}</Text>
                    {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
                  </TouchableOpacity>
                </>
              )}

              {onOpenPlacementTest && (
                <>
                  <View style={styles.rowDivider} />
                  <TouchableOpacity
                    style={[styles.row, styles.rowLast, rtl && styles.rowReverse]}
                    activeOpacity={0.7}
                    onPress={() => {
                      onClose();
                      onOpenPlacementTest();
                    }}
                  >
                    <View style={styles.neutralIconWrap}>
                      <Mic color="#181615" size={18} />
                    </View>
                    <Text style={[styles.rowText, styles.flex1, ta]}>{t('placementDrawerTitle')}</Text>
                    {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* آکاردئون کتابخانه و تمرین‌های بیشتر */}
            <View style={[styles.sectionCard, { marginTop: 12 }]}>
              <TouchableOpacity
                style={[styles.row, styles.rowFirst, !libraryExpanded && styles.rowLast, rtl && styles.rowReverse]}
                activeOpacity={0.75}
                onPress={() => setLibraryExpanded((v) => !v)}
              >
                <View style={styles.neutralIconWrap}>
                  <LayoutGrid color="#181615" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta, { fontFamily: FONT_FAMILY.bold }]}>
                  {rtl ? 'کتابخانه و ابزارهای بیشتر' : 'Library & More Tools'}
                </Text>
                {libraryExpanded ? (
                  <ChevronUp color="#6B6560" size={18} />
                ) : (
                  <ChevronDown color="#6B6560" size={18} />
                )}
              </TouchableOpacity>

              {libraryExpanded && (
                <>
                  <View style={styles.rowDivider} />
                  <TouchableOpacity
                    style={[styles.row, rtl && styles.rowReverse]}
                    activeOpacity={0.7}
                    onPress={() => go('LanguageHabit')}
                  >
                    <View style={styles.neutralIconWrap}>
                      <Target color="#66605B" size={18} />
                    </View>
                    <Text style={[styles.rowText, styles.flex1, ta]}>{t('habitRealSituations')}</Text>
                    {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
                  </TouchableOpacity>

                  {available.course && (
                    <>
                      <View style={styles.rowDivider} />
                      <TouchableOpacity
                        style={[styles.row, rtl && styles.rowReverse]}
                        activeOpacity={0.7}
                        onPress={() => go('CourseHome')}
                      >
                        <View style={styles.neutralIconWrap}>
                          <Sprout color="#66605B" size={18} />
                        </View>
                        <Text style={[styles.rowText, styles.flex1, ta]}>{t('courseTitle')}</Text>
                        {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
                      </TouchableOpacity>
                    </>
                  )}

                  {available.videoClips && (
                    <>
                      <View style={styles.rowDivider} />
                      <TouchableOpacity
                        style={[styles.row, rtl && styles.rowReverse]}
                        activeOpacity={0.7}
                        onPress={() => go('VideoClipList')}
                      >
                        <View style={styles.neutralIconWrap}>
                          <Clapperboard color="#66605B" size={18} />
                        </View>
                        <Text style={[styles.rowText, styles.flex1, ta]}>{t('videoClipsTitle')}</Text>
                        {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
                      </TouchableOpacity>
                    </>
                  )}

                  <View style={styles.rowDivider} />
                  <TouchableOpacity
                    style={[styles.row, rtl && styles.rowReverse]}
                    activeOpacity={0.7}
                    onPress={() => go('StoryList')}
                  >
                    <View style={styles.neutralIconWrap}>
                      <BookOpen color="#66605B" size={18} />
                    </View>
                    <Text style={[styles.rowText, styles.flex1, ta]}>{t('storyTitle')}</Text>
                    {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
                  </TouchableOpacity>

                  <View style={styles.rowDivider} />
                  <TouchableOpacity
                    style={[styles.row, styles.rowLast, rtl && styles.rowReverse]}
                    activeOpacity={0.7}
                    onPress={() => go('SongList')}
                  >
                    <View style={styles.neutralIconWrap}>
                      <Music color="#66605B" size={18} />
                    </View>
                    <Text style={[styles.rowText, styles.flex1, ta]}>{t('songTitle')}</Text>
                    {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* سطح من و هدف یادگیری */}
            <Text style={[styles.groupTitle, ta]}>{rtl ? 'شخصی‌سازی مسیر' : 'Personalization'}</Text>
            <View style={styles.sectionCard}>
              {myLevel && (
                <>
                  <View style={styles.goalSectionWrap}>
                    <TouchableOpacity
                      style={[styles.streakReminderRow, rtl && styles.rowReverse]}
                      activeOpacity={0.75}
                      onPress={() => setLevelExpanded((v) => !v)}
                    >
                      <View style={[styles.rowIconWrap, { backgroundColor: '#FFF0EB' }]}>
                        <GraduationCap color="#FF4D15" size={18} />
                      </View>
                      <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
                        <Text style={[styles.rowText, ta]}>{t('myLevelTitle')}</Text>
                        <Text style={[styles.streakReminderSub, ta]}>
                          {myLevel.scene_level
                            ? t(SCENE_LEVELS.find((l) => l.id === myLevel.scene_level)?.labelKey || 'levelBeginner')
                            : t('myLevelAll')}
                        </Text>
                      </View>
                      {levelExpanded ? (
                        <ChevronUp color="#6B6560" size={18} />
                      ) : (
                        <ChevronDown color="#6B6560" size={18} />
                      )}
                    </TouchableOpacity>
                    {levelExpanded && (
                      <View style={styles.expandedChoicesWrap}>
                        <View style={[styles.choiceGrid, rtl && styles.rowReverse]}>
                          {SCENE_LEVELS.map((opt) => {
                            const active = myLevel.scene_level === opt.id;
                            return (
                              <TouchableOpacity
                                key={opt.id}
                                style={[
                                  styles.choiceTile,
                                  rtl && styles.rowReverse,
                                  active && styles.choiceTileLevelActive,
                                ]}
                                activeOpacity={0.75}
                                disabled={savingLevel}
                                onPress={() => changeLevel(opt.id)}
                              >
                                <Text
                                  style={[
                                    styles.choiceTileText,
                                    ta,
                                    active && styles.choiceTileTextLevelActive,
                                  ]}
                                  numberOfLines={1}
                                >
                                  {t(opt.labelKey)}
                                </Text>
                                {active && <Check color="#FF4D15" size={14} />}
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                        {myLevel.source === 'manual' && myLevel.test_scene_level ? (
                          <TouchableOpacity disabled={savingLevel} onPress={() => changeLevel('')} hitSlop={8}>
                            <Text style={[styles.levelResetLink, ta]}>{t('myLevelResetToTest')}</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    )}
                  </View>
                  <View style={styles.rowDivider} />
                </>
              )}

              <View style={styles.goalSectionWrap}>
                <TouchableOpacity
                  style={[styles.streakReminderRow, rtl && styles.rowReverse]}
                  activeOpacity={0.75}
                  onPress={() => setGoalExpanded((v) => !v)}
                >
                  <View style={[styles.rowIconWrap, { backgroundColor: '#E9F7F1' }]}>
                    <Compass color="#0E7C5B" size={18} />
                  </View>
                  <View style={[styles.flex1, rtl ? styles.alignEnd : styles.alignStart]}>
                    <Text style={[styles.rowText, ta]}>{t('learningGoalTitle')}</Text>
                    <Text style={[styles.streakReminderSub, ta]}>
                      {learningGoal === 'Migration'
                        ? t('learningGoalMigration')
                        : learningGoal === 'Travel'
                        ? t('learningGoalTravel')
                        : learningGoal === 'Work'
                        ? t('learningGoalWork')
                        : learningGoal === 'Daily Life'
                        ? t('learningGoalDailyLife')
                        : learningGoal === 'Study'
                        ? t('learningGoalStudy')
                        : t('learningGoalNone')}
                    </Text>
                  </View>
                  {goalExpanded ? (
                    <ChevronUp color="#6B6560" size={18} />
                  ) : (
                    <ChevronDown color="#6B6560" size={18} />
                  )}
                </TouchableOpacity>
                {goalExpanded && (
                  <View style={styles.expandedChoicesWrap}>
                    <View style={[styles.choiceGrid, rtl && styles.rowReverse]}>
                      {(
                        [
                          { id: '', label: t('learningGoalNone') },
                          { id: 'Migration', label: t('learningGoalMigration') },
                          { id: 'Travel', label: t('learningGoalTravel') },
                          { id: 'Work', label: t('learningGoalWork') },
                          { id: 'Daily Life', label: t('learningGoalDailyLife') },
                          { id: 'Study', label: t('learningGoalStudy') },
                        ] as { id: LearningGoal; label: string }[]
                      ).map((opt) => {
                        const active = learningGoal === opt.id;
                        return (
                          <TouchableOpacity
                            key={opt.id}
                            style={[
                              styles.choiceTile,
                              rtl && styles.rowReverse,
                              active && styles.choiceTileGoalActive,
                            ]}
                            activeOpacity={0.75}
                            onPress={() => setLearningGoal(opt.id)}
                          >
                            <Text
                              style={[
                                styles.choiceTileText,
                                ta,
                                active && styles.choiceTileTextGoalActive,
                              ]}
                              numberOfLines={1}
                            >
                              {opt.label}
                            </Text>
                            {active && <Check color="#0E7C5B" size={14} />}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* پشتیبانی و ارتباط */}
            <Text style={[styles.groupTitle, ta]}>{t('drawerGroupSupport')}</Text>
            <View style={styles.sectionCard}>
              <TouchableOpacity
                style={[styles.row, styles.rowFirst, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('SubmitScene')}
              >
                <View style={styles.neutralIconWrap}>
                  <PlusCircle color="#66605B" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>{t('submitSceneTitle')}</Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('ContactUs')}
              >
                <View style={styles.neutralIconWrap}>
                  <Mail color="#66605B" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>{t('habitContactUs')}</Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>

              <View style={styles.rowDivider} />

              <TouchableOpacity
                style={[styles.row, styles.rowLast, rtl && styles.rowReverse]}
                activeOpacity={0.7}
                onPress={() => go('HelpFaq')}
              >
                <View style={[styles.rowIconWrap, { backgroundColor: '#FFF0EB' }]}>
                  <HelpCircle color="#FF4D15" size={18} />
                </View>
                <Text style={[styles.rowText, styles.flex1, ta]}>{t('helpFaq')}</Text>
                {rtl ? <ChevronLeft color="#A39D96" size={15} /> : <ChevronRight color="#A39D96" size={15} />}
              </TouchableOpacity>
            </View>

            {/* خروج از حساب */}
            <TouchableOpacity
              style={[styles.logoutCard, rtl && styles.rowReverse]}
              activeOpacity={0.75}
              onPress={() => setLogoutModalVisible(true)}
            >
              <View style={[styles.rowIconWrap, { backgroundColor: '#FEE2E2' }]}>
                <LogOut color="#DC2626" size={17} />
              </View>
              <Text style={[styles.rowText, styles.logoutText, styles.flex1, ta]}>{t('logout')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>

      <ConfirmModal
        visible={logoutModalVisible}
        icon={<LogOut color={COLORS.white} size={26} />}
        color="#EF4444"
        title={t('logout')}
        body={rtl ? 'آیا از خروج از حساب کاربری اطمینان دارید؟' : 'Are you sure you want to log out of your account?'}
        confirmLabel={t('logout')}
        cancelLabel={t('cancel')}
        onConfirm={() => {
          setLogoutModalVisible(false);
          onClose();
          logout();
        }}
        onCancel={() => setLogoutModalVisible(false)}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  textLeft: { textAlign: 'left' },
  alignEnd: { alignItems: 'flex-end' },
  alignStart: { alignItems: 'flex-start' },
  flex1: { flex: 1 },
  logoutText: { color: '#DC2626' },
  overlay: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(24, 22, 21, 0.42)',
  },
  drawer: {
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#F9F7F4',
  },
  drawerScroll: {
    flex: 1,
  },
  drawerScrollContent: {
    paddingTop: 52,
    paddingHorizontal: SPACING.m,
    paddingBottom: SPACING.l + 32,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 12,
    marginBottom: 12,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F2EC',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF0EB',
    borderWidth: 1.5,
    borderColor: '#FFCCBC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    flexShrink: 1,
  },
  levelChip: {
    backgroundColor: '#E9F7F1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 4,
  },
  levelChipText: {
    color: '#0E7C5B',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
  },
  subDarkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#181615',
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#181615',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  subIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 77, 21, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subDarkTitle: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
  },
  subDarkSub: {
    color: '#B5AFA8',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    marginTop: 2,
  },
  subChevronPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 12,
    marginBottom: 14,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  pointsIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFF4DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointsValue: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
  },
  pointsSub: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    marginTop: 2,
  },
  groupTitle: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 12,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F4F0EA',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
  },
  rowFirst: {
    paddingTop: 12,
  },
  rowLast: {
    paddingBottom: 12,
  },
  rowText: {
    color: '#181615',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13.5,
  },
  rowIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  neutralIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#F5F2EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakReminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  streakReminderSub: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    marginTop: 2,
  },
  goalSectionWrap: {
    paddingVertical: 2,
  },
  expandedChoicesWrap: {
    paddingBottom: 12,
  },
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 14,
  },
  levelResetLink: {
    color: '#FF4D15',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    marginTop: 10,
  },
  choiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  choiceTile: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EFECE6',
    backgroundColor: '#F9F7F4',
  },
  choiceTileLevelActive: {
    borderColor: '#FF4D15',
    backgroundColor: '#FFF0EB',
  },
  choiceTileGoalActive: {
    borderColor: '#0E7C5B',
    backgroundColor: '#E9F7F1',
  },
  choiceTileText: {
    flex: 1,
    color: '#66605B',
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12.5,
  },
  choiceTileTextLevelActive: {
    color: '#FF4D15',
    fontFamily: FONT_FAMILY.semiBold,
  },
  choiceTileTextGoalActive: {
    color: '#0E7C5B',
    fontFamily: FONT_FAMILY.semiBold,
  },
});
