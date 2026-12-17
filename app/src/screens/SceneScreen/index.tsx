import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { BackHandler, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions, NativeModules } from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { SystemTts } = NativeModules;

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { AudioPlayer } from '../../components/AudioPlayer';
import { getVideoClipForScene, type VideoClipListItem } from '../../api/videoClips';
import { SceneJumpInCard, type JumpInAudioHandlers } from './SceneJumpInCard';
import { SessionResultScreen } from '../../components/SessionResultScreen';
import { StreakInfoModal } from '../../components/StreakInfoModal';
import { LessonCompleteModal } from '../../components/LessonCompleteModal';
import { expandScenarioToDialogueItems, type Scenario } from '../../data/scenarios';
import { useScenes, sceneKeys } from '../../data/ScenesContext';
import { useLanguage } from '../../data/i18n';
import { useToast } from '../../data/ToastContext';
import { usePracticeSettings } from '../../data/PracticeSettingsContext';
import { saveRecording, listRecordings } from '../../services/RecordingsService';
import { evaluateRecording, type EvaluationResult } from '../../api/shadowing';
import { isSceneLockedError, is4000WordsItem } from '../../api/scenes';
import { getUserStreak, recordDialogueProgress } from '../../api/progress';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../data/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { SceneIntroScreen } from './SceneIntroScreen';
import { SceneCameraHero } from './SceneCameraHero';
import { SceneExploreMode } from './SceneExploreMode';
import { ShadowingPracticePanel, PlayerControlsBar, VocalWarmUpModal, PracticeSettingsModal } from './shadowing';
import { ShadowingGuideModal } from './shadowing/ShadowingGuideModal';
import { FullSceneSelfCheckModal } from '../../components/FullSceneSelfCheckModal';
import { PatternDrillModal, type DrillAudioHandlers } from './shadowing/PatternDrillModal';
import { SpeakingLessonView, type LessonAudioHandlers } from './SpeakingLessonView';
import { DialogueSentenceContent } from './shadowing/DialogueSentenceContent';
import { STEP_ACCENT_COLOR, STEP_ACCENT_LIGHT_COLOR } from './shadowing/StepTabs';
import { playbackReducer, initialPlaybackState, isAutoStep as stepIsAuto } from './playbackReducer';
import { track } from '../../services/analytics';
import { getPodcasts } from '../../api/podcasts';
import { prefetchAudio, type PrefetchProgress } from '../../services/audio/audioCache';
import { markTodayChallengeCompleted } from '../CurriculumMap/ShadowingChallengeModal';

// AUTO_REPEAT_STEPS در playbackReducer تعریف شده تا خودِ reducer هم بداند
// کدام مرحله با تعویضِ مرحله باید پخش را شروع کند و کدام نه:
// فقط مرحله‌های ورودی (Listen و Shadow) دور خودکار دارند. این اجبار نیست —
// کاربر هر لحظه می‌تواند با تب یا دکمه‌ی «مرحله بعد» جلو برود. مرحله‌های ضبط و
// مقایسه همیشه با سرعت خودِ کاربر پیش می‌روند، چون آنجا کاربر تصمیم می‌گیرد کِی
// راضی شده — رفتار رایج اپ‌های شدوئینگ.

// تصویرهای صحنه landscape هستند؛ تا وقتی ابعاد واقعی تصویر لود نشده از این
// نسبت استفاده می‌شود تا فریم اول هم تقریباً درست باشد و تصویر نپرد.
const DEFAULT_SCENE_ASPECT = 16 / 9;

// مدت تقریبی یک جمله‌ی دیالوگ به ثانیه. مبنای سنجش روانی گفتار است: اگر کاربر
// خیلی کندتر یا تندتر از این بگوید نمره‌ی روانی پایین می‌آید. مقدار واقعی هر
// جمله در بک‌اند (`wait_duration`) هست و وقتی dialogue_id بفرستیم همان
// استفاده می‌شود؛ این فقط پشتیبان است.
const DEFAULT_LINE_SECONDS = 3;

/** ضبط کاربر برای یک جمله، همان‌طور که در حافظه‌ی این صفحه نگه داشته می‌شود. */
interface LineRecording {
  /** مسیر فایل روی دیسک (همان چیزی که در «ضبط‌های من» هم ذخیره شده). */
  filePath: string;
  mimeType?: string;
  /** مدت واقعی ضبط به ثانیه؛ ورودی نمره‌دهی روانی است. */
  duration: number;
}

/**
 * صفحه‌ی صحنه (Scene). این فایل فقط هماهنگ‌کننده‌ی state/داده است؛ بخش‌های
 * بصری هرکدام کامپوننت جدای خودشان را دارند:
 *  - SceneIntroScreen      → معرفی صحنه قبل از ورود
 *  - SceneCameraHero       → تصویر بالای صفحه + دوربین زوم/pan + هدر شناور
 *  - SceneExploreMode      → مرور هات‌اسپات‌ها قبل از شروع تمرین
 *  - ShadowingPracticePanel→ تمرین تعاملی ۴مرحله‌ای
 *  - SessionResultScreen   → نتیجه‌ی پایان جلسه (کامپوننت مجزای موجود)
 */
