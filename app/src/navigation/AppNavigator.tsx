import React from 'react';
import { useRoute } from '@react-navigation/native';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  createBottomTabNavigator,
  BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { AudioLines, BarChart2, CircleUserRound, Compass, Headphones, House, Layers, Settings } from 'lucide-react-native';
import { FONT_FAMILY } from '../theme/typography';
import { AnimatedTabBar } from './AnimatedTabBar';
import { HomeScreen } from '../screens/Home';
import {
  ProgressScreen,
  ScenesScreen,
} from '../screens/Placeholders';
import { ProfileTabScreen } from '../screens/ProfileTab/ProfileTabScreen';
import { ReviewHubScreen } from '../screens/ReviewHub/ReviewHubScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { LeitnerScreen } from '../screens/LeitnerScreen';
import { SceneScreen } from '../screens/SceneScreen';
import { SubmitSceneScreen } from '../screens/SubmitSceneScreen';
import { MySubmissionsScreen } from '../screens/MySubmissionsScreen';
import { MyRecordingsScreen } from '../screens/MyRecordingsScreen';
import { LanguageHabitScreen } from '../screens/LanguageHabit/LanguageHabitScreen';
import { HabitMissionPracticeScreen } from '../screens/LanguageHabit/HabitMissionPracticeScreen';
import { HabitMissionResultScreen } from '../screens/LanguageHabit/HabitMissionResultScreen';
import { VerbDetailScreen } from '../screens/Verbs/VerbDetailScreen';
import { VerbQuizScreen } from '../screens/Verbs/VerbQuizScreen';
import { GoalPlanScreen } from '../screens/GoalPlan/GoalPlanScreen';
import { GoalMapScreen } from '../screens/GoalPlan/GoalMapScreen';
import { VerbSpeakScreen } from '../screens/Verbs/VerbSpeakScreen';
import { TopicSuggestionScreen } from '../screens/TopicSuggestion/TopicSuggestionScreen';
import { ContactUsScreen } from '../screens/ContactUs/ContactUsScreen';
import { ProfileEditScreen } from '../screens/ProfileEdit/ProfileEditScreen';
import { HelpFaqScreen } from '../screens/HelpFaq/HelpFaqScreen';
import { CurriculumMapScreen } from '../screens/CurriculumMap/CurriculumMapScreen';
import { ProgressCheckScreen } from '../screens/ProgressCheck/ProgressCheckScreen';
import { QuizScreen } from '../screens/Quiz/QuizScreen';
import { ActiveRecallScreen } from '../screens/ActiveRecall/ActiveRecallScreen';
import { LanguageLabScreen } from '../screens/LanguageLab/LanguageLabScreen';
import { CustomSceneScreen } from '../screens/CustomScene/CustomSceneScreen';
import { PaywallScreen } from '../screens/Paywall/PaywallScreen';
import { TokenTopupScreen } from '../screens/TokenTopup/TokenTopupScreen';
import { AIConversationScreen } from '../screens/AIConversation';
import { RoleplayListScreen } from '../screens/Roleplay/RoleplayListScreen';
import { FreeSpeechScreen } from '../screens/FreeSpeech';
import { TopicListScreen } from '../screens/TopicSpeaking/TopicListScreen';
import { TopicSpeakingScreen } from '../screens/TopicSpeaking/TopicSpeakingScreen';
import { VideoClipListScreen } from '../screens/VideoClips/VideoClipListScreen';
import { VideoClipScreen } from '../screens/VideoClips/VideoClipScreen';
import { VideoDiaryAlbumScreen } from '../screens/VideoDiary/VideoDiaryAlbumScreen';
import { VideoDiaryRecordScreen } from '../screens/VideoDiary/VideoDiaryRecordScreen';
import { WritingListScreen } from '../screens/Writing/WritingListScreen';
import { WritingScreen } from '../screens/Writing/WritingScreen';
import { CourseHomeScreen } from '../screens/Course/CourseHomeScreen';
import { CourseLessonScreen } from '../screens/Course/CourseLessonScreen';
import { PathHomeScreen } from '../screens/Path/PathHomeScreen';
import { PathWeakLinesScreen } from '../screens/Path/PathWeakLinesScreen';
import { PathCheckpointScreen } from '../screens/Path/PathCheckpointScreen';
import { PathDictationScreen } from '../screens/Path/PathDictationScreen';
import { PathSelfIntroScreen } from '../screens/Path/PathSelfIntroScreen';
import { PodcastListScreen } from '../screens/Podcast/PodcastListScreen';
import { StoryListScreen } from '../screens/Story/StoryListScreen';
import { InterviewListScreen } from '../screens/Interview/InterviewListScreen';
import { InterviewSessionScreen } from '../screens/Interview/InterviewSessionScreen';
import { SpecialtyHubScreen } from '../screens/Specialty/SpecialtyHubScreen';
import { SpecialtyFieldScreen } from '../screens/Specialty/SpecialtyFieldScreen';
import { StoryScreen } from '../screens/Story/StoryScreen';
import { SongListScreen } from '../screens/Song/SongListScreen';
import { SongScreen } from '../screens/Song/SongScreen';
import { SongTakesScreen } from '../screens/Song/SongTakesScreen';
import { PodcastDictationScreen } from '../screens/Podcast/PodcastDictationScreen';
import { DictationListScreen } from '../screens/Podcast/DictationListScreen';
import { PodcastScreen } from '../screens/Podcast/PodcastScreen';
import { PodcastSeriesDetailScreen } from '../screens/Podcast/PodcastSeriesDetailScreen';
import { PodcastMyVersionScreen } from '../screens/Podcast/PodcastMyVersionScreen';
import { ToastDemoScreen } from '../screens/ToastDemoScreen';
import { RealtimePoCScreen } from '../screens/RealtimePoC';
import { FourThousandWordsScreen } from '../screens/FourThousandWords/FourThousandWordsScreen';
import { useLanguage } from '../data/i18n';

