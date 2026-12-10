import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  NativeModules,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  FlaskConical,
  Layers,
  Lightbulb,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { useLanguage } from '../../data/i18n';
import { useScenes } from '../../data/ScenesContext';
import { absUrl } from '../../api/config';
import { markDailyFlowStep } from '../../data/dailyFlow';
import { WordDictionaryModal } from '../../components/WordDictionaryModal';
import { FullSceneSelfCheckModal } from '../../components/FullSceneSelfCheckModal';
import { is4000WordsItem } from '../../api/scenes';
import {
  expandScenarioToDialogueItems,
  type Scenario,
} from '../../data/scenarios';
import {
  buildPyramidFromScenario,
  LAB_PACKS,
  type LabLevel,
  type LabPack,
  type PyramidStep,
} from '../../data/languageLabData';

const { SystemTts } = NativeModules;
const STORAGE_KEY = '@language_lab_mastered_v1';

type PauseSpeed = 'short' | 'medium' | 'long';
type PracticePhase = 'idle' | 'listen' | 'repeat' | 'paused' | 'pack_done';

const PAUSE_CONFIG: Record<PauseSpeed, { perWordMs: number; baseMs: number; minMs: number }> = {
  short: { perWordMs: 450, baseMs: 1200, minMs: 2800 },
  medium: { perWordMs: 700, baseMs: 1800, minMs: 4000 },
  long: { perWordMs: 1050, baseMs: 2600, minMs: 5500 },
};

const LEVEL_BADGE: Record<LabLevel, { bg: string; labelKey: string }> = {
  starter: { bg: COLORS.levelStarterBg, labelKey: 'levelStarter' },
  beginner: { bg: COLORS.levelBeginnerBg, labelKey: 'levelBeginner' },
  intermediate: { bg: '#4F7CF7', labelKey: 'levelIntermediate' },
  advanced: { bg: COLORS.levelAdvancedBg, labelKey: 'levelAdvanced' },
};

/**
 * Renders the step text while highlighting newly added words in primary color
 * so the learner's eye immediately spots how the sentence expanded.
 */
function HighlightedStepText({
  step,
  isActive,
}: {
  step: PyramidStep;
  isActive: boolean;
}) {
  const { text, addedText } = step;
  if (!isActive || !addedText || addedText.includes('...')) {
    return (
      <Text style={[styles.stepText, isActive && styles.stepTextActive]}>
        {text}
      </Text>
    );
  }
  const idx = text.toLowerCase().indexOf(addedText.toLowerCase());
  if (idx === -1) {
    return (
      <Text style={[styles.stepText, isActive && styles.stepTextActive]}>
        {text}
      </Text>
    );
  }
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + addedText.length);
  const after = text.slice(idx + addedText.length);

  return (
    <Text style={[styles.stepText, styles.stepTextActive]}>
      {before}
      <Text style={styles.stepTextAdded}>{match}</Text>
      {after}
    </Text>
  );
}