export const SceneScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { scenarioId, autoStartShadowing } = route.params || {};
  const { getScene, scenes } = useScenes();
  const queryClient = useQueryClient();

  /**
   * ثبت یک جمله‌ی کامل‌شده. وقتی این جمله صحنه را تمام کند، کش صحنه‌ها
   * بی‌اعتبار می‌شود تا تیکِ صحنه در لیست خانه خودش تازه شود — به‌جای اینکه
   * هرجا لازم شد یادمان باشد دستی reload صدا بزنیم.
   *
   * شکستش عمداً بی‌صداست: نباید نمره‌ای که کاربر همین حالا گرفته را خراب کند.
   */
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
  const toast = useToast();
  const {
    repeatsPerStep,
    setRepeatsPerStep,
    textDisplayMode,
    setTextDisplayMode,
    flowMode,
    setFlowMode,
    showProsodyGuide,
    setShowProsodyGuide,
    progressiveShadowing,
    setProgressiveShadowing,
  } = usePracticeSettings();
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);

  // هر بار که کاربر یک صحنه را باز می‌کند، حالت پیش‌فرض همیشه روی «سایه‌زنی هوشمند» قرار می‌گیرد
  useEffect(() => {
    setFlowMode('smart_flow');
  }, [setFlowMode]);

  const { user, isGuest, openAuthModal } = useAuth();
  const [guestSecondSceneLocked, setGuestSecondSceneLocked] = useState(false);
  const [streakCount, setStreakCount] = useState(0);
  const [streakFreezes, setStreakFreezes] = useState<number | undefined>(undefined);
  const [streakInfoVisible, setStreakInfoVisible] = useState(false);
  const [lessonCompleteVisible, setLessonCompleteVisible] = useState(false);
  // پادکستی که درباره‌ی همین صحنه ساخته شده؛ در پایان درس پیشنهاد می‌شود.
  const [scenePodcastId, setScenePodcastId] = useState<string | null>(null);
  useEffect(() => {
    if (!lessonCompleteVisible || !scenarioId) return;
    let active = true;
    getPodcasts()
      .then((list) => {
        const match = list.find((p) => p.scene_id && String(p.scene_id) === String(scenarioId));
        if (active) setScenePodcastId(match ? match.id : null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lessonCompleteVisible, scenarioId]);

  useFocusEffect(
    useCallback(() => {
      if (!user?.id) return;
      let active = true;
      getUserStreak(user.id)
        .then((s) => {
          if (!active) return;
          setStreakCount(s.current_streak);
          setStreakFreezes(s.freezes);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [user?.id])
  );
  // ابعاد صفحه به‌صورت زنده (نه فقط یک‌بار در زمان لود) تا با چرخش گوشی به
  // حالت عرضی، اندازه‌ی ناحیه‌ی تصویر درست محاسبه شود و تصویر کشیده/بریده
  // نمایش داده نشود.
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // نسبت واقعی ابعاد تصویر صحنه.
  const [imageAspectRatio, setImageAspectRatio] = useState(DEFAULT_SCENE_ASPECT);

  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [inScene, setInScene] = useState(false); // false = Intro overview, true = Active player
  const [speakLessonMode, setSpeakLessonMode] = useState(!autoStartShadowing);
  const autoStartedRef = useRef(false);
  // هر بار که صحنه از جایی باز می‌شود (پارامترهای تازه)، از جریان جدید Learn → Practice → Apply شروع کن؛
  // مگر اینکه کاربر مستقیماً شادویینگ را خواسته باشد.
  useEffect(() => {
    setInScene(false);
    setSpeakLessonMode(!autoStartShadowing);
    autoStartedRef.current = false;
  }, [route.params, autoStartShadowing]);
  const [showAllDialogues, setShowAllDialogues] = useState(false); // پیش‌نمایش دیالوگ‌ها در صفحه‌ی اینترو

  // خطوط دیالوگ (هر هات‌اسپات می‌تواند چند خط داشته باشد) در برابر خودِ
  // هات‌اسپات‌های صحنه — این دو تعداد متفاوتی دارند و نباید با هم اشتباه شوند.
  // memo لازم است: بدون آن این آرایه‌ها هر رندر از نو ساخته می‌شوند و افکت
  // حرکت دوربین بی‌دلیل دوباره اجرا می‌شود.
  const dialogueItems = useMemo(
    () => (scenario ? expandScenarioToDialogueItems(scenario) : []),
    [scenario]
  );
  const sceneHotspots = useMemo(() => scenario?.hotspots ?? [], [scenario]);

  // تا کاربر صفحه‌ی معرفی صحنه را می‌خواند، صدای همه‌ی جمله‌ها دانلود می‌شود؛
  // دکمه‌ی ورود تا تمام شدن دانلود منتظر می‌ماند تا صحنه بی‌صدا شروع نشود.
  const [audioPrep, setAudioPrep] = useState<PrefetchProgress & { finished: boolean }>({
    done: 0,
    total: 0,
    failed: 0,
    finished: false,
  });
  const [audioPrepRun, setAudioPrepRun] = useState(0);
  // دریافت خودِ صحنه شکست خورد (مثلاً اینترنت قطع)؛ صفحه‌ی معرفی دکمه‌ی تلاش دوباره نشان می‌دهد.
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadRun, setLoadRun] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockMessage, setLockMessage] = useState('');

  useEffect(() => {
    if (!scenario) return;
    let alive = true;
    setAudioPrep({ done: 0, total: 0, failed: 0, finished: false });
    prefetchAudio([...dialogueItems.map((d) => d.audioUrl), scenario.grammarNote?.audioUrl], (p) => {
      if (alive) setAudioPrep({ ...p, finished: false });
    }).then((p) => {
      if (alive) setAudioPrep({ ...p, finished: true });
    });
    return () => {
      alive = false;
    };
  }, [scenario, dialogueItems, audioPrepRun]);

  useEffect(() => {
    let mounted = true;
    // صحنه‌ی قبلی (این تب زنده می‌ماند) نباید تا رسیدن صحنه‌ی تازه نمایش داده شود.
    setScenario(null);
    setLoadFailed(false);
    setIsLocked(false);
    setLockMessage('');
    setAudioPrep({ done: 0, total: 0, failed: 0, finished: false });
    getScene(scenarioId)
      .then((s) => {
        if (!mounted) return;
        setScenario(s ?? null);
        if (!s) setLoadFailed(true);
      })
      .catch((e) => {
        if (!mounted) return;
        if (isSceneLockedError(e)) {
          setIsLocked(true);
          setLockMessage(e?.message || 'این صحنه قفل است؛ برای دسترسی باید اشتراک فعال داشته باشید');
          setScenario(null);
          return;
        }
        setScenario(null);
        setLoadFailed(true);
      });
    return () => {
      mounted = false;
    };
    // getScene با هر بار تازه شدن لیست صحنه‌ها عوض می‌شود؛ نباید صحنه‌ی باز را از نو بارگیری کند.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, loadRun]);

  /**
   * ماشین حالتِ پخش و مرحله. این مقادیر به هم وابسته‌اند و هر گذارشان باید
   * اتمیک باشد، پس با یک reducer اداره می‌شوند نه چند useState پراکنده —
   * جزئیاتِ چرایی در playbackReducer.ts.
   */
  const [pb, dispatch] = useReducer(playbackReducer, initialPlaybackState);
  const {
    activeIndex,
    step: activeStepIndex,
    shadowing: isShadowingMode,
    playing,
    audioUri,
    command: actionCommand,
    nonce: audioNonce,
    bubbleVisible,
    sceneFinished,
    lineAudioMissing,
    repeatCount,
    playingRecordingUrl,
    playAllQueue,
  } = pb;

  const [jumpInOpen, setJumpInOpen] = useState(false);
  const [patternDrillOpen, setPatternDrillOpen] = useState(false);
  const [drillCmd, setDrillCmd] = useState<'none' | 'start_record' | 'stop_record'>('none');
  const [drillNonce, setDrillNonce] = useState(0);
  const drillAudioHandlersRef = useRef<DrillAudioHandlers | null>(null);
  const registerDrillHandlers = useCallback((h: DrillAudioHandlers | null) => {
    drillAudioHandlersRef.current = h;
  }, []);
  const [speakAudioUri, setSpeakAudioUri] = useState<string | null>(null);
  const [speakCmd, setSpeakCmd] = useState<'none' | 'start_record' | 'stop_record' | 'play_original'>('none');
  const [speakNonce, setSpeakNonce] = useState(0);
  const speakAudioHandlersRef = useRef<LessonAudioHandlers | null>(null);
  const registerSpeakHandlers = useCallback((h: LessonAudioHandlers | null) => {
    speakAudioHandlersRef.current = h;
  }, []);
  const handleSpeakPlayRemoteAudio = useCallback((uri: string) => {
    setSpeakAudioUri(uri);
    setSpeakCmd('play_original');
    setSpeakNonce((n) => n + 1);
  }, []);
  const handleSpeakFallbackTTS = useCallback((txt: string) => {
    if (SystemTts && typeof SystemTts.stop === 'function') {
      SystemTts.stop().catch(() => {});
    }
    if (SystemTts && typeof SystemTts.speak === 'function') {
      SystemTts.speak(txt).catch(() => {});
    }
  }, []);
  const handleSpeakStartRecord = useCallback(() => {
    setSpeakCmd('start_record');
    setSpeakNonce((n) => n + 1);
  }, []);
  const handleSpeakStopRecord = useCallback(() => {
    setSpeakCmd('stop_record');
    setSpeakNonce((n) => n + 1);
  }, []);
  const [jumpInAudioUri, setJumpInAudioUri] = useState<string | null>(null);
  const [jumpInCmd, setJumpInCmd] = useState<'none' | 'start_record' | 'stop_record' | 'play_original'>('none');
  const [jumpInNonce, setJumpInNonce] = useState(0);
  const jumpInAudioHandlersRef = useRef<JumpInAudioHandlers | null>(null);
  const [linkedVideoClip, setLinkedVideoClip] = useState<VideoClipListItem | null>(null);

  useEffect(() => {
    const id = String(scenarioId ?? scenario?.id ?? '');
    if (!id) return;
    let active = true;
    getVideoClipForScene(id).then((clip) => {
      if (active) setLinkedVideoClip(clip);
    });
    return () => {
      active = false;
    };
  }, [scenarioId, scenario?.id]);

  const registerJumpInHandlers = useCallback((handlers: JumpInAudioHandlers | null) => {
    jumpInAudioHandlersRef.current = handlers;
  }, []);

  // ارتفاع ناحیه‌ی بالای صفحه (کادر عکس صحنه) دقیقاً از روی نسبتِ خودِ تصویر
  // ساخته می‌شود تا عکس کل کادر را پر کند و هیچ بخشی از عرضش بریده نشود (سقفِ
  // ۰.۶ صفحه فقط برای تصویرهای خیلی کشیده‌ی عمودی است). قبلاً کف «نصف صفحه»
  // داشت و برای عکس‌های ۱۶:۹ بالا/پایین عکس خالی می‌ماند (درخواست کاربر،
  // ۱۴۰۵/۰۸/۰۷).
  //
  // کادر ۳۰ پیکسل بلندتر از اندازه‌ی «فقط‌عرض» عکس است و عکس با همان نسبت
  // بزرگ می‌شود تا کادر را پر کند (کمی از دو طرفش بیرون می‌زند).
  //
  // heroImageWidth/Height اندازه‌ی واقعیِ رندرشده‌ی خودِ عکس است — SceneCameraHero
  // موقعیتِ هات‌اسپات/حباب را نسبت به همین حساب می‌کند.
  const HERO_EXTRA_HEIGHT = 60;
  const imageFitHeight = Math.round(screenWidth / imageAspectRatio) + HERO_EXTRA_HEIGHT;
  const maxHeroRatio = isShadowingMode ? 0.34 : 0.52;
  const topViewHeight = Math.min(imageFitHeight, Math.round(screenHeight * maxHeroRatio));
  const heroImageHeight = topViewHeight;
  const heroImageWidth = Math.round(heroImageHeight * imageAspectRatio);

  // نردبان سرعت: ladder (خودکار: 0.85x در دور اول/زمزمه، 1.0x در شادوئینگ کامل) یا سرعت ثابت دستی
  const [speedMode, setSpeedMode] = useState<'ladder' | 1.0 | 0.85 | 0.75 | 1.25>('ladder');
  const autoMode = true;
  const [showResult, setShowResult] = useState(false);
  // موقعیتِ زنده‌ی پخش (ثانیه)، برای هایلایتِ کلمه‌به‌کلمه‌ی هم‌زمان با صدا؛
  // مرجع و ضبطِ کاربر جدا نگه داشته می‌شوند چون هرکدام جای متفاوتی هایلایت می‌شوند.
  const [masterPositionSeconds, setMasterPositionSeconds] = useState(0);
  const [recordingPositionSeconds, setRecordingPositionSeconds] = useState(0);
  // وضعیت ذخیره‌ی صدای ضبط‌شده روی گوشی + نام فایلی که ساخته شد.
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [savedFileName, setSavedFileName] = useState<string | null>(null);
  // نتیجه‌ی نمره‌دهی تلفظ برای هر جمله، کلید = اندیس جمله در dialogueItems.
  // به‌ازای جمله نگه می‌داریم (نه یک مقدار واحد) تا با جابه‌جا شدن بین جمله‌ها
  // بازخورد جمله‌ی قبلی روی جمله‌ی جدید نماند.
  const [evaluations, setEvaluations] = useState<Record<number, EvaluationResult>>({});
  // وضعیت/خطای نمره‌دهی به‌ازای هر جمله جداست (نه یک مقدار سراسری) چون همه‌ی
  // جمله‌های ضبط‌شده هم‌زمان و موازی نمره‌دهی می‌شوند (پایین‌تر، ورود به
  // Compare) — با یک مقدار واحد، وضعیتِ «در حال بررسی»ی یک جمله روی بقیه هم
  // نشان داده می‌شد.
  const [evalStates, setEvalStates] = useState<Record<number, 'idle' | 'scoring' | 'done' | 'error'>>({});
  const [evalErrors, setEvalErrors] = useState<Record<number, string | null>>({});
  // زمان شروع ضبط، برای اینکه مدت واقعی ضبط را به سرور بدهیم؛ نمره‌ی روانی
  // بدون آن قابل محاسبه نیست.
  const recordStartedAtRef = useRef<number>(0);

  // ضبط کاربر برای هر جمله (کلید = اندیس جمله). در حافظه نگه داشته می‌شود تا
  // بشود هر جمله را جدا یا همه را پشت‌سرهم پخش کرد؛ نسخه‌ی ماندگارش هم روی
  // گوشی ذخیره می‌شود.
  const [recordings, setRecordings] = useState<Record<number, LineRecording>>({});
  // در مرحله‌ی ضبط، متن پیش‌فرض مخفی است تا کاربر از حفظ بگوید. یک‌بار که
  // کاربر «نمایش متن» را بزند، دیگر برای همه‌ی جمله‌های این صحنه آشکار
  // می‌ماند — لازم نیست هر جمله را دوباره جدا آشکار کند.
  const [textRevealed, setTextRevealed] = useState(false);
  // اندیس جمله‌هایی که متنشان در مرحله‌ی ضبط نمایش داده شده؛ این جمله‌ها XP
  // نمی‌گیرند (به text_revealed در recordDialogueProgress نگاه کنید). ref است
  // نه state، چون فقط موقع ثبت پیشرفت خوانده می‌شود و نباید رندر بزند.
  const revealedLinesRef = useRef<Set<number>>(new Set());
  // false فقط بعد از یک شکست واقعی در native module (مثلاً مجوز میکروفن رد
  // شده) می‌شود؛ تا آن لحظه فرض می‌کنیم ضبط ممکن است.
  const [canRecord, setCanRecord] = useState(true);
  // مرحله‌هایی که کاربر تا آخر رفته (دورهای پیشنهادی را کامل کرده یا خودش
  // اعلام پایان کرده). فقط برای نشان‌دادن تیک روی تب است، نه قفل‌کردن مسیر.
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [hotspotSelfCheckOpen, setHotspotSelfCheckOpen] = useState(false);

  // آیا مرحله‌ی فعلی دور خودکار دارد یا دست خود کاربر است.
  const isAutoStep = stepIsAuto(activeStepIndex);
  // رنگ اختصاصیِ همین مرحله (آبی/بنفش/نارنجی/سبز) — برای المان‌های داخل پنل
  // که فقط نشانگرِ «فعال/انتخاب‌شده»اند، نه چیزی با معنیِ ثابت (مثل قرمزِ
  // درحال‌ضبط یا سبزِ نمره‌ی خوب که جای خودشان می‌مانند).
  const stepAccentColor = STEP_ACCENT_COLOR[activeStepIndex] ?? COLORS.primary;
  const stepAccentLightColor = STEP_ACCENT_LIGHT_COLOR[activeStepIndex] ?? COLORS.primaryLight;
  // تعداد دور پیشنهادی مرحله‌ی فعلی (از تنظیمات کاربر)؛ ۰ یعنی بی‌نهایت.
  const targetRepeats = repeatsPerStep;

  const currentDialogue = dialogueItems[activeIndex] || {
    dialogue: 'Great. Can I pay by card?',
    translation: 'عالی. می‌توانم با کارت پرداخت کنم؟',
    speaker: 'CU CUSTOMER',
    audioUrl: '',
  };

  // نتیجه‌ی نمره‌دهی همین جمله (اگر ضبطی ارزیابی شده باشد).
  const currentEvaluation = evaluations[activeIndex];

  // فاز جاری در شادوئینگ هوشمند (شنیدن ➔ صحبت و تکرار ➔ نمره هوش مصنوعی)
  const smartPhase: 'listen' | 'shadow' | 'score' = useMemo(() => {
    if (activeStepIndex === 0) return 'listen';
    if (activeStepIndex === 1 || activeStepIndex === 2) return 'shadow';
    if (activeStepIndex === 3) return 'score';
    if (actionCommand === 'start_record') return 'shadow';
    if (evalStates[activeIndex] === 'scoring' || currentEvaluation) return 'score';
    return 'listen';
  }, [activeStepIndex, actionCommand, evalStates, activeIndex, currentEvaluation]);

  const currentEvalState = evalStates[activeIndex] ?? 'idle';
  const currentEvalError = evalErrors[activeIndex] ?? null;

  // اندیس جمله‌هایی که ضبط دارند — برای علامت‌زدن در لیست ضبط‌ها.
  const recordedLineNumbers = useMemo(
    () => Object.keys(recordings).map(Number),
    [recordings]
  );

  // برچسب کوتاه هر جمله برای لیست؛ خودِ متن‌ها ممکن است بلند باشند و لیست را
  // شلوغ کنند، پس در همان‌جا کوتاه می‌شوند.
  const dialogueLineLabels = useMemo(
    () => dialogueItems.map((d) => d.dialogue),
    [dialogueItems]
  );

  /**
   * نمره‌ی پایان جلسه = میانگین نمره‌های واقعی همه‌ی جمله‌هایی که کاربر ضبط
   * کرده. نمره‌های تخمینی (وقتی سرویس تشخیص گفتار در دسترس نبوده) کنار
   * گذاشته می‌شوند، چون میانگین‌گرفتن از حدس، حدسِ دقیق‌تری نمی‌سازد.
   *
   * اگر هیچ ضبط ارزیابی‌شده‌ای نباشد، همان مقادیر نمایشی قبلی می‌مانند تا
   * صفحه‌ی نتیجه خالی نباشد.
   */
  const sessionScores = useMemo(() => {
    const real = Object.values(evaluations).filter((e) => !e.is_estimated);
    if (real.length === 0) {
      return {
        hasEvaluations: false,
        score: 0,
        pronunciation: 0,
        fluency: 0,
        rhythm: 0,
      };
    }

    const avg = (pick: (e: EvaluationResult) => number) =>
      Math.round(real.reduce((sum, e) => sum + pick(e), 0) / real.length);

    const fluency = avg((e) => e.fluency_score);
    return {
      hasEvaluations: true,
      score: avg((e) => e.overall_score),
      pronunciation: avg((e) => e.pronunciation_score),
      fluency,
      // «ریتم» معیار جدایی در بک‌اند ندارد؛ روانی از روی مکث‌ها و سرعت گفتار
      // حساب می‌شود که همان چیزی است که ریتم را می‌سنجد.
      rhythm: fluency,
    };
  }, [evaluations]);

  // خروج از صحنه: اگر صفحه‌ی بازکننده returnTo داده (برنامه‌ی من، مسیر، نقشه، فهرست صحنه‌ها…)
  // همان‌جا برمی‌گردیم؛ وگرنه مثل قبل پشته به خانه ریست می‌شود. هر دو با reset،
  // تا خودِ صفحه‌ی صحنه از حالت ناوبری بیرون برود و دفعه‌ی بعد از نو (با صفحه‌ی
  // معرفی) باز شود؛ navigate ساده صحنه را با inScene=true زنده نگه می‌داشت.
  const returnTo: string | undefined = route.params?.returnTo;
  const returnParams = route.params?.returnParams;
  const resetToHome = useCallback(() => {
    // ریست حالت‌های داخلی صحنه و توقف صدا
    setShowResult(false);
    setLessonCompleteVisible(false);
    setInScene(false);
    setShowAllDialogues(false);
    try {
      dispatch({ type: 'PAUSE' });
    } catch {}

    // با backBehavior="history"، متد goBack به آخرین صفحه در تاریخچه (مثل مسیر یا نقشه) بازمی‌گردد
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    if (returnTo) {
      navigation.navigate(returnTo, returnParams);
      return;
    }
    navigation.navigate('Home');
  }, [navigation, returnTo, returnParams]);

  // Intercept physical phone back button on hardware press to leave the scene
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (inScene) {
          setInScene(false);
          return true;
        }
        resetToHome();
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [inScene, resetToHome])
  );

  const autoTimeoutRef = useRef<any>(null);
  const maxRecordTimeoutRef = useRef<any>(null);

  const [guideModalVisible, setGuideModalVisible] = useState(false);
  const [warmUpVisible, setWarmUpVisible] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('has_seen_shadowing_guide_v2')
      .then((val) => {
        if (!val) {
          setGuideModalVisible(true);
        }
      })
      .catch(() => {});
  }, []);

  // وضعیت جریان سایه‌زنی تعاملی هوشمند در مرحله ۱
  const [shadowPromptState, setShadowPromptState] = useState<
    'idle' | 'waiting_ready' | 'mumbling' | 'countdown' | 'recording' | 'feedback'
  >('idle');
  const [, setHasConfirmedReady] = useState<boolean>(false);
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const countdownTimerRef = useRef<any>(null);
  const feedbackTimerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
      if (maxRecordTimeoutRef.current) clearTimeout(maxRecordTimeoutRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (SystemTts && typeof SystemTts.stop === 'function') {
        SystemTts.stop().catch(() => {});
      }
    };
  }, []);

  // شروع شمارش معکوس و سپس ضبط خودکار
  const startCountdownAndRecord = useCallback((initialCount: number) => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);

    setShadowPromptState('countdown');
    setCountdownNum(initialCount);

    let count = initialCount;
    countdownTimerRef.current = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdownNum(count);
      } else {
        clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        setShadowPromptState('recording');
        dispatch({ type: 'START_RECORD', withReference: false });
      }
    }, 1000);
  }, []);

  useEffect(() => {
    if (!isGuest || !scenarioId) {
      setGuestSecondSceneLocked(false);
      return;
    }
    const key = '@guest_first_scene_id';
    const idStr = String(scenarioId);
    AsyncStorage.getItem(key)
      .then((firstId) => {
        if (!firstId) {
          AsyncStorage.setItem(key, idStr).catch(() => {});
          setGuestSecondSceneLocked(false);
        } else {
          setGuestSecondSceneLocked(firstId !== idStr);
        }
      })
      .catch(() => setGuestSecondSceneLocked(false));
  }, [isGuest, scenarioId]);

  const requireAuthForSecondScene = useCallback(() => {
    if (!guestSecondSceneLocked) return false;
    toast.info(
      language === 'fa'
        ? 'صحنه اول رایگان بود! برای ضبط در صحنه دوم و ذخیره پیشرفتت، ثبت‌نام کن'
        : 'First scene was free! Sign up to record in the second scene and save your progress'
    );
    openAuthModal();
    return true;
  }, [guestSecondSceneLocked, toast, language, openAuthModal]);

  const handleConfirmReady = useCallback(() => {
    if (requireAuthForSecondScene()) return;
    setHasConfirmedReady(true);
    startCountdownAndRecord(3);
  }, [requireAuthForSecondScene, startCountdownAndRecord]);

  const handleStopRecord = useCallback(() => {
    dispatch({ type: 'STOP_RECORD' });
  }, []);

  const autoRecordAfterPlayRef = useRef(false);
  const wasPlayingRef = useRef(false);
  useEffect(() => {
    if (wasPlayingRef.current && !playing && autoRecordAfterPlayRef.current) {
      autoRecordAfterPlayRef.current = false;
      startCountdownAndRecord(2);
    }
    wasPlayingRef.current = playing;
  }, [playing, startCountdownAndRecord]);

  // محافظ هوشمند حداکثر زمان ضبط (۱۵ ثانیه) تا در صورت فراموشی کاربر، ضبط بی‌پایان نماند
  useEffect(() => {
    if (actionCommand === 'start_record') {
      if (maxRecordTimeoutRef.current) clearTimeout(maxRecordTimeoutRef.current);
      maxRecordTimeoutRef.current = setTimeout(() => {
        dispatch({ type: 'STOP_RECORD' });
      }, 15000);
    } else {
      if (maxRecordTimeoutRef.current) clearTimeout(maxRecordTimeoutRef.current);
    }
  }, [actionCommand]);

  /**
   * تنها نقطه‌ای که خط دیالوگ فعال را عوض و صدایش را پخش می‌کند. همه‌ی مسیرها
   * (بعدی، قبلی، پرش به هات‌اسپات، شروع دوباره‌ی دور) از همین‌جا رد می‌شوند تا
   * رفتار پخش همه‌جا یکسان بماند.
   */
  const playDialogueAt = useCallback(
    (idx: number) => {
      // در صورت پخش قبلی TTS، متوقف می‌شود
      if (SystemTts && typeof SystemTts.stop === 'function') {
        SystemTts.stop().catch(() => {});
      }

      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
      if (!dialogueItems[idx]) return;
      // نوار «ذخیره شد» مال جمله‌ی قبلی است؛ با عوض‌شدن جمله باید برود.
      setSaveState('idle');
      setSavedFileName(null);
      dispatch({ type: 'PLAY_LINE', index: idx, items: dialogueItems });
    },
    [dialogueItems]
  );

  const handleListenAndRecord = useCallback(() => {
    if (requireAuthForSecondScene()) return;
    autoRecordAfterPlayRef.current = true;
    playDialogueAt(activeIndex);
  }, [requireAuthForSecondScene, playDialogueAt, activeIndex]);

  const handleCloseGuide = useCallback(() => {
    setGuideModalVisible(false);
    AsyncStorage.setItem('has_seen_shadowing_guide_v2', 'true').catch(() => {});
    // پس از بسته‌شدن مودال راهنما در داخل صحنه، پخش صدا و حرکت صحنه شروع می‌شود
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt]);

  const handleCloseIntroGuide = useCallback(() => {
    setGuideModalVisible(false);
    AsyncStorage.setItem('has_seen_shadowing_guide_v2', 'true').catch(() => {});
  }, []);

  const handleOpenGuide = useCallback(() => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
    setGuideModalVisible(true);
  }, []);

  const handleEnterScene = () => {
    if (!audioPrep.finished) return;
    track('scene_opened', scenarioId ? String(scenarioId) : undefined);
    setInScene(true);
    // ورود مستقیم به تمرین ساده تا کاربر بلافاصله دکمه پخش و ضبط را ببیند
    if (!guideModalVisible) {
      dispatch({ type: 'START_SHADOWING', items: dialogueItems });
    }
  };

  // اگر کاربر از دکمه‌ی اصلی «شروع اولین تمرین / شروع سایه‌گویی» در خانه آمده،
  // بلافاصله پس از آماده‌شدن صداها مستقیم وارد محیط تمرین می‌شود.
  useEffect(() => {
    if (!autoStartShadowing || autoStartedRef.current) return;
    if (!audioPrep.finished || dialogueItems.length === 0) return;
    autoStartedRef.current = true;
    track('scene_opened', scenarioId ? String(scenarioId) : undefined);
    setInScene(true);
    if (!guideModalVisible) {
      dispatch({ type: 'START_SHADOWING', items: dialogueItems });
    }
  }, [autoStartShadowing, audioPrep.finished, dialogueItems, guideModalVisible, scenarioId]);

  // ورود به مرحله‌ی «مقایسه» (idx 3) بدون هیچ ضبطی توی کل صحنه معنی نداره —
  // چیزی برای مقایسه نیست. لازم نیست دقیقاً خطِ فعلی ضبط داشته باشد؛ کافی است
  // حداقل یک جمله ضبط شده باشد، چون توی خودِ Compare هم (مثل Record) می‌شود
  // با دایره‌های بالا بین جمله‌ها جابه‌جا شد. اگر خطِ فعلی ضبط نداشت ولی جای
  // دیگری داشت، مستقیم به همان جمله‌ی ضبط‌شده می‌پریم تا کاربر با یک صفحه‌ی
  // خالی روبه‌رو نشود.
  const jumpToCompare = useCallback(() => {
    // اگر جمله‌ی فعلی ضبط ندارد، اولین جمله‌ی ضبط‌شده را به reducer تحمیل
    // می‌کنیم؛ وگرنه خودش تصمیم می‌گیرد (جمله‌ی به‌خاطرمانده یا فعلی).
    const forceIndex = recordings[activeIndex]
      ? undefined
      : Object.keys(recordings)
          .map(Number)
          .sort((a, b) => a - b)[0];

    dispatch({
      type: 'CHANGE_STEP',
      step: 3,
      items: dialogueItems,
      forceIndex,
      hasRecording: (idx) => !!recordings[idx],
    });
  }, [recordings, activeIndex, dialogueItems]);

  const requestStepChange = useCallback(
    (targetIdx: number) => {
      if (targetIdx === 3 && Object.keys(recordings).length === 0) {
        toast.warning(t('recordingRequiredMessage'), { title: t('recordingRequiredTitle') });
        return;
      }
      if (targetIdx === 3) {
        jumpToCompare();
        return;
      }
      dispatch({ type: 'CHANGE_STEP', step: targetIdx, items: dialogueItems });
    },
    [recordings, t, toast, jumpToCompare, dialogueItems]
  );

  // رفتن به مرحله‌ی بعدی تمرین؛ روی مرحله‌ی آخر، جلسه تمام‌شده تلقی می‌شود.
  // `markDone` فقط وقتی true است که مرحله واقعاً تمام شده باشد (دورها کامل شده
  // یا خود کاربر دکمه‌ی «مرحله بعد» را زده)، نه وقتی صرفاً روی تب دیگری پریده.
  const goToNextStep = useCallback(
    (markDone = true) => {
      if (flowMode === 'smart_flow') {
        if (activeStepIndex === 0) {
          dispatch({ type: 'CHANGE_STEP', step: 1, items: dialogueItems, forceIndex: 0 });
        } else {
          setShowResult(true);
        }
        return;
      }

      if (activeStepIndex === 2 && Object.keys(recordings).length === 0) {
        toast.warning(t('recordingRequiredMessage'), { title: t('recordingRequiredTitle') });
        return;
      }
      if (markDone) {
        setCompletedSteps((prev) =>
          prev.includes(activeStepIndex) ? prev : [...prev, activeStepIndex]
        );
      }
      if (activeStepIndex === 2) {
        jumpToCompare();
      } else if (activeStepIndex < 3) {
        dispatch({ type: 'CHANGE_STEP', step: activeStepIndex + 1, items: dialogueItems });
      } else {
        setShowResult(true);
      }
    },
    [flowMode, activeStepIndex, recordings, t, toast, jumpToCompare, dialogueItems]
  );

  const handleNextDialogue = useCallback(() => {
    const nextIdx = activeIndex + 1;
    if (nextIdx < dialogueItems.length) {
      playDialogueAt(nextIdx);
      return;
    }

    // ——— یک دور کامل دیالوگ‌ها تمام شد ———
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);

    // بیرون از حالت تمرین، فقط اعلام می‌کنیم صحنه تمام شده تا دوربین زوم اوت
    // کند و دیگر تکرار نشود.
    if (!isShadowingMode) {
      dispatch({ type: 'SCENE_FINISHED' });
      return;
    }

    // در جریان هوشمند (smart_flow) فقط وقتی مرحله‌ی دوم (تکرار همزمان) تمام شد به کارنامه می‌رویم؛
    // در مرحله‌ی اول (گوش دادن و ضبط) باید به تعداد targetRepeats تکرار شود، نه فقط یک‌بار.
    if (flowMode === 'smart_flow' && activeStepIndex === 1) {
      goToNextStep(true);
      return;
    }

    // مرحله‌های دست‌کاربر (ضبط/مقایسه): نه دور خودکار، نه پرش خودکار — همین‌جا
    // می‌ایستیم تا خودش تصمیم بگیرد.
    if (!isAutoStep) {
      dispatch({ type: 'SCENE_FINISHED' });
      return;
    }

    // داخل حالت تمرین: تا targetRepeats بار دوباره از اولین هات‌اسپات شروع
    // می‌کنیم و بعد از آن خودکار به مرحله‌ی بعد می‌رویم. targetRepeats صفر یعنی
    // کاربر «بی‌نهایت» را انتخاب کرده و پرش خودکاری در کار نیست.
    if (targetRepeats === 0 || repeatCount < targetRepeats) {
      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
      dispatch({ type: 'NEXT_REPEAT', items: dialogueItems });
    } else {
      goToNextStep();
    }
  }, [
    activeIndex,
    dialogueItems,
    isShadowingMode,
    isAutoStep,
    repeatCount,
    targetRepeats,
    playDialogueAt,
    goToNextStep,
    flowMode,
    activeStepIndex,
  ]);

  const handlePrevDialogue = useCallback(() => {
    playDialogueAt(activeIndex > 0 ? activeIndex - 1 : 0);
  }, [activeIndex, playDialogueAt]);

  // ——— ناوبری در سطح هات‌اسپات (نه تک‌تک خطوط دیالوگ) ———
  // اندیس هات‌اسپاتی که خط دیالوگ فعلی به آن تعلق دارد.
  const activeHotspotIndex = Math.max(
    0,
    sceneHotspots.findIndex((hs) => hs.id === dialogueItems[activeIndex]?.hotspotId)
  );

  // پرش به اولین خط دیالوگِ یک هات‌اسپات مشخص.
  const goToHotspot = useCallback(
    (hotspotIdx: number) => {
      const target = sceneHotspots[hotspotIdx];
      if (!target) return;
      const firstIdx = dialogueItems.findIndex((d) => d.hotspotId === target.id);
      if (firstIdx === -1) return;
      playDialogueAt(firstIdx);
    },
    [sceneHotspots, dialogueItems, playDialogueAt]
  );

  const handleReplay = useCallback(() => {
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt]);

  const handleReplayCurrent = useCallback(() => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    setShadowPromptState('idle');
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt]);

  const handleStartMumbling = useCallback(() => {
    if (SystemTts && typeof SystemTts.stop === 'function') {
      SystemTts.stop().catch(() => {});
    }
    setShadowPromptState('mumbling');
    playDialogueAt(activeIndex);
  }, [activeIndex, playDialogueAt]);

  /**
   * فرستادن ضبط یک جمله‌ی مشخص به هوش مصنوعی برای ارزیابی تلفظ و لهجه.
   * اگر recOverride داده شده باشد (ضبط تازه تمام‌شده در جریان هوشمند)،
   * مستقیماً همان ارزیابی می‌شود بدون تأخیر در خواندن از state.
   */
  const scoreLine = useCallback(
    (
      lineIndex: number,
      recOverride?: { filePath: string; mimeType?: string; duration: number }
    ) => {
      const rec = recOverride || recordings[lineIndex];
      if (!rec || evalStates[lineIndex] === 'scoring') return;

      const dialogue = dialogueItems[lineIndex];

      setEvalStates((prev) => ({ ...prev, [lineIndex]: 'scoring' }));
      setEvalErrors((prev) => ({ ...prev, [lineIndex]: null }));
      evaluateRecording({
        filePath: rec.filePath,
        mimeType: rec.mimeType,
        dialogueId: dialogue?.dialogueId,
        targetText: dialogue?.dialogue,
        duration: rec.duration,
        expectedDuration: DEFAULT_LINE_SECONDS,
      })
        .then((result) => {
          setEvaluations((prev) => ({ ...prev, [lineIndex]: result }));
          setEvalStates((prev) => ({ ...prev, [lineIndex]: 'done' }));

          const sceneId = scenarioId ?? scenario?.id;
          if (sceneId && dialogue?.dialogueId) {
            progressMutation.mutate({
              sceneId: String(sceneId),
              dialogueId: dialogue.dialogueId,
              score: result.overall_score,
              textRevealed: revealedLinesRef.current.has(lineIndex),
            });
          }
        })
        .catch((err) => {
          console.warn('[SceneScreen] pronunciation scoring failed:', err);
          setEvalErrors((prev) => ({ ...prev, [lineIndex]: err?.message || null }));
          setEvalStates((prev) => ({ ...prev, [lineIndex]: 'error' }));
        });
    },
    [recordings, dialogueItems, evalStates, scenarioId, scenario, progressMutation]
  );

  const scoreCurrentLine = useCallback(() => {
    scoreLine(activeIndex);
  }, [scoreLine, activeIndex]);

  /**
   * پایان ضبط: صدا در حافظه‌ی صفحه و روی گوشی می‌نشیند و به طور خودکار
   * برای نمره‌دهی فوری هوش مصنوعی ارسال می‌شود تا فیدبک درجا به کاربر برسد.
   */
  const handleRecordingStatus = useCallback(
    (status: 'recording' | 'stopped' | 'error', filePath?: string, mimeType?: string) => {
      if (status === 'recording') {
        recordStartedAtRef.current = Date.now();
        setSaveState('idle');
        return;
      }
      if (status === 'error') {
        setCanRecord(false);
        return;
      }
      if (status !== 'stopped' || !filePath) return;

      const elapsedSeconds = recordStartedAtRef.current
        ? (Date.now() - recordStartedAtRef.current) / 1000
        : 0;
      const duration = Math.max(1, Math.round(elapsedSeconds || DEFAULT_LINE_SECONDS));

      const lineIndex = activeIndex;
      const newRec = { filePath, mimeType, duration };
      track('shadow_recorded', scenarioId ? String(scenarioId) : undefined);
      setRecordings((prev) => ({ ...prev, [lineIndex]: newRec }));

      // نمره‌دهی هوشمند درجا به محض اتمام ضبط
      scoreLine(lineIndex, newRec);

      // در جریان هوشمند: در همان مرحله ۱ می‌مانیم، وضعیت را به feedback می‌بریم،
      // و بعد از ۲.۲ ثانیه مشاهده‌ی نمره، روان به جمله‌ی بعد یا کارنامه نهایی می‌رویم
      if (flowMode === 'smart_flow' && activeStepIndex === 1) {
        setShadowPromptState('feedback');
        if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = setTimeout(() => {
          if (lineIndex + 1 < dialogueItems.length) {
            setShadowPromptState('idle');
            playDialogueAt(lineIndex + 1);
          } else {
            setShadowPromptState('idle');
            setShowResult(true);
          }
        }, 2200);
      }

      setSaveState('saving');
      saveRecording({
        sourcePath: filePath,
        mimeType,
        sceneId: String(scenarioId ?? scenario?.id ?? 'scene'),
        sceneTitle: scenario?.title || 'scene',
        lineNumber: lineIndex + 1,
        text: currentDialogue.dialogue,
      })
        .then((meta) => {
          setSavedFileName(meta.fileName);
          setSaveState('saved');
          setRecordings((prev) =>
            prev[lineIndex]
              ? { ...prev, [lineIndex]: { ...prev[lineIndex], filePath: meta.path } }
              : prev
          );
        })
        .catch(() => {
          setSaveState('error');
        });
    },
    [
      activeIndex,
      scenarioId,
      scenario?.id,
      scenario?.title,
      currentDialogue.dialogue,
      scoreLine,
      activeStepIndex,
      dialogueItems.length,
      flowMode,
      playDialogueAt,
    ]
  );

  /**
   * پخش ضبط یک جمله‌ی مشخص (یا جمله‌ی جاری). اندیس فعال را هم روی همین جمله
   * می‌گذارد تا دوربین و کادرِ هایلایت‌شده در لیست ضبط‌ها با «پخش همه» هم‌گام
   * جلو بروند، نه اینکه روی جمله‌ی قبل از شروعِ پخش ثابت بمانند.
   */
  const playRecordingOfLine = useCallback(
    (lineIndex: number) => {
      const rec = recordings[lineIndex];
      if (!rec) return;
      // audioUri هم همین‌جا به این جمله می‌رود، تا اگر بعداً کاربر «صدای
      // مرجع» را زد صدای همین جمله پخش شود نه جمله‌ای که قبلاً پخش شده بود.
      dispatch({
        type: 'PLAY_RECORDING',
        index: lineIndex,
        items: dialogueItems,
        filePath: rec.filePath,
      });
    },
    [recordings, dialogueItems]
  );

  /** پخش صدای مرجع همین جمله (بدون تغییر مرحله). */
  const playOriginalOfLine = useCallback(() => {
    dispatch({ type: 'PLAY_ORIGINAL' });
  }, []);

  /** پخش پشت‌سرهمِ همه‌ی ضبط‌های این صحنه، به ترتیب جمله‌ها. */
  const playAllRecordings = useCallback(() => {
    const recorded = dialogueItems
      .map((_, idx) => idx)
      .filter((idx) => recordings[idx]);
    if (recorded.length === 0) return;

    // اولی را همین حالا پخش می‌کنیم و بقیه در صف می‌مانند تا با پایان هرکدام
    // نوبت بعدی برسد.
    dispatch({ type: 'PLAY_ALL', queue: recorded.slice(1) });
    playRecordingOfLine(recorded[0]);
  }, [dialogueItems, recordings, playRecordingOfLine]);

  const stopPlayAll = useCallback(() => {
    // دستور 'none' با playing=false در AudioPlayer به pause ترجمه می‌شود.
    dispatch({ type: 'STOP_PLAY_ALL' });
  }, []);

  /**
   * ورودِ به Compare یعنی کاربر می‌خواهد نتیجه ببیند — به‌جای مجبورکردنش به
   * زدن دکمه‌ی «بررسی گفتارم» برای تک‌تک جمله‌ها، همه‌ی جمله‌های ضبط‌شده‌ای
   * که هنوز نمره ندارند را همین‌جا و موازی می‌فرستیم؛ هرکدام که جواب آمد،
   * همان لحظه (چه کاربر رویش باشد چه نه) توی evaluations می‌نشیند. جمله‌های
   * قبلاً نمره‌گرفته یا در حالِ نمره‌گیری یا شکست‌خورده دوباره فرستاده
   * نمی‌شوند — برای خطا عمداً retry خودکار نداریم تا با یک مشکل مداوم شبکه
   * پشت‌سرهم درخواستِ ناموفق نزنیم؛ retry دستی همان دکمه‌ی «تلاش دوباره» است.
   */
  useEffect(() => {
    if (activeStepIndex !== 3) return;
    Object.keys(recordings)
      .map(Number)
      // جمله‌ی بدون ردیف دیالوگ اصلاً قابل نمره‌دهی نیست؛ فرستادنش فقط یک
      // درخواست ناموفق است.
      .filter((idx) => dialogueItems[idx]?.dialogueId)
      .forEach((idx) => {
        const state = evalStates[idx] ?? 'idle';
        if (!evaluations[idx] && state === 'idle') {
          scoreLine(idx);
        }
      });
  }, [activeStepIndex, recordings, evaluations, evalStates, scoreLine, dialogueItems]);

  /**
   * انتخاب یک جمله از لیست ضبط‌ها/دایره‌های بالا. عمداً خودش پخش را شروع
   * نمی‌کند: کاربر آمده که دوباره ضبط کند یا مقایسه کند، نه اینکه صدای مرجع
   * همین الان پخش شود. ولی `audioUri` را همین‌جا به‌روز می‌کنیم — وگرنه با
   * زدن دکمه‌ی پخش، چون `audioUri` هنوز از آخرین `playDialogueAt` مانده،
   * صدای جمله‌ی قبلی پخش می‌شد نه جمله‌ی تازه‌انتخاب‌شده. `bubbleVisible` هم
   * همین‌جا باز می‌شود — وگرنه اگر صدای جمله‌ی قبلی تا آخر پخش شده بود (که
   * حباب را می‌بندد)، با انتخاب جمله‌ی بعدی حباب همچنان بسته می‌ماند تا
   * کاربر دکمه‌ی پخش را بزند.
   */
  const selectLine = useCallback(
    (lineIndex: number) => {
      if (lineIndex < 0 || lineIndex >= dialogueItems.length) return;
      // در مرحله ۲ (روش ۴ مرحله‌ای ضبط) یا مرحله ۱ (سایه‌زنی هوشمند)، با رفتن روی هر شماره، جمله ابتدا پخش می‌شود
      if (activeStepIndex === 2 || (flowMode === 'smart_flow' && activeStepIndex === 1)) {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
        setShadowPromptState('idle');
        playDialogueAt(lineIndex);
      } else {
        dispatch({ type: 'SELECT_LINE', index: lineIndex, items: dialogueItems });
      }
    },
    [dialogueItems, activeStepIndex, flowMode, playDialogueAt]
  );

  /**
   * جمله‌هایی که واقعاً می‌شود مقایسه‌شان کرد: باید ردیف دیالوگ در دیتابیس
   * داشته باشند، وگرنه نه نمره‌ی سرور می‌گیرند نه پیشرفتشان ثبت می‌شود. یک
   * هات‌اسپاتِ بی‌دیالوگ نباید درس را برای همیشه ناتمام نگه دارد.
   */
  const gradableIndexes = useMemo(
    () =>
      dialogueItems
        .map((item, idx) => (item.dialogueId ? idx : -1))
        .filter((idx) => idx !== -1),
    [dialogueItems]
  );

  /**
   * تعداد جمله‌هایی که چرخه‌شان کامل شده: هم ضبط شده‌اند هم نمره‌ی مقایسه
   * گرفته‌اند. معیارِ «درس تمام شد» همین است — نه صرفاً ضبط‌شدن، چون خودِ
   * مقایسه بخشی از تمرین است.
   */
  const comparedCount = useMemo(
    () => gradableIndexes.reduce((n, idx) => (evaluations[idx] ? n + 1 : n), 0),
    [gradableIndexes, evaluations]
  );

  /**
   * جمله‌هایی که برای صفحه‌ی نتیجه‌ی پایانِ جلسه نشان داده می‌شوند: فقط
   * آن‌هایی که واقعاً نمره‌ی سرور گرفته‌اند (evaluations[idx])، به ترتیبِ
   * دیالوگ. تحلیلِ کلمه‌به‌کلمه‌ی هرکدام مستقیماً همان EvaluationResult است —
   * نه یک لیستِ واژگانِ ثابت که ربطی به صدای واقعیِ کاربر نداشت.
   */
  const sessionResultLines = useMemo(
    () =>
      gradableIndexes
        .filter((idx) => evaluations[idx])
        .map((idx) => ({
          dialogue: dialogueItems[idx].dialogue,
          translation: dialogueItems[idx].translation,
          evaluation: evaluations[idx],
        })),
    [gradableIndexes, evaluations, dialogueItems]
  );

  /**
   * شروع دوباره‌ی همین صحنه از مرحله‌ی اول و جمله‌ی اول.
   *
   * ضبط‌ها و نمره‌ها عمداً پاک نمی‌شوند: درس همچنان تمام‌شده حساب می‌شود و
   * کاربر فقط دارد دوباره تمرین می‌کند.
   */
  const restartLesson = useCallback(() => {
    setShowResult(false);
    dispatch({ type: 'RESTART_LESSON', items: dialogueItems });
  }, [dialogueItems]);

  /**
   * دکمه‌ی پایان درس در صفحه‌ی نتیجه.
   *
   * اگر همه‌ی جمله‌ها مقایسه شده باشند، درس تمام‌شده اعلام و کاربر به خانه
   * برگردانده می‌شود. وگرنه به‌جای اینکه بی‌صدا رد شود، می‌گوییم چقدر مانده و
   * می‌بریمش سرِ اولین جمله‌ی ناتمام — مرحله‌ی ضبط اگر هنوز ضبطی ندارد، وگرنه
   * مرحله‌ی مقایسه (که خودش ضبط‌های بی‌نمره را نمره می‌دهد).
   */
  const handleFinishLesson = useCallback(() => {
    const total = gradableIndexes.length;
    if (total > 0 && comparedCount === total) {
      queryClient.invalidateQueries({ queryKey: sceneKeys.all });
      track('scene_completed', scenarioId ? String(scenarioId) : undefined);
      markTodayChallengeCompleted().catch(() => {});
    } else if (comparedCount > 0) {
      // پیشرفت واقعی همان تعداد جمله روی سرور ذخیره شده؛ کش را تازه می‌کنیم تا در خانه دیده شود
      queryClient.invalidateQueries({ queryKey: sceneKeys.all });
      toast.info(
        language === 'fa'
          ? `پیشرفت شما ذخیره شد (${comparedCount} از ${total} جمله) — بقیه را بعداً ادامه بده`
          : `Progress saved (${comparedCount}/${total} lines) — continue the rest anytime`
      );
    }
    setLessonCompleteVisible(true);
  }, [gradableIndexes, comparedCount, queryClient, toast, language, scenarioId]);

  const toggleRevealText = useCallback(() => {
    setTextRevealed((prev) => !prev);
  }, []);

  // متن آشکار برای بقیه‌ی جمله‌ها هم آشکار می‌ماند، پس هر جمله‌ای که در مرحله‌ی
  // ضبط با متن آشکار دیده شود علامت می‌خورد — نه فقط جمله‌ای که دکمه رویش زده شد.
  useEffect(() => {
    if (activeStepIndex === 2 && textRevealed) {
      revealedLinesRef.current.add(activeIndex);
    }
  }, [activeStepIndex, textRevealed, activeIndex]);

  /**
   * با عوض شدن صحنه، هرچه به «اندیس جمله» کلید خورده باید پاک شود.
   *
   * بدون این، اگر بدون unmount شدن صفحه صحنه عوض شود، ضبط و نمره‌ی جمله‌ی
   * سوم صحنه‌ی قبلی روی جمله‌ی سوم صحنه‌ی جدید می‌نشیند — یعنی کاربر صدای
   * یک جمله‌ی دیگر را زیر جمله‌ی فعلی می‌بیند و می‌شنود.
   */
  useEffect(() => {
    dispatch({ type: 'RESET_SCENE' });
    setShowResult(false);
    setLessonCompleteVisible(false);
    setInScene(false);
    setShowAllDialogues(false);
    setCompletedSteps([]);
    setShadowPromptState('idle');
    setRecordings({});
    setEvaluations({});
    setTextRevealed(false);
    revealedLinesRef.current = new Set();
    setEvalStates({});
    setEvalErrors({});
    setSaveState('idle');
    setSavedFileName(null);
  }, [scenarioId]);

  /**
   * بعد از لود صحنه، جمله‌هایی که در بازدیدهای قبلی ضبط/نمره‌دهی شده‌اند
   * نباید انگار هیچ‌وقت لمس نشده‌اند نشان داده شوند — این همان چیزی بود که
   * کاربر گزارش کرد: چند دیالوگ ضبط می‌کرد، صحنه را ترک می‌کرد، و با
   * برگشتن انگار هیچ‌کدام ضبط نشده بود، چون useState بالا هر بار خالی شروع
   * می‌شود (افکت ریست بالا) و تا اینجا هیچ‌جا از نو پر نمی‌شد.
   *
   * دو منبع مستقل داریم که هرکدام چیزی که دیگری ندارد را می‌دهد:
   *  - بک‌اند (`is_completed`/`score` روی هر دیالوگ): همیشه معتبر است، حتی
   *    روی گوشی/نصب دیگر، اما فقط نمره را می‌دهد نه خودِ فایل صوتی.
   *  - فایل‌های ضبط‌شده‌ی محلی (`RecordingsService`): فقط روی همین گوشی هست
   *    ولی صدای واقعی کاربر را برمی‌گرداند تا بشود دوباره گوشش داد یا
   *    دوباره نمره‌دهی کرد.
   * بک‌اند مرجعِ «تمام‌شده یا نه» است؛ فایل محلی فقط برای پخش/امکان
   * ضبط‌مجدد به آن اضافه می‌شود.
   */
  useEffect(() => {
    if (dialogueItems.length === 0) return;
    let mounted = true;

    (async () => {
      const sceneIdForFiles = String(scenarioId ?? scenario?.id ?? '');
      let localByLine = new Map<number, { path: string; mimeType: string }>();
      try {
        const saved = await listRecordings(sceneIdForFiles);
        localByLine = new Map(saved.map((m) => [m.lineNumber - 1, { path: m.path, mimeType: m.mimeType }]));
      } catch {
        // نبودِ فایل محلی (مثلاً نصب جدید) نباید مانع نمایش وضعیت بک‌اند شود.
      }
      if (!mounted) return;

      setRecordings((prev) => {
        const next = { ...prev };
        let changed = false;
        localByLine.forEach((meta, idx) => {
          if (!next[idx]) {
            next[idx] = { filePath: meta.path, mimeType: meta.mimeType, duration: DEFAULT_LINE_SECONDS };
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      setEvaluations((prev) => {
        const next = { ...prev };
        let changed = false;
        dialogueItems.forEach((item, idx) => {
          if (item.is_completed && item.score != null && !next[idx]) {
            next[idx] = {
              target_text: item.dialogue,
              pronunciation_score: item.score,
              fluency_score: item.score,
              overall_score: item.score,
              is_estimated: false,
            };
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      setEvalStates((prev) => {
        const next = { ...prev };
        let changed = false;
        dialogueItems.forEach((item, idx) => {
          if (item.is_completed && item.score != null && next[idx] !== 'done') {
            next[idx] = 'done';
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    })();

    return () => {
      mounted = false;
    };
  }, [dialogueItems, scenarioId, scenario]);

  /** فاصله‌ی مکث بین پایان یک ضبط و شروع پخش ضبطِ بعدی در «پخش همه». */
  const PLAY_ALL_GAP_MS = 1000;

  /** با پایان هر ضبط، اگر صفی هست نوبت بعدی را پخش می‌کند. */
  const handleRecordedPlaybackEnd = useCallback(() => {
    const next = playAllQueue[0];
    if (next === undefined) return;
    dispatch({ type: 'SHIFT_PLAY_ALL' });
    // مکث عمدی تا بین دو ضبط فاصله باشد.
    setTimeout(() => playRecordingOfLine(next), PLAY_ALL_GAP_MS);
  }, [playAllQueue, playRecordingOfLine]);

  // افکتِ همگام‌سازیِ مرحله (و دو ref کمکی‌اش) اینجا بود و حذف شد: تعویض
  // مرحله حالا یک گذارِ اتمیک داخل reducer است (CHANGE_STEP)، پس دیگر لازم
  // نیست افکتی بعد از رندر از روی state حدس بزند مرحله عوض شده و جمله‌ی
  // درست کدام است.

  // نردبان سرعت و سرعت پخش موثر
  const effectivePlaybackRate = useMemo(() => {
    if (speedMode !== 'ladder') return speedMode;
    // در حالت نردبان سرعت علمی: دور اول یا گرم‌کردن زمزمه با سرعت آرام‌تر ۰.۸۵x برای گرفتن تلفظ دقیق،
    // و در تکرارهای بعدی یا ضبط شادوئینگ سرعت به ۱.۰x استاندارد تغییر می‌کند.
    if (
      shadowPromptState === 'mumbling' ||
      repeatCount <= 1 ||
      (flowMode === 'smart_flow' && activeStepIndex === 0)
    ) {
      return 0.85;
    }
    return 1.0;
  }, [speedMode, shadowPromptState, repeatCount, flowMode, activeStepIndex]);

  const toggleSpeed = () => {
    const modes: Array<'ladder' | 1.0 | 0.85 | 0.75 | 1.25> = ['ladder', 1.0, 0.85, 0.75, 1.25];
    const nextIdx = (modes.indexOf(speedMode) + 1) % modes.length;
    setSpeedMode(modes[nextIdx]);
  };

  // مکث و ادامه دو نیتِ متفاوت‌اند و باید دو action جدا باشند: با یک دستورِ
  // مشترک، پلیر نمی‌فهمید باید سر جایش بایستد یا از اول پخش کند.
  const togglePlay = () => {
    dispatch({ type: playing ? 'PAUSE' : 'RESUME' });
  };

  const metaScenario = scenario || scenes.find((s) => s.id === scenarioId) || null;
  const defaultCoverUri =
    'https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=1000&auto=format&fit=crop';
  const coverImage = metaScenario?.imageUri
    ? typeof metaScenario.imageUri === 'string'
      ? { uri: metaScenario.imageUri }
      : metaScenario.imageUri
    : { uri: defaultCoverUri };

  // ابعاد واقعی تصویر از خودِ تصویرِ لودشده خوانده می‌شود (نه با Image.getSize
  // که برای آدرس‌های سرور محلی می‌تواند بی‌صدا شکست بخورد) تا ارتفاع کادر با
  // نسبت واقعی تصویر یکی شود و هیچ بخشی از عرض آن بریده نشود.
  const handleCoverLoad = useCallback((event: any) => {
    const { width, height } = event?.nativeEvent?.source ?? {};
    if (width > 0 && height > 0) setImageAspectRatio(width / height);
  }, []);

  // ================= SPEAK-METHOD LESSON (LEARN -> PRACTICE -> APPLY -> SUMMARY) =================
  if (speakLessonMode && !showResult) {
    return (
      <View style={styles.container}>
        <AudioPlayer
          uri={speakAudioUri}
          shouldPlay={false}
          playbackRate={1.0}
          actionCommand={speakCmd}
          actionNonce={speakNonce}
          loadedRecordingPath={null}
          recordingProfile="speech"
          onRecordingMeter={(db, positionMs) =>
            speakAudioHandlersRef.current?.onRecordingMeter(db, positionMs)
          }
          onRecordingStatusUpdate={(status, filePath, mimeType) => {
            setSpeakCmd('none');
            speakAudioHandlersRef.current?.onRecordingStatus(status, filePath, mimeType);
          }}
          onPlaybackStatusUpdate={(status) => {
            speakAudioHandlersRef.current?.onPlaybackStatus(status);
          }}
        />
        <SpeakingLessonView
          sceneId={String(scenarioId ?? metaScenario?.id ?? '')}
          sceneTitle={metaScenario?.title || ''}
          sceneCategory={metaScenario?.category}
          coverImageUri={typeof coverImage === 'object' && 'uri' in coverImage ? coverImage.uri : undefined}
          seedLines={dialogueItems.slice(0, 6).map((d) => ({
            speaker: d.speaker,
            text: d.dialogue,
          }))}
          onExit={resetToHome}
          onOpenShadowing={() => {
            setSpeakCmd('none');
            setSpeakLessonMode(false);
            setInScene(true);
            dispatch({ type: 'START_SHADOWING', items: dialogueItems });
          }}
          onOpenPaywall={() => navigation.navigate('Paywall')}
          onPlayRemoteAudio={handleSpeakPlayRemoteAudio}
          onSpeakFallbackTTS={handleSpeakFallbackTTS}
          onStartRecord={handleSpeakStartRecord}
          onStopRecord={handleSpeakStopRecord}
          registerAudioHandlers={registerSpeakHandlers}
          rtl={language === 'fa'}
        />
      </View>
    );
  }

  // ================= SCENE OVERVIEW INTRO SCREEN =================
  if (!inScene) {
    return (
      <View style={styles.container}>
        <SceneIntroScreen
          scenario={scenario || metaScenario}
          dialogueItems={dialogueItems}
          coverImage={coverImage}
          screenHeight={screenHeight}
          showAllDialogues={showAllDialogues}
          onShowAllDialogues={() => setShowAllDialogues(true)}
          onClose={resetToHome}
          onEnterScene={handleEnterScene}
          onOpenGuide={handleOpenGuide}
          onOpenWarmUp={() => setWarmUpVisible(true)}
          onOpenLanguageLab={
            (scenario || metaScenario)?.id
              ? () =>
                  navigation.navigate('LanguageLab', {
                    scenarioId: (scenario || metaScenario)!.id,
                    openedAt: Date.now(),
                  })
              : undefined
          }
          audioPrep={audioPrep}
          onRetryAudio={() => setAudioPrepRun((n) => n + 1)}
          loadFailed={loadFailed}
          onRetryLoad={() => setLoadRun((n) => n + 1)}
          isLocked={isLocked}
          lockMessage={lockMessage}
          onOpenPaywall={() => navigation.navigate('Paywall')}
          linkedVideoClip={linkedVideoClip}
          onStartVideoClip={
            linkedVideoClip
              ? () => navigation.navigate('VideoClip', { clipId: linkedVideoClip.id, openedAt: Date.now() })
              : undefined
          }
          rtl={language === 'fa'}
          flowMode={flowMode}
          t={t}
        />
        <ShadowingGuideModal
          visible={guideModalVisible}
          onClose={handleCloseIntroGuide}
          language={language}
          initialMode={flowMode}
          onSelectMode={(mode) => setFlowMode(mode)}
          onOpenWarmUp={() => setWarmUpVisible(true)}
        />
        <VocalWarmUpModal
          visible={warmUpVisible}
          onClose={() => setWarmUpVisible(false)}
          rtl={language === 'fa'}
        />
      </View>
    );
  }

  // ================= SESSION RESULT SCREEN (SHOWN AFTER "FINISH SESSION") =================
  if (showResult) {
    return (
      <>
        <SessionResultScreen
          score={sessionScores.score}
          pronunciation={sessionScores.pronunciation}
          fluency={sessionScores.fluency}
          rhythm={sessionScores.rhythm}
          hasRecordings={sessionScores.hasEvaluations}
          lines={sessionResultLines}
          onPracticeAgain={restartLesson}
          onFinishLesson={handleFinishLesson}
        />
        <LessonCompleteModal
          visible={lessonCompleteVisible}
          onStartActiveRecall={() => {
            setLessonCompleteVisible(false);
            navigation.navigate('ActiveRecall', { scenarioId, openedAt: Date.now() });
          }}
          onListenPodcast={
            scenePodcastId
              ? () => {
                  setLessonCompleteVisible(false);
                  navigation.navigate('Podcast', { podcastId: scenePodcastId, openedAt: Date.now() });
                }
              : undefined
          }
          onStartQuiz={() => {
            setLessonCompleteVisible(false);
            navigation.navigate('SceneQuiz', { scenarioId });
          }}
          onStartAiConversation={() => {
            setLessonCompleteVisible(false);
            navigation.navigate('AIConversation', { scenarioId, sceneTitle: scenario?.title });
          }}
          onStartFreeSpeech={() => {
            setLessonCompleteVisible(false);
            navigation.navigate('FreeSpeech', {
              scenarioId,
              sceneTitle: scenario?.title,
              sceneLines: dialogueItems.map((d) => ({ speaker: d.speaker, text: d.dialogue })),
            });
          }}
          onPracticeAgain={() => {
            setLessonCompleteVisible(false);
            restartLesson();
          }}
          onBackHome={() => {
            setLessonCompleteVisible(false);
            resetToHome();
          }}
          onOpenPaywall={() => {
            setLessonCompleteVisible(false);
            navigation.navigate('Paywall');
          }}
          {...(() => {
            const available = scenes.filter((s) => !is4000WordsItem(s) && !s.isLocked && s.id !== scenarioId);
            const curIdx = scenes.findIndex((s) => s.id === scenarioId);
            const afterCur = curIdx >= 0 ? scenes.slice(curIdx + 1).find((s) => !is4000WordsItem(s) && !s.isLocked) : undefined;
            const nextSc = afterCur || available.find((s) => (s.progress || 0) < 100) || available[0];
            return nextSc
              ? {
                  nextSceneTitle: nextSc.title,
                  onNextLesson: () => {
                    setLessonCompleteVisible(false);
                    setShowResult(false);
                    setInScene(false);
                    navigation.navigate('Shadowing', { scenarioId: nextSc.id, returnTo });
                  },
                }
              : {};
          })()}
        />
      </>
    );
  }

  // ================= ACTIVE PRACTICE PLAYER SHEET =================
  const activeCameraTarget = dialogueItems[activeIndex]
    ? {
        x: dialogueItems[activeIndex].x,
        y: dialogueItems[activeIndex].y,
        hotspotId: dialogueItems[activeIndex].hotspotId,
      }
    : undefined;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent={true} />

      {/* موتور صدا — کاملاً imperative، هیچ UI ای رندر نمی‌کند. */}
      <AudioPlayer
        uri={jumpInOpen ? jumpInAudioUri : audioUri}
        shouldPlay={jumpInOpen || patternDrillOpen ? false : playing && !guideModalVisible}
        playbackRate={jumpInOpen || patternDrillOpen ? 1.0 : effectivePlaybackRate}
        actionCommand={jumpInOpen ? jumpInCmd : patternDrillOpen ? drillCmd : actionCommand}
        actionNonce={jumpInOpen ? jumpInNonce : patternDrillOpen ? drillNonce : audioNonce}
        loadedRecordingPath={jumpInOpen || patternDrillOpen ? null : playingRecordingUrl}
        recordingProfile={jumpInOpen || patternDrillOpen ? 'speech' : 'default'}
        onRecordingMeter={
          jumpInOpen
            ? (db, positionMs) => jumpInAudioHandlersRef.current?.onRecordingMeter(db, positionMs)
            : undefined
        }
        onRecordingStatusUpdate={(status, filePath, mimeType) => {
          if (jumpInOpen) {
            setJumpInCmd('none');
            jumpInAudioHandlersRef.current?.onRecordingStatus(status, filePath, mimeType);
            return;
          }
          if (patternDrillOpen) {
            setDrillCmd('none');
            drillAudioHandlersRef.current?.onRecordingStatus(status, filePath, mimeType);
            return;
          }
          handleRecordingStatus(status, filePath, mimeType);
        }}
        onRecordedPlaybackEnd={handleRecordedPlaybackEnd}
        onProgress={(positionSeconds, source) => {
          if (jumpInOpen) return;
          if (source === 'original') setMasterPositionSeconds(positionSeconds);
          else setRecordingPositionSeconds(positionSeconds);
        }}
        onPlaybackStatusUpdate={(status) => {
          if (jumpInOpen) {
            jumpInAudioHandlersRef.current?.onPlaybackStatus(status);
            return;
          }
          if (guideModalVisible) return;
          // صدای این خط تمام شد؛ حباب دیالوگ بالای سرش بسته شود — چه قرار
          // باشد خودکار برویم خط بعد چه نه.
          if (status === 'finished') {
            dispatch({ type: 'AUDIO_FINISHED' });

            // مرحله ۰ (شنیدن کل داستان سناریو): با مکث ۷۰۰ میلی‌ثانیه‌ای روان به جمله بعد می‌رویم
            if (activeStepIndex === 0 && autoMode && actionCommand !== 'start_record') {
              if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
              autoTimeoutRef.current = setTimeout(() => {
                handleNextDialogue();
              }, 700);
              return;
            }

            // مرحله ۱ (تکرار همزمان): پخش صدای این جمله تمام شد
            if (flowMode === 'smart_flow' && activeStepIndex === 1 && actionCommand !== 'start_record') {
              if (shadowPromptState === 'mumbling') {
                // زمزمه تمام شد؛ کاربر اکنون دکمه تایید یا تکرار زمزمه را در اختیار دارد
              } else {
                // همیشه از کاربر می‌پرسیم آماده است یا نه تا فقط با زدن دکمه شروع کند
                setShadowPromptState('waiting_ready');
              }
            }
          }
          // این جمله فایل صدا ندارد یا خطا داد: اگر موتور TTS سیستم موجود باشد
          // جمله را با صدای نیتیو دیوایس پخش می‌کنیم تا کاربر تجربه بدون نقصی داشته باشد.
          if (status === 'no_audio' || status === 'error') {
            const lineText = (currentDialogue.dialogue || '').trim();
            if (SystemTts && typeof SystemTts.speak === 'function' && lineText) {
              SystemTts.speak(lineText)
                .then((spoke: boolean) => {
                  if (spoke) {
                    dispatch({ type: 'AUDIO_FINISHED' });
                    if (activeStepIndex === 0 && autoMode && actionCommand !== 'start_record') {
                      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
                      autoTimeoutRef.current = setTimeout(() => {
                        handleNextDialogue();
                      }, 700);
                      return;
                    }
                    if (flowMode === 'smart_flow' && activeStepIndex === 1 && actionCommand !== 'start_record') {
                      setShadowPromptState('waiting_ready');
                    }
                  } else {
                    dispatch({ type: 'AUDIO_MISSING' });
                    if (autoMode && activeStepIndex === 0) {
                      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
                      autoTimeoutRef.current = setTimeout(() => {
                        handleNextDialogue();
                      }, 1200);
                    }
                  }
                })
                .catch(() => {
                  dispatch({ type: 'AUDIO_MISSING' });
                  if (autoMode && activeStepIndex === 0) {
                    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
                    autoTimeoutRef.current = setTimeout(() => {
                      handleNextDialogue();
                    }, 1200);
                  }
                });
              return;
            }

            dispatch({ type: 'AUDIO_MISSING' });
            if (autoMode && activeStepIndex === 0) {
              if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
              autoTimeoutRef.current = setTimeout(() => {
                handleNextDialogue();
              }, 1200);
            }
          }
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollablePlayerContainer}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        <SceneCameraHero
          coverImage={coverImage}
          onCoverLoad={handleCoverLoad}
          topViewHeight={topViewHeight}
          imageHeight={heroImageHeight}
          imageWidth={heroImageWidth}
          screenWidth={screenWidth}
          insetsTop={insets.top}
          activeTarget={activeCameraTarget}
          sceneFinished={sceneFinished}
          // با تعویض مرحله‌ی تمرین و همچنین شروع هر دور تکرار، دوربین دوباره
          // روی هات‌اسپات زوم می‌کند.
          refocusKey={isShadowingMode ? `${activeStepIndex}-${repeatCount}` : undefined}
          streakCount={streakCount}
          onStreakPress={() => setStreakInfoVisible(true)}
          onExit={resetToHome}
          bubbleSpeaker={currentDialogue.speaker}
          // در حالت اکسپلور همین جمله در کارت پایین هست؛ حباب روی تصویر فقط تکرارش بود
          // و صورت شخصیت‌ها را می‌پوشاند.
          bubbleText={undefined}
          bubbleContent={
            isShadowingMode && textDisplayMode === 'bubble' ? (
              <DialogueSentenceContent
                compact
                activeStepIndex={activeStepIndex}
                currentDialogue={currentDialogue}
                textRevealed={textRevealed}
                masterPositionSeconds={masterPositionSeconds}
              />
            ) : undefined
          }
          bubbleVisible={bubbleVisible}
          shadowOverlayState={
            flowMode === 'smart_flow' &&
            activeStepIndex === 1 &&
            (shadowPromptState === 'waiting_ready' || shadowPromptState === 'mumbling' || shadowPromptState === 'countdown')
              ? shadowPromptState
              : 'idle'
          }
          countdownNum={countdownNum}
          onConfirmReady={handleConfirmReady}
          onStartMumbling={handleStartMumbling}
          language={language}
          rtl={language === 'fa'}
          isShadowingMode={isShadowingMode}
          onFinishAndReport={() => goToNextStep(true)}
          onOpenSettings={() => setSettingsModalVisible(true)}
          hotspotProgressLabel={
            isShadowingMode
              ? language === 'fa'
                ? `بخش ${activeHotspotIndex + 1} از ${Math.max(1, sceneHotspots.length)} · جمله ${activeIndex + 1}`
                : `Part ${activeHotspotIndex + 1}/${Math.max(1, sceneHotspots.length)} · Line ${activeIndex + 1}`
              : undefined
          }
          speakerBadgeLabel={isShadowingMode ? currentDialogue.speaker || undefined : undefined}
        />

        {/* Bottom Sheet Dialogue Card */}
        <View
          style={[
            styles.playerSheet,
            // در حالت اکسپلور (قبل از ورود به تمرین) نوار ثابت پایین وجود ندارد،
            // پس خودِ کارت باید فاصله‌ی امن پایین صفحه (دکمه‌ی خانه/نوار حرکتی) را
            // رعایت کند وگرنه دکمه‌ی «شروع تمرین» زیرش پنهان می‌شود.
            (!isShadowingMode || jumpInOpen) && { paddingBottom: Math.max(insets.bottom, 16) + 16 },
            (!isShadowingMode || jumpInOpen) && styles.playerSheetExplore,
          ]}
        >
          <View style={styles.dragHandle} />

          {/* موقتاً غیرفعال شده: دکمه ورود به صحنه و مشارکت زنده با AI
          {dialogueItems.length > 0 && !jumpInOpen && (
            <TouchableOpacity
              style={styles.jumpInBtn}
              activeOpacity={0.85}
              onPress={() => {
                if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
                dispatch({ type: 'PAUSE' });
                setJumpInCmd('none');
                setJumpInAudioUri(null);
                setJumpInOpen(true);
              }}
            >
              <Text style={styles.jumpInBtnText}>ورود به صحنه و مشارکت زنده</Text>
            </TouchableOpacity>
          )}
          */}

          {jumpInOpen ? (
            <SceneJumpInCard
              scenarioId={String(scenarioId ?? scenario?.id ?? '')}
              sceneTitle={scenario?.title}
              sceneCategory={scenario?.category}
              seedLines={dialogueItems
                .slice(0, activeIndex + 1)
                .map((d) => ({ speaker: d.speaker, text: d.dialogue }))}
              onClose={() => {
                setJumpInCmd('none');
                setJumpInOpen(false);
              }}
              onOpenPaywall={() => {
                setJumpInOpen(false);
                navigation.navigate('Paywall');
              }}
              onPlayAudio={(uri) => {
                setJumpInAudioUri(uri);
                setJumpInCmd('play_original');
                setJumpInNonce((n) => n + 1);
              }}
              onStartRecord={() => {
                setJumpInCmd('start_record');
                setJumpInNonce((n) => n + 1);
              }}
              onStopRecord={() => {
                setJumpInCmd('stop_record');
                setJumpInNonce((n) => n + 1);
              }}
              registerAudioHandlers={registerJumpInHandlers}
            />
          ) : !isShadowingMode ? (
            <SceneExploreMode
              currentDialogue={currentDialogue}
              sceneHotspots={sceneHotspots}
              activeHotspotIndex={activeHotspotIndex}
              onGoToHotspot={goToHotspot}
              onStartShadowing={() => dispatch({ type: 'START_SHADOWING', items: dialogueItems })}
              onPlayLine={handleReplay}
              rtl={language === 'fa'}
              t={t}
            />
          ) : (
            <ShadowingPracticePanel
              language={language}
              t={t}
              accentColor={stepAccentColor}
              accentLightColor={stepAccentLightColor}
              activeStepIndex={activeStepIndex}
              onChangeStep={requestStepChange}
              flowMode={flowMode}
              onChangeFlowMode={setFlowMode}
              smartPhase={smartPhase}
              currentDialogue={currentDialogue}
              playing={playing}
              actionCommand={actionCommand}
              onOpenLeitner={() => navigation.navigate('Leitner')}
              onOpenRecordings={() => navigation.navigate('MyRecordings')}
              saveState={saveState}
              savedFileName={savedFileName}
              evaluation={currentEvaluation}
              evalState={currentEvalState}
              evalError={currentEvalError}
              onScoreCurrentLine={scoreCurrentLine}
              // ---- ضبط‌ها ----
              recordedLines={recordedLineNumbers}
              passedLines={Object.entries(evaluations)
                .filter(([, ev]) => ev && !ev.is_estimated && ev.overall_score >= 70)
                .map(([idx]) => Number(idx))}
              hasRecordingForCurrentLine={!!recordings[activeIndex]}
              onPlayMyRecording={() => playRecordingOfLine(activeIndex)}
              onPlayRecordingOfLine={playRecordingOfLine}
              onPlayOriginal={playOriginalOfLine}
              onPlayAllRecordings={playAllRecordings}
              onStopPlayAll={stopPlayAll}
              isPlayingAll={playAllQueue.length > 0}
              dialogueLines={dialogueLineLabels}
              activeLineIndex={activeIndex}
              onSelectLine={selectLine}
              // ---- مخفی‌کردن متن ----
              textRevealed={textRevealed}
              onToggleRevealText={toggleRevealText}
              recordingUnavailable={!canRecord}
              repeatCount={repeatCount}
              totalRepeats={targetRepeats}
              autoRepeat={isAutoStep}
              completedSteps={completedSteps}
              onNextStep={() => goToNextStep(true)}
              masterPositionSeconds={masterPositionSeconds}
              recordingPositionSeconds={recordingPositionSeconds}
              textDisplayMode={textDisplayMode}
              onChangeTextDisplayMode={setTextDisplayMode}
              shadowPromptState={shadowPromptState}
              countdownNum={countdownNum}
              onConfirmReady={handleConfirmReady}
              onStartMumbling={handleStartMumbling}
              onStartRecord={() => {
                if (requireAuthForSecondScene()) return;
                dispatch({ type: 'START_RECORD', withReference: false });
              }}
              onStopRecord={handleStopRecord}
              onReplayCurrent={handleReplayCurrent}
              onListenAndRecord={handleListenAndRecord}
              onNextLine={() => selectLine(activeIndex + 1)}
              hasNextLine={activeIndex + 1 < dialogueItems.length}
              onOpenGuide={handleOpenGuide}
              onOpenSettings={() => setSettingsModalVisible(true)}
              onSpeakChunk={(chunk) => {
                dispatch({ type: 'PAUSE' });
                if (SystemTts && typeof SystemTts.stop === 'function') {
                  SystemTts.stop().catch(() => {});
                }
                if (SystemTts && typeof SystemTts.speak === 'function') {
                  SystemTts.speak(chunk).catch(() => {});
                }
              }}
            />
          )}

          {isShadowingMode && !jumpInOpen && dialogueItems.length > 0 && (
            <View style={styles.speakActionsRow}>
              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.hotspotSelfCheckBar, styles.speakActionBtn]}
                onPress={() => {
                  dispatch({ type: 'PAUSE' });
                  setPatternDrillOpen(true);
                }}
              >
                <Text style={styles.hotspotSelfCheckText}>
                  {language === 'fa' ? 'تمرین الگو (Speak)' : 'Pattern Drill'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.82}
                style={[styles.hotspotSelfCheckBar, styles.speakActionBtn]}
                onPress={() => {
                  if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
                  dispatch({ type: 'PAUSE' });
                  setJumpInCmd('none');
                  setJumpInAudioUri(null);
                  setJumpInOpen(true);
                }}
              >
                <Text style={styles.hotspotSelfCheckText}>
                  {language === 'fa' ? 'مکالمه زنده (Apply)' : 'Live AI Roleplay'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {isShadowingMode && !jumpInOpen && dialogueItems.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.82}
              style={styles.hotspotSelfCheckBar}
              onPress={() => setHotspotSelfCheckOpen(true)}
            >
              <Text style={styles.hotspotSelfCheckText}>
                {language === 'fa'
                  ? `مرور کل بخش ${activeHotspotIndex + 1} (بدون نمره)`
                  : `Practice Part ${activeHotspotIndex + 1} (No Score)`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* نوار ثابت پایین: هیچ‌وقت با اسکرول‌شدنِ لیست جمله‌ها ناپدید نمی‌شود. */}
      {isShadowingMode && !jumpInOpen && (
        <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <PlayerControlsBar
            activeStepIndex={activeStepIndex}
            accentColor={stepAccentColor}
            playing={playing}
            actionCommand={actionCommand}
            onStartRecord={(withReference) => {
              if (requireAuthForSecondScene()) return;
              dispatch({ type: 'START_RECORD', withReference });
            }}
            onStopRecord={() => dispatch({ type: 'STOP_RECORD' })}
            playbackRate={effectivePlaybackRate}
            isSpeedLadder={speedMode === 'ladder'}
            toggleSpeed={toggleSpeed}
            togglePlay={togglePlay}
            onPrevDialogue={handlePrevDialogue}
            onNextDialogue={handleNextDialogue}
            onReplay={handleReplay}
            hasRecordingForCurrentLine={!!recordings[activeIndex]}
            onPlayMyRecording={() => playRecordingOfLine(activeIndex)}
            rtl={language === 'fa'}
            flowMode={flowMode}
          />
          {lineAudioMissing && <Text style={styles.noAudioHint}>{t('lineHasNoAudio')}</Text>}
          {activeStepIndex === 2 && canRecord && (
            <Text style={[styles.recordHint, { color: stepAccentColor }]}>
              {actionCommand === 'start_record'
                ? t('tapToStopRecord')
                : playing
                ? (language === 'fa' ? 'در حال پخش جمله... گوش دهید 🎧' : 'Playing sentence... Listen 🎧')
                : (language === 'fa' ? 'نوبت شماست! برای ضبط لمس کنید 🎙️' : t('tapToRecord'))}
            </Text>
          )}
        </View>
      )}

      <StreakInfoModal
        visible={streakInfoVisible}
        onClose={() => setStreakInfoVisible(false)}
        streak={streakCount}
        freezes={streakFreezes}
      />

      <ShadowingGuideModal
        visible={guideModalVisible}
        onClose={handleCloseGuide}
        language={language}
        initialMode={flowMode}
        onSelectMode={(mode) => setFlowMode(mode)}
        onOpenWarmUp={() => setWarmUpVisible(true)}
      />

      <VocalWarmUpModal
        visible={warmUpVisible}
        onClose={() => setWarmUpVisible(false)}
        rtl={language === 'fa'}
      />

      <PracticeSettingsModal
        visible={settingsModalVisible}
        onClose={() => setSettingsModalVisible(false)}
        rtl={language === 'fa'}
        flowMode={flowMode}
        onChangeFlowMode={setFlowMode}
        textDisplayMode={textDisplayMode}
        onChangeTextDisplayMode={setTextDisplayMode}
        repeatsPerStep={repeatsPerStep}
        onChangeRepeatsPerStep={setRepeatsPerStep}
        progressiveShadowing={progressiveShadowing}
        onToggleProgressiveShadowing={setProgressiveShadowing}
        showProsodyGuide={showProsodyGuide}
        onToggleProsodyGuide={setShowProsodyGuide}
        onOpenGuide={handleOpenGuide}
        onOpenWarmUp={() => setWarmUpVisible(true)}
      />

      <FullSceneSelfCheckModal
        visible={hotspotSelfCheckOpen}
        onClose={() => setHotspotSelfCheckOpen(false)}
        title={scenario?.title}
        lines={dialogueItems.map((d, idx) => ({
          id: d.id || String(idx),
          speaker: d.speaker,
          english: d.dialogue,
          persian: d.translation,
          audioUrl: d.audioUrl,
        }))}
        hotspots={sceneHotspots
          .map((hs, idx) => ({
            id: hs.id || String(idx),
            title:
              hs.speaker ||
              (language === 'fa' ? `بخش ${idx + 1}` : `Part ${idx + 1}`),
            lines: dialogueItems
              .filter((d) => d.hotspotId === hs.id)
              .map((d, li) => ({
                id: d.id || `${hs.id}-${li}`,
                speaker: d.speaker,
                english: d.dialogue,
                persian: d.translation,
                audioUrl: d.audioUrl,
              })),
          }))
          .filter((g) => g.lines.length > 0)}
        initialHotspotIndex={activeHotspotIndex}
        rtl={language === 'fa'}
      />

      <PatternDrillModal
        visible={patternDrillOpen}
        onClose={() => {
          setDrillCmd('none');
          setPatternDrillOpen(false);
        }}
        dialogueItems={dialogueItems}
        onSpeakText={(txt) => {
          if (SystemTts && typeof SystemTts.stop === 'function') {
            SystemTts.stop().catch(() => {});
          }
          if (SystemTts && typeof SystemTts.speak === 'function') {
            SystemTts.speak(txt).catch(() => {});
          }
        }}
        onStartRecord={() => {
          setDrillCmd('start_record');
          setDrillNonce((n) => n + 1);
        }}
        onStopRecord={() => {
          setDrillCmd('stop_record');
          setDrillNonce((n) => n + 1);
        }}
        registerAudioHandlers={registerDrillHandlers}
        rtl={language === 'fa'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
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
  speakActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  speakActionBtn: {
    flex: 1,
    marginTop: 0,
  },
  noAudioHint: {
    color: '#DC2626',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 4,
  },
  recordHint: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 4,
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