const Tab = createBottomTabNavigator();

/**
 * تب‌ها بعد از ترک صفحه unmount نمی‌شوند و navigate دوباره فقط params را عوض
 * می‌کند؛ برای صفحه‌های تمرینیِ تک‌موضوعی (موضوع/کلیپ/درس/پادکست) این یعنی
 * نتیجه‌ی موضوع قبلی روی موضوع تازه می‌ماند. هر بار باز شدن (openedAt در params)
 * یک نمونه‌ی تازه‌ی صفحه می‌سازد.
 */
function freshPerOpen<P extends object>(Screen: React.ComponentType<P>): React.FC<P> {
  const Fresh: React.FC<P> = (props) => {
    const route = useRoute<any>();
    return <Screen key={String(route.params?.openedAt ?? '')} {...props} />;
  };
  return Fresh;
}

const FreshTopicSpeaking = freshPerOpen(TopicSpeakingScreen);
// «دوباره تمرین کن» در نقش‌آفرینی همین صفحه را با openedAt تازه باز می‌کند.
const FreshAIConversation = freshPerOpen(AIConversationScreen);
const FreshVideoClip = freshPerOpen(VideoClipScreen);
const FreshVideoDiaryAlbum = freshPerOpen(VideoDiaryAlbumScreen);
const FreshVideoDiaryRecord = freshPerOpen(VideoDiaryRecordScreen);
const FreshWriting = freshPerOpen(WritingScreen);
const FreshCourseLesson = freshPerOpen(CourseLessonScreen);
const FreshPathWeakLines = freshPerOpen(PathWeakLinesScreen);
const FreshPathCheckpoint = freshPerOpen(PathCheckpointScreen);
const FreshPathDictation = freshPerOpen(PathDictationScreen);
const FreshPathSelfIntro = freshPerOpen(PathSelfIntroScreen);
const FreshPodcast = freshPerOpen(PodcastScreen);
const FreshStory = freshPerOpen(StoryScreen);
const FreshSong = freshPerOpen(SongScreen);
const FreshInterviewSession = freshPerOpen(InterviewSessionScreen);
const FreshSpecialtyField = freshPerOpen(SpecialtyFieldScreen);
const FreshPodcastSeriesDetail = freshPerOpen(PodcastSeriesDetailScreen);
const FreshPodcastMyVersion = freshPerOpen(PodcastMyVersionScreen);
const FreshPodcastDictation = freshPerOpen(PodcastDictationScreen);
const FreshGoalMap = freshPerOpen(GoalMapScreen);
const FreshActiveRecall = freshPerOpen(ActiveRecallScreen);
const FreshLanguageLab = freshPerOpen(LanguageLabScreen);
const FreshCustomScene = freshPerOpen(CustomSceneScreen);
const FreshFourThousandWords = freshPerOpen(FourThousandWordsScreen);