export const LanguageLabScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();
  const { scenes, getScene } = useScenes();
  const rtl = language === 'fa';

  const paramScenarioId: string | undefined = route.params?.scenarioId;

  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [selectedPack, setSelectedPack] = useState<LabPack | null>(null);
  const [activeTab, setActiveTab] = useState<'curated' | 'scenes'>('curated');
  const [sceneSearch, setSceneSearch] = useState('');
  const [loadingScene, setLoadingScene] = useState(false);
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<PracticePhase>('idle');
  const [pauseSpeed, setPauseSpeed] = useState<PauseSpeed>('medium');
  const [autoRunning, setAutoRunning] = useState(false);
  const [lookupWord, setLookupWord] = useState<string | null>(null);
  const [selfCheckOpen, setSelfCheckOpen] = useState(false);

  const runTokenRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatBarAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMasteredIds(parsed);
      })
      .catch(() => {});
  }, []);

  const markSentenceMastered = useCallback((sentenceId: string) => {
    markDailyFlowStep('lab');
    setMasteredIds((prev) => {
      if (prev.includes(sentenceId)) return prev;
      const next = [...prev, sentenceId];
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const stopPlayback = useCallback(() => {
    runTokenRef.current += 1;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    repeatBarAnim.stopAnimation();
    repeatBarAnim.setValue(0);
    if (SystemTts && typeof SystemTts.stop === 'function') {
      SystemTts.stop().catch(() => {});
    }
  }, [repeatBarAnim]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        stopPlayback();
        setAutoRunning(false);
        setPhase('idle');
      };
    }, [stopPlayback])
  );

  const totalSentences = useMemo(
    () => LAB_PACKS.reduce((sum, p) => sum + p.sentences.length, 0),
    []
  );

  const currentSentence = selectedPack ? selectedPack.sentences[sentenceIdx] : undefined;

  const speakText = useCallback(async (text: string): Promise<void> => {
    if (SystemTts && typeof SystemTts.speak === 'function') {
      try {
        await SystemTts.speak(text);
        return;
      } catch {
        // fallback below
      }
    }
    const wordCount = text.trim().split(/\s+/).length;
    await new Promise<void>((r) => setTimeout(r, Math.max(1200, wordCount * 380)));
  }, []);

  const runStepCycle = useCallback(
    async (pack: LabPack, sIdx: number, stIdx: number, continuous: boolean) => {
      const sentence = pack.sentences[sIdx];
      if (!sentence) return;
      const step = sentence.steps[stIdx];
      if (!step) return;

      stopPlayback();
      const token = runTokenRef.current;

      setSentenceIdx(sIdx);
      setStepIdx(stIdx);
      setAutoRunning(continuous);
      setPhase('listen');

      await speakText(step.text);
      if (runTokenRef.current !== token) return;

      const words = step.text.trim().split(/\s+/).length;
      const cfg = PAUSE_CONFIG[pauseSpeed];
      const repeatMs = Math.max(cfg.minMs, words * cfg.perWordMs + cfg.baseMs);

      setPhase('repeat');
      repeatBarAnim.setValue(1);
      Animated.timing(repeatBarAnim, {
        toValue: 0,
        duration: repeatMs,
        useNativeDriver: false,
      }).start();

      timerRef.current = setTimeout(() => {
        if (runTokenRef.current !== token) return;

        if (!continuous) {
          setPhase('idle');
          return;
        }

        const nextStep = stIdx + 1;
        if (nextStep < sentence.steps.length) {
          runStepCycle(pack, sIdx, nextStep, true);
          return;
        }

        // Completed all 4 steps of this sentence!
        markSentenceMastered(sentence.id);

        const nextSentence = sIdx + 1;
        if (nextSentence < pack.sentences.length) {
          runStepCycle(pack, nextSentence, 0, true);
        } else {
          setAutoRunning(false);
          setPhase('pack_done');
        }
      }, repeatMs);
    },
    [stopPlayback, speakText, pauseSpeed, repeatBarAnim, markSentenceMastered]
  );

  const handleOpenPack = (pack: LabPack) => {
    stopPlayback();
    setSelectedPack(pack);
    setSentenceIdx(0);
    setStepIdx(0);
    setAutoRunning(false);
    setPhase('idle');
  };

  const handleOpenScenario = useCallback(
    async (sc: Scenario) => {
      stopPlayback();
      let full = sc;
      if (expandScenarioToDialogueItems(full).length === 0) {
        setLoadingScene(true);
        try {
          const fetched = await getScene(sc.id);
          if (fetched) full = fetched;
        } catch {
          return;
        } finally {
          setLoadingScene(false);
        }
      }
      const pack = buildPyramidFromScenario(full);
      if (pack.sentences.length === 0) return;
      setSelectedPack(pack);
      setSentenceIdx(0);
      setStepIdx(0);
      setAutoRunning(false);
      setPhase('idle');
    },
    [stopPlayback, getScene]
  );

  useEffect(() => {
    if (!paramScenarioId) return;
    let cancelled = false;
    const found = scenes.find((s) => s.id === String(paramScenarioId));
    const load = async () => {
      setLoadingScene(true);
      try {
        const full =
          found && expandScenarioToDialogueItems(found).length > 0
            ? found
            : await getScene(String(paramScenarioId));
        if (cancelled || !full) return;
        const pack = buildPyramidFromScenario(full);
        if (pack.sentences.length > 0) {
          stopPlayback();
          setSelectedPack(pack);
          setSentenceIdx(0);
          setStepIdx(0);
          setAutoRunning(false);
          setPhase('idle');
        }
      } finally {
        if (!cancelled) setLoadingScene(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [paramScenarioId, scenes, getScene, stopPlayback]);

  const regularScenes = useMemo(() => {
    const q = sceneSearch.trim().toLowerCase();
    return scenes
      .filter((s) => !is4000WordsItem(s) && !s.isLocked)
      .filter((s) => {
        if (!q) return true;
        return (
          (s.title || '').toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q)
        );
      });
  }, [scenes, sceneSearch]);

  const handleToggleAuto = () => {
    if (!selectedPack) return;
    if (autoRunning) {
      stopPlayback();
      setAutoRunning(false);
      setPhase('paused');
    } else {
      runStepCycle(selectedPack, sentenceIdx, stepIdx, true);
    }
  };

  const handleReplayStep = () => {
    if (!selectedPack) return;
    runStepCycle(selectedPack, sentenceIdx, stepIdx, autoRunning);
  };

  const handleSelectStep = (idx: number) => {
    if (!selectedPack) return;
    runStepCycle(selectedPack, sentenceIdx, idx, false);
  };

  const handlePrevSentence = () => {
    if (!selectedPack || sentenceIdx <= 0) return;
    const prev = sentenceIdx - 1;
    if (autoRunning) {
      runStepCycle(selectedPack, prev, 0, true);
    } else {
      stopPlayback();
      setSentenceIdx(prev);
      setStepIdx(0);
      setPhase('idle');
    }
  };

  const handleNextSentence = () => {
    if (!selectedPack) return;
    if (currentSentence) markSentenceMastered(currentSentence.id);
    if (sentenceIdx + 1 < selectedPack.sentences.length) {
      const next = sentenceIdx + 1;
      if (autoRunning) {
        runStepCycle(selectedPack, next, 0, true);
      } else {
        stopPlayback();
        setSentenceIdx(next);
        setStepIdx(0);
        setPhase('idle');
      }
    } else {
      stopPlayback();
      setAutoRunning(false);
      setPhase('pack_done');
    }
  };

  const fullSentenceText =
    currentSentence && currentSentence.steps.length > 0
      ? currentSentence.steps[currentSentence.steps.length - 1].text
      : '';
  const tappableWords = useMemo(() => {
    if (!fullSentenceText) return [];
    const seen = new Set<string>();
    return fullSentenceText
      .split(/\s+/)
      .map((w) => w.replace(/^[^a-zA-Z']+|[^a-zA-Z']+$/g, ''))
      .filter((w) => {
        const low = w.toLowerCase();
        if (low.length < 3 || seen.has(low)) return false;
        seen.add(low);
        return true;
      });
  }, [fullSentenceText]);

  // --- LOADING SCENARIO VIEW ---
  if (loadingScene && !selectedPack) {
    return (
      <View style={[styles.screen, styles.centerContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={[styles.headerSub, { marginTop: 12 }]}>{t('labLoadingScene')}</Text>
      </View>
    );
  }

  // --- PACK SELECTION VIEW ---
  if (!selectedPack) {
    const masteredCount = masteredIds.length;
    const pct = totalSentences > 0 ? Math.round((masteredCount / totalSentences) * 100) : 0;

    return (
      <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
        <View style={[styles.headerRow, rtl && styles.rowReverse]}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
          >
            {rtl ? <ArrowRight color={COLORS.text} size={20} /> : <ArrowLeft color={COLORS.text} size={20} />}
          </TouchableOpacity>
          <View style={[styles.headerTextCol, rtl && styles.alignEnd]}>
            <Text style={styles.headerTitle}>{t('languageLabTitle')}</Text>
            <Text style={styles.headerSub}>
              {activeTab === 'scenes'
                ? rtl
                  ? 'تکرار پله‌به‌پله از دل صحنه‌های واقعی'
                  : 'Step-by-step drills from real scenes'
                : t('languageLabSub')}
            </Text>
          </View>
          <View style={styles.headerBadgeCircle}>
            {activeTab === 'scenes' ? (
              <Clapperboard color="#FF4D15" size={18} />
            ) : (
              <FlaskConical color="#FF4D15" size={18} />
            )}
          </View>
        </View>

        {/* Source Switcher: Curated Packs vs Shadowing Scenes */}
        <View style={[styles.tabRow, rtl && styles.rowReverse]}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'curated' && styles.tabBtnActive]}
            onPress={() => setActiveTab('curated')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'curated' && styles.tabBtnTextActive]}>
              {t('labTabCurated')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'scenes' && styles.tabBtnActive]}
            onPress={() => setActiveTab('scenes')}
          >
            <Text style={[styles.tabBtnText, activeTab === 'scenes' && styles.tabBtnTextActive]}>
              {t('labTabScenes')}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={[styles.packListContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {activeTab === 'curated' ? (
            <>
              <View style={styles.heroCard}>
                <View style={[styles.heroTopRow, rtl && styles.rowReverse]}>
                  <View style={styles.heroIconWrap}>
                    <Sparkles color={COLORS.primary} size={20} />
                  </View>
                  <Text style={[styles.heroProgressText, { textAlign: rtl ? 'right' : 'left' }]}>
                    {t('labMasteredProgress')
                      .replace('{done}', String(masteredCount))
                      .replace('{total}', String(totalSentences))}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>
              </View>

              {LAB_PACKS.map((pack) => {
                const doneInPack = pack.sentences.filter((s) => masteredIds.includes(s.id)).length;
                const badge = LEVEL_BADGE[pack.level];
                return (
                  <TouchableOpacity
                    key={pack.id}
                    style={styles.packCard}
                    activeOpacity={0.85}
                    onPress={() => handleOpenPack(pack)}
                  >
                    <View style={[styles.packRow, rtl && styles.rowReverse]}>
                      <View style={styles.packEmojiBox}>
                        <Text style={styles.packEmoji}>{pack.emoji}</Text>
                      </View>
                      <View style={[styles.packBody, rtl && styles.alignEnd]}>
                        <View style={[styles.packTitleRow, rtl && styles.rowReverse]}>
                          <Text style={styles.packTitle}>
                            {rtl ? pack.titleFa : pack.titleEn}
                          </Text>
                          <View style={[styles.levelPill, { backgroundColor: badge.bg }]}>
                            <Text style={styles.levelPillText}>{t(badge.labelKey)}</Text>
                          </View>
                        </View>
                        <Text
                          style={[styles.packSubtitle, { textAlign: rtl ? 'right' : 'left' }]}
                          numberOfLines={2}
                        >
                          {pack.subtitleFa}
                        </Text>
                        <Text style={styles.packMeta}>
                          {doneInPack}/{pack.sentences.length}{' '}
                          {rtl ? 'جمله تکمیل‌شده' : 'completed'}
                        </Text>
                      </View>
                      {rtl ? (
                        <ChevronLeft color={COLORS.muted} size={20} />
                      ) : (
                        <ChevronRight color={COLORS.muted} size={20} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </>
          ) : (
            <>
              <View style={[styles.sceneIntroBanner, rtl && styles.rowReverse]}>
                <View style={styles.sceneIntroIconCircle}>
                  <Sparkles color="#0E7C5B" size={18} />
                </View>
                <Text style={[styles.sceneIntroText, { textAlign: rtl ? 'right' : 'left' }]}>
                  {rtl
                    ? 'جملات طولانی هر صحنه شادوئینگ را قبل از تمرین اصلی، پله‌به‌پله در دهان بچرخان.'
                    : 'Practice long lines from real scenes step by step before full shadowing.'}
                </Text>
              </View>

              <View style={[styles.searchBox, rtl && styles.rowReverse]}>
                <Search color={COLORS.muted} size={17} />
                <TextInput
                  style={[styles.searchInput, { textAlign: rtl ? 'right' : 'left' }]}
                  value={sceneSearch}
                  onChangeText={setSceneSearch}
                  placeholder={t('labSearchScenes')}
                  placeholderTextColor={COLORS.muted}
                />
                {!!sceneSearch && (
                  <TouchableOpacity onPress={() => setSceneSearch('')} hitSlop={8}>
                    <X color={COLORS.muted} size={16} />
                  </TouchableOpacity>
                )}
              </View>

              {regularScenes.slice(0, 60).map((sc) => {
                const lvl = (sc.level || 'beginner').toLowerCase() as LabLevel;
                const badge = LEVEL_BADGE[lvl] || LEVEL_BADGE.beginner;
                const isSoftCoral = lvl === 'starter' || lvl === 'beginner';
                const linesCount = sc.sentencesCount || 0;
                const imgSource =
                  typeof sc.imageUri === 'string' && sc.imageUri.trim().length > 0
                    ? { uri: absUrl(sc.imageUri) }
                    : typeof sc.imageUri === 'number'
                    ? sc.imageUri
                    : null;
                return (
                  <TouchableOpacity
                    key={sc.id}
                    style={styles.packCard}
                    activeOpacity={0.85}
                    onPress={() => handleOpenScenario(sc)}
                  >
                    <View style={[styles.packRow, rtl && styles.rowReverse]}>
                      {imgSource ? (
                        <Image source={imgSource} style={styles.sceneThumb} />
                      ) : (
                        <View style={styles.packEmojiBox}>
                          <Text style={styles.packEmoji}>🎬</Text>
                        </View>
                      )}
                      <View style={[styles.packBody, { gap: 6 }]}>
                        <View style={[styles.sceneMetaRow, rtl && styles.rowReverse]}>
                          <View
                            style={[
                              styles.sceneLevelPill,
                              { backgroundColor: isSoftCoral ? '#FFF0EB' : '#E9F7F1' },
                            ]}
                          >
                            <Text
                              style={[
                                styles.sceneLevelPillText,
                                { color: isSoftCoral ? '#FF4D15' : '#0E7C5B' },
                              ]}
                            >
                              {t(badge.labelKey)}
                            </Text>
                          </View>
                          {linesCount > 0 && (
                            <Text style={styles.sceneLineCount}>
                              {rtl ? `${linesCount} جمله` : `${linesCount} lines`}
                            </Text>
                          )}
                        </View>

                        <Text style={styles.packTitle} numberOfLines={1}>
                          {sc.title}
                        </Text>

                        <View style={[styles.sceneActionRow, rtl && styles.rowReverse]}>
                          <Text style={styles.sceneStartText}>
                            {rtl ? 'شروع تمرین پله‌ای' : 'Start pyramid drill'}
                          </Text>
                          {rtl ? (
                            <ChevronLeft color="#6B6560" size={16} />
                          ) : (
                            <ChevronRight color="#6B6560" size={16} />
                          )}
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  // --- PACK COMPLETE VIEW ---
  if (phase === 'pack_done') {
    return (
      <View style={[styles.screen, styles.centerContainer, { paddingTop: insets.top }]}>
        <View style={styles.doneCard}>
          <View style={styles.doneIconCircle}>
            <Award color={COLORS.primary} size={36} />
          </View>
          <Text style={styles.doneTitle}>{t('labPackCompleteTitle')}</Text>
          <Text style={styles.doneSub}>{t('labPackCompleteSub')}</Text>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => runStepCycle(selectedPack, 0, 0, true)}
            activeOpacity={0.85}
          >
            <RotateCcw color={COLORS.white} size={18} />
            <Text style={styles.primaryBtnText}>{t('labPracticeAgain')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => {
              stopPlayback();
              setSelectedPack(null);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryBtnText}>{t('labBackToPacks')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // --- FOCUSED PYRAMID PRACTICE VIEW ---
  const isMastered = currentSentence ? masteredIds.includes(currentSentence.id) : false;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={[styles.practiceTopBar, rtl && styles.rowReverse]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            stopPlayback();
            setAutoRunning(false);
            if (paramScenarioId) {
              navigation.goBack();
            } else {
              setSelectedPack(null);
            }
          }}
        >
          {rtl ? <ArrowRight color={COLORS.text} size={20} /> : <ArrowLeft color={COLORS.text} size={20} />}
        </TouchableOpacity>
        <View style={styles.practiceHeaderCenter}>
          <Text style={styles.practicePackTitle} numberOfLines={1}>
            {selectedPack.emoji} {rtl ? selectedPack.titleFa : selectedPack.titleEn}
          </Text>
          <Text style={styles.practiceCounter}>
            {sentenceIdx + 1} / {selectedPack.sentences.length}
          </Text>
        </View>
        <View style={styles.masteredBadgeWrap}>
          {isMastered && <CheckCircle2 color={COLORS.success} size={20} />}
        </View>
        <TouchableOpacity
          style={styles.selfCheckPill}
          onPress={() => {
            stopPlayback();
            setAutoRunning(false);
            setSelfCheckOpen(true);
          }}
          activeOpacity={0.8}
        >
          <Layers size={14} color="#0E7C5B" />
          <Text style={styles.selfCheckPillText}>
            {rtl ? 'گفتن کل صحنه' : 'Self-Check'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Pause Speed Selector */}
      <View style={[styles.speedRow, rtl && styles.rowReverse]}>
        <Text style={styles.speedLabel}>{t('labPauseLabel')}</Text>
        {(['short', 'medium', 'long'] as PauseSpeed[]).map((sp) => {
          const on = pauseSpeed === sp;
          const labelKey =
            sp === 'short' ? 'labPauseShort' : sp === 'medium' ? 'labPauseMedium' : 'labPauseLong';
          return (
            <TouchableOpacity
              key={sp}
              style={[styles.speedChip, on && styles.speedChipActive]}
              onPress={() => setPauseSpeed(sp)}
            >
              <Text style={[styles.speedChipText, on && styles.speedChipTextActive]}>
                {t(labelKey)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[styles.practiceScroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Phase Banner */}
        <View
          style={[
            styles.phaseBanner,
            phase === 'listen' && styles.phaseBannerListen,
            phase === 'repeat' && styles.phaseBannerRepeat,
          ]}
        >
          <View style={[styles.phaseTopRow, rtl && styles.rowReverse]}>
            {phase === 'listen' ? (
              <Volume2 color={COLORS.info} size={18} />
            ) : phase === 'repeat' ? (
              <Mic color={COLORS.primary} size={18} />
            ) : (
              <Sparkles color={COLORS.textSecondary} size={18} />
            )}
            <Text
              style={[
                styles.phaseText,
                phase === 'listen' && { color: COLORS.info },
                phase === 'repeat' && { color: COLORS.primary },
              ]}
            >
              {phase === 'listen'
                ? t('labPhaseListen')
                : phase === 'repeat'
                ? t('labPhaseRepeat')
                : phase === 'paused'
                ? t('labPhasePaused')
                : t('labPhaseIdle')}
            </Text>
          </View>
          {phase === 'repeat' && (
            <View style={styles.repeatBarTrack}>
              <Animated.View
                style={[
                  styles.repeatBarFill,
                  {
                    width: repeatBarAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
          )}
        </View>

        {/* Pyramid Steps Ladder */}
        <View style={styles.pyramidWrap}>
          {currentSentence?.steps.map((step, idx) => {
            const isActive = idx === stepIdx;
            const isPast = idx < stepIdx;
            return (
              <TouchableOpacity
                key={idx}
                activeOpacity={0.82}
                onPress={() => handleSelectStep(idx)}
                style={[
                  styles.stepCard,
                  isActive && styles.stepCardActive,
                  isPast && styles.stepCardPast,
                ]}
              >
                <View style={[styles.stepBadge, isActive && styles.stepBadgeActive, isPast && styles.stepBadgePast]}>
                  {isPast ? (
                    <Check color={COLORS.white} size={13} />
                  ) : (
                    <Text style={[styles.stepBadgeNum, isActive && { color: COLORS.white }]}>
                      {idx + 1}
                    </Text>
                  )}
                </View>
                <View style={styles.stepContent}>
                  <HighlightedStepText step={step} isActive={isActive} />
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Translation & Tip */}
        {!!currentSentence && (
          <View style={styles.translationBox}>
            <Text style={styles.translationFa}>{currentSentence.translationFa}</Text>
            <View style={[styles.tipRow, rtl && styles.rowReverse]}>
              <Lightbulb color={COLORS.primary} size={15} />
              <Text style={[styles.tipText, { textAlign: rtl ? 'right' : 'left' }]}>
                {currentSentence.tipFa}
              </Text>
            </View>
            {tappableWords.length > 0 && (
              <View style={styles.wordTapSection}>
                <Text style={[styles.wordTapHint, { textAlign: rtl ? 'right' : 'left' }]}>
                  {rtl ? 'برای معنی انگلیسی (سبک لانگ‌من) روی هر کلمه بزن:' : 'Tap any word for English definition:'}
                </Text>
                <View style={styles.wordTapRow}>
                  {tappableWords.map((w) => (
                    <TouchableOpacity
                      key={w}
                      style={styles.wordTapChip}
                      onPress={() => setLookupWord(w)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.wordTapChipText}>{w}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}

        {/* Dark #181615 Controls Dock */}
        <View style={styles.controlsWrap}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleToggleAuto}
            activeOpacity={0.85}
          >
            {autoRunning ? (
              <Pause color="#FFFFFF" size={18} />
            ) : (
              <Play color="#FFFFFF" size={18} fill="#FFFFFF" />
            )}
            <Text style={styles.primaryBtnText}>
              {autoRunning
                ? t('labPauseAuto')
                : phase === 'paused'
                ? t('labResumeAuto')
                : t('labStartAuto')}
            </Text>
          </TouchableOpacity>

          <View style={[styles.secondaryRow, rtl && styles.rowReverse]}>
            <TouchableOpacity
              style={[styles.smallBtn, sentenceIdx === 0 && styles.smallBtnDisabled]}
              disabled={sentenceIdx === 0}
              onPress={handlePrevSentence}
            >
              <Text style={styles.smallBtnText}>{t('labPrevSentence')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.smallBtn} onPress={handleReplayStep}>
              <RotateCcw color="#FFFFFF" size={14} />
              <Text style={styles.smallBtnText}>{t('labReplayStep')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.smallBtn} onPress={handleNextSentence}>
              <Text style={styles.smallBtnText}>{t('labNextSentence')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <WordDictionaryModal
        word={lookupWord}
        contextSentence={fullSentenceText}
        defaultShowPersian={selectedPack.level === 'starter' || selectedPack.level === 'beginner'}
        rtl={rtl}
        onClose={() => setLookupWord(null)}
      />

      <FullSceneSelfCheckModal
        visible={selfCheckOpen}
        onClose={() => setSelfCheckOpen(false)}
        title={rtl ? selectedPack.titleFa : selectedPack.titleEn}
        lines={selectedPack.sentences.map((s) => ({
          id: s.id,
          english: s.steps.length > 0 ? s.steps[s.steps.length - 1].text : '',
          persian: s.translationFa,
        }))}
        rtl={rtl}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 18,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  selfCheckPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E9F7F1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  selfCheckPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#0E7C5B',
  },
  headerTextCol: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 20,
    color: COLORS.text,
  },
  headerSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  packListContent: {
    gap: 12,
  },
  heroCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    marginBottom: 4,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  heroIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#FFF0E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroProgressText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    color: COLORS.text,
  },
  progressTrack: {
    height: 8,
    borderRadius: 99,
    backgroundColor: '#F0ECE4',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 99,
  },
  headerBadgeCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sceneIntroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 14,
  },
  sceneIntroIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E9F7F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sceneIntroText: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    lineHeight: 20,
    color: '#6B6560',
  },
  sceneMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sceneLevelPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  sceneLevelPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
  },
  sceneLineCount: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#6B6560',
  },
  sceneActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sceneStartText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
  packCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  packEmojiBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#F6F8FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  packEmoji: {
    fontSize: 24,
  },
  packBody: {
    flex: 1,
  },
  packTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  packTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: COLORS.text,
  },
  levelPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  levelPillText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 10,
    color: COLORS.white,
  },
  packSubtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  packMeta: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: COLORS.primary,
    marginTop: 6,
  },
  practiceTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  practiceHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  practicePackTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: COLORS.text,
  },
  practiceCounter: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  masteredBadgeWrap: {
    width: 40,
    alignItems: 'center',
  },
  speedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  speedLabel: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  speedChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#E8ECF2',
  },
  speedChipActive: {
    backgroundColor: '#FFF0E8',
    borderColor: COLORS.primary,
  },
  speedChipText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  speedChipTextActive: {
    color: COLORS.primary,
  },
  practiceScroll: {
    gap: 14,
  },
  phaseBanner: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E8ECF2',
  },
  phaseBannerListen: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  phaseBannerRepeat: {
    backgroundColor: '#FFF5EF',
    borderColor: '#FDBA8C',
  },
  phaseTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  phaseText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  repeatBarTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: '#FFE0CC',
    marginTop: 10,
    overflow: 'hidden',
  },
  repeatBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 99,
  },
  pyramidWrap: {
    gap: 10,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  stepCardActive: {
    borderColor: '#FF4D15',
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  stepCardPast: {
    backgroundColor: '#F7FBF8',
    borderColor: '#D1FAE5',
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeActive: {
    backgroundColor: '#FF4D15',
  },
  stepBadgePast: {
    backgroundColor: '#0E7C5B',
  },
  stepBadgeNum: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  stepContent: {
    flex: 1,
  },
  stepText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  stepTextActive: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 16.5,
    color: COLORS.text,
    lineHeight: 24,
  },
  stepTextAdded: {
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
  },
  translationBox: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 15,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 10,
  },
  translationFa: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: '#181615',
    textAlign: 'right',
    lineHeight: 22,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F5F2EC',
    borderRadius: 14,
    padding: 11,
  },
  tipText: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    color: '#6B6560',
    lineHeight: 19,
  },
  controlsWrap: {
    backgroundColor: '#181615',
    borderRadius: 24,
    padding: 10,
    gap: 8,
    marginTop: 6,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF4D15',
    borderRadius: 999,
    height: 48,
  },
  primaryBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 999,
    paddingVertical: 10,
  },
  smallBtnDisabled: {
    opacity: 0.4,
  },
  smallBtnText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8ECF2',
    gap: 14,
  },
  doneIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF0E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 20,
    color: COLORS.text,
  },
  doneSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  secondaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#F3F6FA',
  },
  secondaryBtnText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    color: COLORS.text,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#EFECE6',
    borderRadius: 999,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#181615',
  },
  tabBtnText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    color: '#6B6560',
  },
  tabBtnTextActive: {
    fontFamily: FONT_FAMILY.bold,
    color: '#FFFFFF',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8ECF2',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    color: COLORS.text,
    padding: 0,
  },
  sceneThumb: {
    width: 70,
    height: 70,
    borderRadius: 16,
    backgroundColor: '#F0ECE4',
  },
  wordTapSection: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
    gap: 8,
  },
  wordTapHint: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  wordTapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  wordTapChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EFECE6',
  },
  wordTapChipText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#181615',
  },
});
