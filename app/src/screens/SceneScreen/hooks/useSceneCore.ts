import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useScenes, sceneKeys } from '../../../data/ScenesContext';
import { useLanguage } from '../../../data/i18n';
import { useToast } from '../../../data/ToastContext';
import { usePracticeSettings } from '../../../data/PracticeSettingsContext';
import { useAuth } from '../../../data/AuthContext';
import { recordDialogueProgress } from '../../../api/progress';
import type { JumpInAudioHandlers } from '../SceneJumpInCard';
import type { DrillAudioHandlers } from '../shadowing/PatternDrillModal';
import type { LessonAudioHandlers } from '../SpeakingLessonView';
import {
  KEY_SHADOWING_LINES_COUNT,
  selectKeyShadowingLines,
} from '../shadowing/selectKeyLines';
import { playbackReducer, initialPlaybackState } from '../playbackReducer';
import { useSceneLoader } from './useSceneLoader';
import { useSceneExtras } from './useSceneExtras';
import { useSubAudioChannel } from './useSubAudioChannel';
import { useHeroLayout } from './useHeroLayout';
import { usePracticeState } from './usePracticeState';
import { selectPlayback, usePracticeDerived } from './usePracticeDerived';
import { useShadowPrompt } from './useShadowPrompt';
import { useGuideState } from './useGuideState';
import { useGuestSceneLock } from './useGuestSceneLock';
import { useSpeedLadder } from './useSpeedLadder';

/** state و داده‌ی پایه‌ی صفحه‌ی صحنه؛ هندلرها در useSceneController ساخته می‌شوند. */
export function useSceneCore() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { scenarioId, autoStartShadowing } = route.params || {};
  const { getScene, scenes } = useScenes();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  // ثبت یک جمله‌ی کامل‌شده. اگر صحنه را تمام کند کش صحنه‌ها بی‌اعتبار می‌شود
  // تا تیکِ صحنه در خانه تازه شود. شکستش عمداً بی‌صداست.
  const progressMutation = useMutation({
    mutationFn: recordDialogueProgress,
    onSuccess: (res) => {
      if (res?.is_completed) {
        queryClient.invalidateQueries({ queryKey: sceneKeys.all });
      }
    },
    onError: (err) => console.warn('[SceneScreen] failed to record scene progress:', err),
  });
  const { language, t } = useLanguage();
  const rtl = language === 'fa';
  const toast = useToast();
  const settings = usePracticeSettings();
  const { user, isGuest, openAuthModal } = useAuth();
  const [lessonCompleteVisible, setLessonCompleteVisible] = useState(false);

  const [inScene, setInScene] = useState(false); // false = Intro overview, true = Active player
  const [speakLessonMode, setSpeakLessonMode] = useState(false);
  const autoStartedRef = useRef(false);
  // ورود به صحنه همیشه مستقیم وارد جریان شادویینگ می‌شود (نه صفحه‌ی درس جداگانه).
  useEffect(() => {
    setInScene(false);
    setSpeakLessonMode(false);
    autoStartedRef.current = false;
  }, [route.params]);
  const [showAllDialogues, setShowAllDialogues] = useState(false);
  const [activePartIndex, setActivePartIndex] = useState<number | null>(null);
  useEffect(() => {
    setActivePartIndex(null);
  }, [scenarioId]);

  const loader = useSceneLoader(scenarioId, getScene);
  const { scenario, sceneHotspots, allDialogueItems } = loader;
  const extras = useSceneExtras(user?.id, lessonCompleteVisible, scenarioId, scenario);

  // ماشین حالتِ پخش و مرحله؛ جزئیاتِ چرایی در playbackReducer.ts.
  const [pb, dispatch] = useReducer(playbackReducer, initialPlaybackState);
  const playback = selectPlayback(pb);

  // فاز ۱ (اکسپلور): تمام دیالوگ‌های صحنه؛ فاز ۲ (شادویینگ): ۳ جمله‌ی کلیدی و ثابت از کل صحنه.
  const dialogueItems = useMemo(() => {
    if (playback.isShadowingMode) {
      return selectKeyShadowingLines(
        allDialogueItems,
        KEY_SHADOWING_LINES_COUNT,
        scenario?.grammarNote
      );
    }
    let base = allDialogueItems;
    if (activePartIndex !== null && sceneHotspots.length > 1 && sceneHotspots[activePartIndex]) {
      const hsId = sceneHotspots[activePartIndex].id;
      const partLines = allDialogueItems.filter((d) => d.hotspotId === hsId);
      if (partLines.length > 0) base = partLines;
    }
    return base;
  }, [allDialogueItems, sceneHotspots, activePartIndex, playback.isShadowingMode, scenario?.grammarNote]);

  const [jumpInOpen, setJumpInOpen] = useState(false);
  const [patternDrillOpen, setPatternDrillOpen] = useState(false);
  const speak = useSubAudioChannel<LessonAudioHandlers>();
  const jumpIn = useSubAudioChannel<JumpInAudioHandlers>();
  const drill = useSubAudioChannel<DrillAudioHandlers>();
  const qaAudio = useSubAudioChannel<{ onFallbackTts: () => void }>();

  const hero = useHeroLayout(scenario, scenes, scenarioId);
  const ps = usePracticeState();
  const derived = usePracticeDerived({
    ...playback,
    dialogueItems,
    evaluations: ps.evaluations,
    evalStates: ps.evalStates,
    evalErrors: ps.evalErrors,
    recordings: ps.recordings,
    repeatsPerStep: settings.repeatsPerStep,
  });
  const prompt = useShadowPrompt(dispatch);
  const guide = useGuideState(prompt);
  const requireAuthForSecondScene = useGuestSceneLock({ isGuest, scenarioId, language, toast, openAuthModal });
  const speed = useSpeedLadder({
    shadowPromptState: prompt.shadowPromptState,
    repeatCount: playback.repeatCount,
    flowMode: settings.flowMode,
    activeStepIndex: playback.activeStepIndex,
  });

  return {
    navigation,
    route,
    scenarioId,
    autoStartShadowing,
    scenes,
    queryClient,
    insets,
    progressMutation,
    language,
    rtl,
    t,
    toast,
    ...settings,
    lessonCompleteVisible,
    setLessonCompleteVisible,
    inScene,
    setInScene,
    speakLessonMode,
    setSpeakLessonMode,
    autoStartedRef,
    showAllDialogues,
    setShowAllDialogues,
    activePartIndex,
    setActivePartIndex,
    ...loader,
    ...extras,
    dispatch,
    ...playback,
    dialogueItems,
    jumpInOpen,
    setJumpInOpen,
    patternDrillOpen,
    setPatternDrillOpen,
    speak,
    jumpIn,
    drill,
    qaAudio,
    ...hero,
    ...ps,
    ...derived,
    ...prompt,
    ...guide,
    requireAuthForSecondScene,
    ...speed,
  };
}

export type SceneCore = ReturnType<typeof useSceneCore>;