// روت‌های جزئیات که تب‌بار پایین باید در آن‌ها مخفی شود
const HIDDEN_TAB_BAR_ROUTES = [
  'Leitner',
  'FourThousandWords',
  'CustomScene',
  'ActiveRecall',
  'LanguageLab',
  'Shadowing',
  'SubmitScene',
  'MySubmissions',
  'MyRecordings',
  'LanguageHabit',
  'HabitMissionPractice',
  'HabitMissionResult',
  'VerbDetail',
  'VerbQuiz',
  'GoalPlan',
  'GoalMap',
  'VerbSpeak',
  'TopicSuggestion',
  'ContactUs',
  'HelpFaq',
  'CurriculumMap',
  'ProgressCheck',
  'SceneQuiz',
  'AIConversation',
  'RoleplayList',
  'FreeSpeech',
  'TopicList',
  'TopicSpeaking',
  'VideoClipList',
  'VideoClip',
  'VideoDiaryAlbum',
  'VideoDiaryRecord',
  'WritingList',
  'Writing',
  'CourseHome',
  'CourseLesson',
  'PathDictation',
  'PathSelfIntro',
  'PathWeakLines',
  'PathCheckpoint',
  'StoryList',
  'SongList',
  'SongTakes',
  'PodcastDictation',
  'DictationList',
  'InterviewList',
  'InterviewSession',
  'SpecialtyHub',
  'SpecialtyField',
  'Story',
  'Song',
  'Podcast',
  'PodcastSeriesDetail',
  'PodcastMyVersion',
  'Paywall',
  'TokenTopup',
  'ToastDemo',
  'RealtimePoC',
];

// هر تب رنگ خودش را دارد؛ وقتی انتخاب می‌شود، آیکون و پس‌زمینه‌ی کم‌رنگش به
// همین رنگ درمی‌آیند (خانه همان بنفشِ اصلی اپ است).
const TAB_META: Record<string, { Icon: any; color: string }> = {
  Settings: { Icon: Settings, color: '#FF4D15' },
  PodcastList: { Icon: Headphones, color: '#FF4D15' },
  Progress: { Icon: BarChart2, color: '#FF4D15' },
  Home: { Icon: House, color: '#FF4D15' },
  PathHome: { Icon: Compass, color: '#FF4D15' },
  ReviewHub: { Icon: Layers, color: '#FF4D15' },
  Scenes: { Icon: AudioLines, color: '#FF4D15' },
  Profile: { Icon: CircleUserRound, color: '#FF4D15' },
};

/** یک تبِ مینیمال Editorial Luxury با خط نشانگر کورال زیر تب فعال */
const TabButton = ({
  routeName,
  label,
  isFocused,
  onPress,
}: {
  routeName: string;
  label: string;
  isFocused: boolean;
  onPress: () => void;
}) => {
  const { Icon } = TAB_META[routeName] || TAB_META.Home;
  const activeColor = '#FF4D15';
  const inactiveColor = '#6B6560';

  return (
    <TouchableOpacity onPress={onPress} style={styles.tabItem} activeOpacity={0.75}>
      <View style={styles.iconContainer}>
        <Icon
          color={isFocused ? activeColor : inactiveColor}
          size={21}
          strokeWidth={isFocused ? 2.4 : 1.85}
        />
      </View>
      <Text
        style={[
          styles.tabLabel,
          { color: isFocused ? activeColor : inactiveColor },
          isFocused && styles.activeLabel,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      <View style={[styles.activeBar, !isFocused && styles.activeBarHidden]} />
    </TouchableOpacity>
  );
};

/** دکمه‌ی دایره‌ای برجسته‌ی تب خانه در مرکز نوار پایین */
const HomeTabButton = ({ label, isFocused, onPress }: { label: string; isFocused: boolean; onPress: () => void }) => (
  <TouchableOpacity onPress={onPress} style={styles.homeTabItem} activeOpacity={0.85}>
    <View style={[styles.homeCircleWrap, isFocused ? styles.homeCircleActive : styles.homeCircleInactive]}>
      <House
        color={isFocused ? '#FFFFFF' : '#6B6560'}
        size={23}
        strokeWidth={isFocused ? 2.4 : 1.9}
      />
    </View>
    <Text
      style={[
        styles.homeTabLabel,
        { color: isFocused ? '#FF4D15' : '#6B6560' },
        isFocused && styles.activeLabel,
      ]}
      numberOfLines={1}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

const VISIBLE_TAB_ROUTES = ['Home', 'PathHome', 'ReviewHub', 'Profile'];

const CustomTabBar = ({ state, navigation }: BottomTabBarProps) => {
  const { language } = useLanguage();
  const rtl = language === 'fa';

  const currentRouteName = state.routes[state.index]?.name;
  if (HIDDEN_TAB_BAR_ROUTES.includes(currentRouteName)) {
    return null;
  }

  return (
    <View style={styles.tabBarWrapper}>
      <View style={[styles.tabBarContainer, rtl && styles.tabBarContainerRtl]}>
        {VISIBLE_TAB_ROUTES.map((routeName) => {
          const index = state.routes.findIndex((r) => r.name === routeName);
          if (index < 0) return null;
          const route = state.routes[index];
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          let labelText = '';
          switch (route.name) {
            case 'Home':
              labelText = rtl ? 'خانه' : 'Home';
              break;
            case 'PathHome':
              labelText = rtl ? 'مسیر' : 'Path';
              break;
            case 'ReviewHub':
              labelText = rtl ? 'مرور و واژگان' : 'Review';
              break;
            case 'Profile':
              labelText = rtl ? 'پروفایل' : 'Profile';
              break;
            default:
              labelText = route.name;
          }

          return (
            <TabButton
              key={route.key}
              routeName={route.name}
              label={labelText}
              isFocused={isFocused}
              onPress={onPress}
            />
          );
        })}
      </View>
    </View>
  );
};

export const AppNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      backBehavior="history"
      tabBar={(props) => <AnimatedTabBar {...props} hiddenRoutes={HIDDEN_TAB_BAR_ROUTES} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen name="PodcastList" component={PodcastListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="PathHome" component={PathHomeScreen} />
      <Tab.Screen name="ReviewHub" component={ReviewHubScreen} />
      <Tab.Screen name="Scenes" component={ScenesScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Profile" component={ProfileTabScreen} />
      <Tab.Screen
        name="Leitner"
        component={LeitnerScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="Shadowing"
        component={SceneScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="SubmitScene"
        component={SubmitSceneScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="MySubmissions"
        component={MySubmissionsScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="MyRecordings"
        component={MyRecordingsScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="LanguageHabit"
        component={LanguageHabitScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="HabitMissionPractice"
        component={HabitMissionPracticeScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="HabitMissionResult"
        component={HabitMissionResultScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen name="VerbDetail" component={VerbDetailScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="VerbQuiz" component={VerbQuizScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="GoalPlan" component={GoalPlanScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="GoalMap" component={FreshGoalMap} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="VerbSpeak" component={VerbSpeakScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="TopicList" component={TopicListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="TopicSpeaking" component={FreshTopicSpeaking} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="VideoClipList" component={VideoClipListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="VideoClip" component={FreshVideoClip} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="VideoDiaryAlbum" component={FreshVideoDiaryAlbum} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="VideoDiaryRecord" component={FreshVideoDiaryRecord} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="WritingList" component={WritingListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Writing" component={FreshWriting} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="CourseHome" component={CourseHomeScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="CourseLesson" component={FreshCourseLesson} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="PathWeakLines" component={FreshPathWeakLines} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="PathCheckpoint" component={FreshPathCheckpoint} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="PathDictation" component={FreshPathDictation} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="PathSelfIntro" component={FreshPathSelfIntro} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="StoryList" component={StoryListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Story" component={FreshStory} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="SongList" component={SongListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="RoleplayList" component={RoleplayListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Song" component={FreshSong} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="SongTakes" component={SongTakesScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="InterviewList" component={InterviewListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="InterviewSession" component={FreshInterviewSession} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="SpecialtyHub" component={SpecialtyHubScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="SpecialtyField" component={FreshSpecialtyField} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="Podcast" component={FreshPodcast} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="PodcastSeriesDetail" component={FreshPodcastSeriesDetail} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="PodcastMyVersion" component={FreshPodcastMyVersion} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="PodcastDictation" component={FreshPodcastDictation} options={{ tabBarButton: () => null }} />
      <Tab.Screen name="DictationList" component={DictationListScreen} options={{ tabBarButton: () => null }} />
      <Tab.Screen
        name="TopicSuggestion"
        component={TopicSuggestionScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="ContactUs"
        component={ContactUsScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="ProfileEdit"
        component={ProfileEditScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="HelpFaq"
        component={HelpFaqScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="CurriculumMap"
        component={CurriculumMapScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="ProgressCheck"
        component={ProgressCheckScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="SceneQuiz"
        component={QuizScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="ActiveRecall"
        component={FreshActiveRecall}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="LanguageLab"
        component={FreshLanguageLab}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="CustomScene"
        component={FreshCustomScene}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="AIConversation"
        component={FreshAIConversation}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="FreeSpeech"
        component={FreeSpeechScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="Paywall"
        component={PaywallScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="TokenTopup"
        component={TokenTopupScreen}
        options={{
          tabBarButton: () => null,
        }}
      />
      <Tab.Screen
        name="FourThousandWords"
        component={FreshFourThousandWords}
        options={{
          tabBarButton: () => null,
        }}
      />
      {/* ابزار فقط-توسعه؛ در بیلد ریلیز اصلاً مسیرش ثبت نمی‌شود. */}
      {__DEV__ && (
        <Tab.Screen
          name="ToastDemo"
          component={ToastDemoScreen}
          options={{
            tabBarButton: () => null,
          }}
        />
      )}
      {/* ابزار فقط-توسعه؛ در بیلد ریلیز اصلاً مسیرش ثبت نمی‌شود. */}
      {__DEV__ && (
        <Tab.Screen
          name="RealtimePoC"
          component={RealtimePoCScreen}
          options={{
            tabBarButton: () => null,
          }}
        />
      )}
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    left: 14,
    right: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBarContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 8,
    paddingVertical: 6,
    height: 66,
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    shadowColor: '#181615',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  tabBarContainerRtl: {
    flexDirection: 'row-reverse',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  iconContainer: {
    width: 40,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.medium,
    fontSize: 10.5,
    marginTop: 2,
  },
  activeLabel: {
    fontFamily: FONT_FAMILY.bold,
  },
  activeBar: {
    width: 18,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: '#FF4D15',
    marginTop: 3,
  },
  activeBarHidden: {
    opacity: 0,
  },
  homeTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
    height: '100%',
  },
  homeCircleWrap: {
    width: 54,
    height: 54,
    borderRadius: 27,
    marginTop: -24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#181615',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  homeCircleActive: {
    backgroundColor: '#FF4D15',
    shadowColor: '#FF4D15',
    shadowOpacity: 0.28,
  },
  homeCircleInactive: {
    backgroundColor: '#FAF7F2',
  },
  homeTabLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 10.5,
    marginTop: 2,
  },
});
