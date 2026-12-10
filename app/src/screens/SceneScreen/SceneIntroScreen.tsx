import React from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  NativeModules,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { SystemTts } = NativeModules;
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Film, Flame, HelpCircle, Lock, MapPin, MessageCircle, Mic, Pause, Play, Share2, Sparkles, Volume2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { LEVEL_BADGE_STYLE, LEVEL_LABEL_KEY } from '../../components/SceneListCard';
import { AudioPlayer } from '../../components/AudioPlayer';
import { WordDictionaryModal } from '../../components/WordDictionaryModal';
import { FullSceneSelfCheckModal } from '../../components/FullSceneSelfCheckModal';
import type { DialogueItem, Scenario, WordEntry } from '../../data/scenarios';
import type { PracticeFlowMode } from '../../data/PracticeSettingsContext';

/** چند واژه‌ی هر هات‌اسپات قبل از «+N تا دیگه» نشان داده می‌شود. */
const WORDS_PREVIEW_COUNT = 6;

interface SceneIntroScreenProps {
  scenario: Scenario | null;
  dialogueItems: DialogueItem[];
  coverImage: any;
  screenHeight: number;
  showAllDialogues: boolean;
  onShowAllDialogues: () => void;
  onClose: () => void;
  onEnterScene: () => void;
  onOpenGuide?: () => void;
  onOpenWarmUp?: () => void;
  onOpenLanguageLab?: () => void;
  /** وضعیت دانلود صدای جمله‌ها؛ تا finished نشده دکمه‌ی ورود منتظر می‌ماند. */
  audioPrep: { done: number; total: number; failed: number; finished: boolean };
  onRetryAudio: () => void;
  /** خودِ صحنه از سرور نیامد؛ به‌جای چرخش بی‌پایان، پیام و تلاش دوباره. */
  loadFailed: boolean;
  onRetryLoad: () => void;
  isLocked?: boolean;
  lockMessage?: string;
  onOpenPaywall?: () => void;
  /** کلیپ ویدیویی درسیِ متصل به این صحنه (در صورت وجود). */
  linkedVideoClip?: { id: string; title: string; duration_seconds: number } | null;
  onStartVideoClip?: () => void;
  /** فارسی: چیدمان راست‌به‌چپ. */
  rtl?: boolean;
  flowMode?: PracticeFlowMode;
  t: (key: string) => string;
}

/**
 * صفحه‌ی معرفیِ صحنه (قبل از ورود): بنر تصویر، عنوان/سطح/توضیح، آمار
 * هات‌اسپات‌ها/جملات/دقیقه، بنر روش ۴مرحله‌ای، پیش‌نمایش دیالوگ‌ها و دکمه‌ی
 * ورود به صحنه.
 */
const SCENE_REAL_PHOTOS = [
  'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80', // Airport
  'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80', // Cafe
  'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80', // City
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', // Hotel
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80', // Shopping
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80', // Restaurant
];

/**
 * جداکردن جمله‌های انگلیسیِ طولانی (۳ کلمه یا بیشتر) از داخل توضیح فارسی تا
 * در چیدمان راست‌به‌چپِ فارسی، جمله‌ی انگلیسی روی خط بعدی شکسته و قاطی نشود.
 */
function splitMixedExplanation(text: string): Array<{ kind: 'fa' | 'en'; value: string }> {
  const enSentenceRe = /([A-Za-z][A-Za-z0-9'’,\-?!;]*(?:\s+[A-Za-z0-9'’,\-?!;]+){2,}[.!?]?)/g;
  const parts: Array<{ kind: 'fa' | 'en'; value: string }> = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = enSentenceRe.exec(text)) !== null) {
    const before = text.slice(lastIdx, match.index).trim();
    if (before) parts.push({ kind: 'fa', value: before });
    const enVal = match[1].trim();
    if (enVal) parts.push({ kind: 'en', value: enVal });
    lastIdx = match.index + match[0].length;
  }
  const rest = text.slice(lastIdx).trim();
  if (rest) parts.push({ kind: 'fa', value: rest });

  return parts.length > 0 ? parts : [{ kind: 'fa', value: text }];
}

const COMMON_GRAMMAR_DISTRACTORS = [
  'because',
  'so',
  'but',
  'could',
  'would',
  'may',
  'should',
  'have',
  'has',
  'are',
  'is',
  'did',
  'will',
];

function buildGrammarQuizItem(sentence: string, topic?: string) {
  const words = sentence.trim().split(/\s+/);
  if (words.length < 3) return null;

  const topicLower = (topic || '').toLowerCase();
  let targetIdx = words.findIndex((w) => {
    const clean = w.replace(/[^a-zA-Z']/g, '').toLowerCase();
    return clean.length >= 2 && topicLower.includes(clean);
  });
  if (targetIdx < 0) {
    targetIdx = 1;
    let bestLen = 0;
    words.forEach((w, idx) => {
      const clean = w.replace(/[^a-zA-Z']/g, '');
      if (clean.length > bestLen) {
        bestLen = clean.length;
        targetIdx = idx;
      }
    });
  }

  const rawTarget = words[targetIdx];
  const cleanTarget = rawTarget.replace(/[^a-zA-Z']/g, '');
  if (!cleanTarget) return null;

  const masked = words.map((w, idx) => (idx === targetIdx ? '______' : w)).join(' ');
  const distractors = COMMON_GRAMMAR_DISTRACTORS.filter(
    (d) => d.toLowerCase() !== cleanTarget.toLowerCase()
  ).slice(0, 2);

  // جابه‌جایی قطعی گزینه‌ها بر اساس طول جمله تا ترتیب همیشه یکسان نباشد
  const options = [cleanTarget, ...distractors];
  const shift = sentence.length % options.length;
  const ordered = [...options.slice(shift), ...options.slice(0, shift)];

  return { masked, answer: cleanTarget, options: ordered, full: sentence };
}

const QuickGrammarDrill: React.FC<{
  examples: { text: string; translation?: string }[];
  topic?: string;
  rtl: boolean;
}> = ({ examples, topic, rtl }) => {
  const quizzes = React.useMemo(
    () =>
      examples
        .slice(0, 2)
        .map((ex) => buildGrammarQuizItem(ex.text, topic))
        .filter(Boolean) as Array<{ masked: string; answer: string; options: string[]; full: string }>,
    [examples, topic]
  );

  const [step, setStep] = React.useState(0);
  const [picked, setPicked] = React.useState<string | null>(null);

  if (quizzes.length === 0) return null;
  const current = quizzes[Math.min(step, quizzes.length - 1)];
  const isCorrect = picked !== null && picked.toLowerCase() === current.answer.toLowerCase();

  return (
    <View style={styles.drillCard}>
      <View style={[styles.drillHeader, rtl && styles.rowReverse]}>
        <Text style={styles.drillTitle}>
          {rtl ? 'تمرین ۱۵ ثانیه‌ای گرامر (انتخاب کن و بلند بگو)' : '15s Active Grammar Drill'}
        </Text>
        <Text style={styles.drillCounter}>
          {step + 1}/{quizzes.length}
        </Text>
      </View>

      <Text style={styles.drillSentence}>
        {isCorrect ? current.full : current.masked}
      </Text>

      <View style={styles.drillOptionsRow}>
        {current.options.map((opt) => {
          const selected = picked === opt;
          const right = selected && opt.toLowerCase() === current.answer.toLowerCase();
          const wrong = selected && !right;
          return (
            <TouchableOpacity
              key={opt}
              activeOpacity={0.8}
              style={[
                styles.drillChip,
                right && styles.drillChipRight,
                wrong && styles.drillChipWrong,
              ]}
              onPress={() => {
                setPicked(opt);
                if (opt.toLowerCase() === current.answer.toLowerCase() && SystemTts?.speak) {
                  SystemTts.speak(current.full).catch(() => {});
                }
              }}
            >
              <Text
                style={[
                  styles.drillChipText,
                  right && styles.drillChipTextRight,
                  wrong && styles.drillChipTextWrong,
                ]}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isCorrect && (
        <View style={[styles.drillFeedbackRow, rtl && styles.rowReverse]}>
          <Text style={styles.drillFeedbackText}>
            {rtl ? 'آفرین! حالا جمله کامل را با صدای بلند تکرار کن' : 'Nice! Now say the full sentence out loud'}
          </Text>
          {step + 1 < quizzes.length && (
            <TouchableOpacity
              style={styles.drillNextBtn}
              onPress={() => {
                setStep((s) => s + 1);
                setPicked(null);
              }}
            >
              <Text style={styles.drillNextText}>{rtl ? 'بعدی' : 'Next'}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

export const SceneIntroScreen: React.FC<SceneIntroScreenProps> = ({
  scenario,
  dialogueItems,
  coverImage,
  screenHeight,
  showAllDialogues,
  onShowAllDialogues,
  onClose,
  onEnterScene,
  onOpenGuide,
  onOpenWarmUp,
  onOpenLanguageLab,
  audioPrep,
  onRetryAudio,
  loadFailed,
  onRetryLoad,
  isLocked = false,
  lockMessage,
  onOpenPaywall,
  linkedVideoClip,
  onStartVideoClip,
  rtl = false,
  flowMode = 'smart_flow',
  t,
}) => {
  const insets = useSafeAreaInsets();
  const row = rtl && styles.rowReverse;
  const tr = rtl && styles.textRight;
  const levelInfo = LEVEL_BADGE_STYLE[scenario?.level || 'Beginner'] || LEVEL_BADGE_STYLE.Beginner;
  const LevelIcon = levelInfo.Icon;
  const levelLabel = t(LEVEL_LABEL_KEY[scenario?.level || 'Beginner'] || LEVEL_LABEL_KEY.Beginner);
  const hotspotsCount = scenario?.hotspots?.length || 0;
  const sentencesTotal = dialogueItems.length;
  const minutesCount = parseInt(scenario?.time || '0', 10) || 0;
  const previewDialogues = showAllDialogues ? dialogueItems : dialogueItems.slice(0, 2);
  const moreSentencesCount = Math.max(0, sentencesTotal - previewDialogues.length);

  // واژه‌های انتخاب‌شده‌ی هر هات‌اسپات (یکتا، به ترتیب دیالوگ‌ها)؛ هات‌اسپاتِ بدون واژه نشان داده نمی‌شود.
  const hotspotWordGroups = (scenario?.hotspots || [])
    .map((h) => {
      const seen = new Set<string>();
      const words: WordEntry[] = [];
      for (const d of h.conversation?.dialogues || []) {
        for (const w of d.words || []) {
          const key = (w.word || '').trim().toLowerCase();
          if (!key || seen.has(key)) continue;
          seen.add(key);
          words.push(w);
        }
      }
      return { id: h.id, name: h.conversation?.title || '', words };
    })
    .filter((g) => g.words.length > 0);

  const grammarNote = scenario?.grammarNote;
  const [activeTab, setActiveTab] = React.useState<'prep' | 'grammar' | 'words'>('prep');
  const [grammarOpen, setGrammarOpen] = React.useState(true);
  const [expandedWordGroups, setExpandedWordGroups] = React.useState<Record<string, boolean>>({});
  const [dictWord, setDictWord] = React.useState<string | null>(null);
  const [selfCheckOpen, setSelfCheckOpen] = React.useState(false);
  const [selfCheckHotspotIdx, setSelfCheckHotspotIdx] = React.useState(0);

  const hotspotSelfCheckGroups = React.useMemo(() => {
    const hsList = scenario?.hotspots || [];
    return hsList
      .map((hs, idx) => {
        const hsLines = dialogueItems
          .filter((d) => d.hotspotId === hs.id)
          .map((d, li) => ({
            id: d.id || `${hs.id}-${li}`,
            speaker: d.speaker,
            english: d.dialogue,
            persian: d.translation,
            audioUrl: d.audioUrl,
          }));
        return {
          id: hs.id || String(idx),
          title: hs.speaker || (rtl ? `هات‌اسپات ${idx + 1}` : `Hotspot ${idx + 1}`),
          lines: hsLines,
        };
      })
      .filter((g) => g.lines.length > 0);
  }, [scenario?.hotspots, dialogueItems, rtl]);

  // پخشِ صدای نکته‌ی گرامری (اگر ادمین از پنل ساخته باشد) — عیناً هم‌الگویِ
  // playAudio در AIConversation: هر بار actionNonce عوض می‌شود تا AudioPlayer
  // بداند دستورِ تازه‌ای (نه تکرارِ همان قبلی) صادر شده.
  const [grammarAudioPlaying, setGrammarAudioPlaying] = React.useState(false);
  const [grammarActionCommand, setGrammarActionCommand] = React.useState<'none' | 'play_original'>('none');
  const [grammarActionNonce, setGrammarActionNonce] = React.useState(0);

  const toggleGrammarAudio = () => {
    if (!grammarNote?.audioUrl) return;
    setGrammarActionCommand('play_original');
    setGrammarActionNonce((n) => n + 1);
    setGrammarAudioPlaying(true);
  };

  const handleShare = () => {
    Share.share({ message: scenario?.title || 'Shadow' }).catch(() => {});
  };

  const resolvedCoverSource = React.useMemo(() => {
    if (coverImage && typeof coverImage === 'object' && (coverImage as any).uri && (coverImage as any).uri.startsWith('http')) {
      return coverImage;
    }
    const title = (scenario?.title || '').toLowerCase();
    if (title.includes('airport') || title.includes('flight') || title.includes('plane') || title.includes('فرودگاه')) {
      return { uri: SCENE_REAL_PHOTOS[0] };
    }
    if (title.includes('cafe') || title.includes('coffee') || title.includes('کافه')) {
      return { uri: SCENE_REAL_PHOTOS[1] };
    }
    if (title.includes('city') || title.includes('london') || title.includes('street') || title.includes('شهر')) {
      return { uri: SCENE_REAL_PHOTOS[2] };
    }
    if (title.includes('hotel') || title.includes('reception') || title.includes('هتل')) {
      return { uri: SCENE_REAL_PHOTOS[3] };
    }
    if (title.includes('shop') || title.includes('clothes') || title.includes('خرید')) {
      return { uri: SCENE_REAL_PHOTOS[4] };
    }
    if (title.includes('restaur') || title.includes('food') || title.includes('رستوران')) {
      return { uri: SCENE_REAL_PHOTOS[5] };
    }
    return coverImage || { uri: SCENE_REAL_PHOTOS[1] };
  }, [coverImage, scenario?.title]);

  return (
    <View style={styles.container}>
      <AudioPlayer
        uri={grammarNote?.audioUrl || null}
        shouldPlay={false}
        actionCommand={grammarActionCommand}
        actionNonce={grammarActionNonce}
        onPlaybackStatusUpdate={(status) => {
          if (status === 'finished' || status === 'error' || status === 'no_audio') {
            setGrammarAudioPlaying(false);
          }
        }}
      />
      <ScrollView
        contentContainerStyle={[styles.introScroll, { paddingTop: Math.max(insets.top, 14) + 4 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cover Hero Banner — exact Editorial Luxury Scenario Detail */}
        <View style={[styles.introCoverWrapper, { height: Math.max(264, screenHeight * 0.34) }]}>
          <ImageBackground source={resolvedCoverSource} style={styles.introCover}>
            <View style={styles.introCoverScrim} />
            <View style={styles.introCoverBottomScrim} />

            {/* Top controls inside Hero */}
            <View style={[styles.heroTopRow, rtl && styles.rowReverse]}>
              <TouchableOpacity
                style={styles.heroCircleBtn}
                onPress={onClose}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                activeOpacity={0.8}
              >
                {rtl ? <ChevronRight size={19} color="#FFFFFF" /> : <ChevronLeft size={19} color="#FFFFFF" />}
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {onOpenGuide && (
                  <TouchableOpacity
                    style={styles.heroCircleBtn}
                    onPress={onOpenGuide}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    activeOpacity={0.8}
                  >
                    <HelpCircle size={17} color="#FFFFFF" />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.heroCircleBtn}
                  onPress={handleShare}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  activeOpacity={0.8}
                >
                  <Share2 size={17} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Bottom overlaid pills + English title + Persian subtitle */}
            <View style={[styles.heroOverlayContent, rtl ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
              <View style={[styles.heroPillsRow, row]}>
                <View style={[styles.heroLevelPill, row]}>
                  <LevelIcon size={11} color="#FF4D15" />
                  <Text style={styles.heroLevelPillText}>{levelLabel}</Text>
                </View>
                <View style={styles.heroStatsPill}>
                  <Text style={styles.heroStatsPillText}>
                    {minutesCount} {t('minutesCount')} · {sentencesTotal} {t('sentencesCount')} · {hotspotsCount} {t('hotspots')}
                  </Text>
                </View>
              </View>

              <Text style={styles.heroTitle} numberOfLines={2}>
                {scenario?.title ?? ''}
              </Text>

              <Text style={[styles.heroDescOverlay, tr]} numberOfLines={2}>
                {scenario?.description ||
                  (rtl
                    ? 'مکالمه‌های کاربردی روزمره در موقعیت واقعی'
                    : 'Practice real-life everyday conversations step by step.')}
              </Text>
            </View>
          </ImageBackground>
        </View>

        {/* 3-Tab Segmented Pill Bar — همیشه هر ۳ تب داخل کپسول نمایش داده می‌شوند */}
        <View style={[styles.introTabsTrack, row]}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.introTabPill, activeTab === 'prep' && styles.introTabPillActive]}
            onPress={() => setActiveTab('prep')}
          >
            <Text
              numberOfLines={1}
              style={[styles.introTabText, activeTab === 'prep' && styles.introTabTextActive]}
            >
              {rtl ? 'آمادگی و تمرین' : 'Prep & Practice'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.introTabPill, activeTab === 'grammar' && styles.introTabPillActive]}
            onPress={() => setActiveTab('grammar')}
          >
            <Text
              numberOfLines={1}
              style={[styles.introTabText, activeTab === 'grammar' && styles.introTabTextActive]}
            >
              {rtl ? 'نکته گرامری' : 'Grammar'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.introTabPill, activeTab === 'words' && styles.introTabPillActive]}
            onPress={() => setActiveTab('words')}
          >
            <Text
              numberOfLines={1}
              style={[styles.introTabText, activeTab === 'words' && styles.introTabTextActive]}
            >
              {rtl ? 'واژه‌های صحنه' : 'Scene Words'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* TAB 2: Grammar Note */}
        {activeTab === 'grammar' && !grammarNote && (
          <View style={styles.infoCard}>
            <Text style={[styles.groupedRowSub, tr]}>
              {rtl
                ? 'برای این صحنه نکته گرامری ثبت نشده است.'
                : 'No grammar note is available for this scene yet.'}
            </Text>
          </View>
        )}
        {activeTab === 'grammar' && !!grammarNote && (
          <View style={styles.infoCard}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.infoCardHeader, row]}
              onPress={() => setGrammarOpen((v) => !v)}
            >
              <View style={styles.infoIconCircle}>
                <BookOpen size={16} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.infoCardTitle, tr]}>{t('sceneGrammarTitle')}</Text>
                {!!grammarNote.topic && (
                  <View style={[styles.grammarTopicPill, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]}>
                    <Text style={styles.grammarTopic}>{grammarNote.topic}</Text>
                  </View>
                )}
              </View>
              {grammarOpen ? (
                <ChevronUp size={18} color={COLORS.textSecondary} />
              ) : (
                <ChevronDown size={18} color={COLORS.textSecondary} />
              )}
            </TouchableOpacity>

            {grammarOpen && (
              <View style={styles.grammarBody}>
                {!!grammarNote.explanation && (
                  <View style={[styles.grammarExplanationBox, row]}>
                    <View style={styles.grammarExplanationSegments}>
                      {splitMixedExplanation(grammarNote.explanation).map((seg, idx) =>
                        seg.kind === 'en' ? (
                          <View key={idx} style={styles.grammarInlineEnBox}>
                            <Text style={styles.grammarInlineEnText}>{seg.value}</Text>
                          </View>
                        ) : (
                          <Text key={idx} style={[styles.grammarExplanation, tr]}>
                            {seg.value}
                          </Text>
                        )
                      )}
                    </View>
                    {!!grammarNote.audioUrl && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        style={styles.grammarAudioBtn}
                        onPress={toggleGrammarAudio}
                      >
                        {grammarAudioPlaying ? (
                          <Pause size={16} color={COLORS.primary} />
                        ) : (
                          <Volume2 size={16} color={COLORS.primary} />
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                )}
                {grammarNote.examples.length > 0 && (
                  <View style={styles.grammarExamplesWrap}>
                    <Text style={[styles.grammarExamplesLabel, tr]}>{t('sceneGrammarExamples')}</Text>
                    {grammarNote.examples.map((ex, i) => (
                      <View key={i} style={styles.grammarExample}>
                        <Text style={styles.grammarExampleText}>{ex.text}</Text>
                        {!!ex.translation && (
                          <Text style={[styles.grammarExampleTranslation, tr]}>{ex.translation}</Text>
                        )}
                      </View>
                    ))}
                    <QuickGrammarDrill
                      examples={grammarNote.examples}
                      topic={grammarNote.topic}
                      rtl={rtl}
                    />
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* TAB 3: Words per hotspot */}
        {activeTab === 'words' && hotspotWordGroups.length === 0 && (
          <View style={styles.infoCard}>
            <Text style={[styles.groupedRowSub, tr]}>
              {rtl
                ? 'واژه‌ای برای این صحنه ثبت نشده است.'
                : 'No vocabulary words are available for this scene yet.'}
            </Text>
          </View>
        )}
        {activeTab === 'words' && hotspotWordGroups.length > 0 && (
          <View style={styles.infoCard}>
            <View style={[styles.infoCardHeader, row]}>
              <View style={styles.infoIconCircle}>
                <MessageCircle size={16} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.infoCardTitle, tr]}>{t('sceneWordsTitle')}</Text>
                <Text style={[styles.groupedRowSub, tr]}>
                  {rtl ? 'برای باز شدن دیکشنری لانگ‌من، روی هر کلمه بزنید' : 'Tap any word for Longman Dictionary'}
                </Text>
              </View>
            </View>

            <View style={styles.infoCardBody}>
              {hotspotWordGroups.map((group) => {
                const expanded = !!expandedWordGroups[group.id];
                const visible = expanded ? group.words : group.words.slice(0, WORDS_PREVIEW_COUNT);
                const hiddenCount = group.words.length - visible.length;
                const matchedHsIdx = hotspotSelfCheckGroups.findIndex((g) => g.id === group.id);
                return (
                  <View key={group.id} style={styles.wordGroup}>
                    {(!!group.name || matchedHsIdx >= 0) && (
                      <View style={[styles.wordGroupHeader, row, { justifyContent: 'space-between' }]}>
                        <View style={[row, { alignItems: 'center', gap: 6 }]}>
                          <MapPin size={13} color={COLORS.textSecondary} />
                          <Text style={styles.wordGroupName}>{group.name}</Text>
                        </View>
                        {matchedHsIdx >= 0 && !isLocked && (
                          <TouchableOpacity
                            activeOpacity={0.8}
                            style={[styles.hotspotMemorizePill, row]}
                            onPress={() => {
                              setSelfCheckHotspotIdx(matchedHsIdx);
                              setSelfCheckOpen(true);
                            }}
                          >
                            <Mic size={11} color="#0E7C5B" />
                            <Text style={styles.hotspotMemorizeText}>
                              {rtl ? 'حفظ این هات‌اسپات' : 'Memorize Spot'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}
                    <View style={[styles.wordChips, row]}>
                      {visible.map((w) => (
                        <TouchableOpacity
                          key={w.word}
                          activeOpacity={0.8}
                          style={styles.wordChip}
                          onPress={() => setDictWord(w.word)}
                        >
                          <View style={[styles.wordChipTopRow, row]}>
                            <BookOpen size={11} color="#FF4D15" />
                            <Text style={styles.wordChipWord}>{w.word}</Text>
                          </View>
                          {!!w.meaning && <Text style={styles.wordChipMeaning}>{w.meaning}</Text>}
                        </TouchableOpacity>
                      ))}
                    </View>
                    {(hiddenCount > 0 || expanded) && group.words.length > WORDS_PREVIEW_COUNT && (
                      <TouchableOpacity
                        onPress={() =>
                          setExpandedWordGroups((prev) => ({ ...prev, [group.id]: !expanded }))
                        }
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <Text style={[styles.wordsToggle, tr]}>
                          {expanded
                            ? t('sceneWordsLess')
                            : t('sceneWordsMore').replace('{count}', String(hiddenCount))}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* TAB 1: Prep & Practice (matching Stitch Scenario Detail) */}
        {activeTab === 'prep' && (
          <>
            <Text style={[styles.sectionHeaderText, tr]}>
              {rtl ? 'پیش از شروع' : 'Before you start'}
            </Text>

            <View style={styles.groupedCard}>
              {/* 1. Warm-up */}
              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.groupedRow, row]}
                onPress={onOpenWarmUp}
              >
                <View style={[styles.groupedIconCircle, { backgroundColor: '#FFF0EB' }]}>
                  <Flame size={17} color="#FF4D15" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={[styles.warmUpTitleRow, row]}>
                    <Text style={[styles.groupedRowTitle, tr]}>
                      {rtl ? 'گرم کردن فک و دهان' : 'Vocal & Jaw Warm-up'}
                    </Text>
                    <View style={styles.warmUpBadge}>
                      <Text style={styles.warmUpBadgeText}>{rtl ? '۳۰ ثانیه' : '30s'}</Text>
                    </View>
                  </View>
                  <Text style={[styles.groupedRowSub, tr]} numberOfLines={1}>
                    {rtl
                      ? 'کشش کوتاه برای تلفظ روان و بدون گرفتگی'
                      : 'Quick articulatory warm-up for fluent speech'}
                  </Text>
                </View>
                <ChevronLeft
                  size={16}
                  color="#A39D96"
                  style={rtl ? undefined : { transform: [{ rotate: '180deg' }] }}
                />
              </TouchableOpacity>

              <View style={styles.groupedDivider} />

              {/* 2. Smart Speaking / 4-step Method */}
              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.groupedRow, row]}
                onPress={onOpenGuide}
              >
                <View style={[styles.groupedIconCircle, { backgroundColor: '#E9F7F1' }]}>
                  <Sparkles size={17} color="#0E7C5B" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.groupedRowTitle, tr]}>
                    {flowMode === 'classic_steps'
                      ? t('fourStepMethodTitle')
                      : rtl
                      ? 'تکرار همزمان با هوش مصنوعی'
                      : 'Smart Speaking Practice with AI'}
                  </Text>
                  <Text style={[styles.groupedRowSub, tr]} numberOfLines={1}>
                    {flowMode === 'classic_steps'
                      ? t('sceneRuleTip')
                      : rtl
                      ? 'دریافت کارنامه و نمره آنی کلمات'
                      : 'Instant AI pronunciation score & feedback'}
                  </Text>
                </View>
                <ChevronLeft
                  size={16}
                  color="#A39D96"
                  style={rtl ? undefined : { transform: [{ rotate: '180deg' }] }}
                />
              </TouchableOpacity>

              {/* 3. Language Lab Drill */}
              {!!onOpenLanguageLab && !isLocked && (
                <>
                  <View style={styles.groupedDivider} />
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[styles.groupedRow, row]}
                    onPress={onOpenLanguageLab}
                  >
                    <View style={[styles.groupedIconCircle, { backgroundColor: '#F5F2EC' }]}>
                      <Sparkles size={17} color="#181615" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.groupedRowTitle, tr]}>{t('labSceneBannerTitle')}</Text>
                      <Text style={[styles.groupedRowSub, tr]} numberOfLines={1}>
                        {t('labSceneBannerSub')}
                      </Text>
                    </View>
                    <ChevronLeft
                      size={16}
                      color="#A39D96"
                      style={rtl ? undefined : { transform: [{ rotate: '180deg' }] }}
                    />
                  </TouchableOpacity>
                </>
              )}

              {/* 4. Full-Scene Self-Check (No AI score) */}
              {!isLocked && dialogueItems.length > 0 && (
                <>
                  <View style={styles.groupedDivider} />
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[styles.groupedRow, row]}
                    onPress={() => {
                      setSelfCheckHotspotIdx(0);
                      setSelfCheckOpen(true);
                    }}
                  >
                    <View style={[styles.groupedIconCircle, { backgroundColor: '#E9F7F1' }]}>
                      <Mic size={17} color="#0E7C5B" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.groupedRowTitle, tr]}>
                        {rtl ? 'گفتن کل صحنه (بدون نمره)' : 'Full-Scene Self-Check'}
                      </Text>
                      <Text style={[styles.groupedRowSub, tr]} numberOfLines={1}>
                        {rtl
                          ? 'جملات صحنه را کنار هم از حفظ بگو و خودت چک کن'
                          : 'Speak all scene sentences together & self-check'}
                      </Text>
                    </View>
                    <ChevronLeft
                      size={16}
                      color="#A39D96"
                      style={rtl ? undefined : { transform: [{ rotate: '180deg' }] }}
                    />
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Dialogue Preview Header */}
            <View style={[styles.previewHeaderRow, row]}>
              <Text style={[styles.sectionHeaderText, { marginBottom: 0 }, tr]}>
                {t('dialoguePreview')}
              </Text>
              {moreSentencesCount > 0 && (
                <TouchableOpacity onPress={onShowAllDialogues} activeOpacity={0.75}>
                  <Text style={styles.previewMoreLink}>
                    {moreSentencesCount} {t('moreSentencesSuffix')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Grouped Dialogue Preview Card */}
            <View style={styles.groupedCard}>
              {previewDialogues.map((item, index) => (
                <React.Fragment key={item.id || index}>
                  {index > 0 && <View style={styles.groupedDivider} />}
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={styles.dialogueRow}
                    onPress={onEnterScene}
                    disabled={!audioPrep.finished}
                  >
                    <Text style={styles.dialogueEnText}>{item.dialogue}</Text>
                    {!!item.translation && (
                      <Text style={[styles.dialogueFaText, tr]}>{item.translation}</Text>
                    )}
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>
          </>
        )}

        {isLocked && (
          <View style={styles.lockedCard}>
            <View style={styles.lockIconCircle}>
              <Lock size={22} color={COLORS.white} />
            </View>
            <Text style={styles.lockedCardTitle}>این صحنه قفل است</Text>
            <Text style={styles.lockedCardDesc}>
              {lockMessage || 'برای تمرین این صحنه و دسترسی به تمام امکانات، اشتراک فعال لازم است.'}
            </Text>
            <TouchableOpacity
              style={styles.lockedCardBtn}
              activeOpacity={0.88}
              onPress={onOpenPaywall}
            >
              <Text style={styles.lockedCardBtnText}>مشاهده پلن‌ها و خرید اشتراک</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isLocked && loadFailed && (
          <View style={styles.audioFailRow}>
            <Text style={styles.audioFailText}>{t('sceneLoadFailed')}</Text>
            <TouchableOpacity onPress={onRetryLoad} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.audioRetryText}>{t('sceneAudioRetry')}</Text>
            </TouchableOpacity>
          </View>
        )}
        {!isLocked && audioPrep.finished && audioPrep.failed > 0 && (
          <View style={styles.audioFailRow}>
            <Text style={styles.audioFailText}>
              {t('sceneAudioFailed').replace('{n}', String(audioPrep.failed))}
            </Text>
            <TouchableOpacity onPress={onRetryAudio} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text style={styles.audioRetryText}>{t('sceneAudioRetry')}</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
      {/* دکمه‌ی ورود همیشه پایین صفحه دیده می‌شود؛ قبلاً ته اسکرول بود و کاربر بعد از
          خواندن توضیح و گرامر راه شروع را پیدا نمی‌کرد. */}
      <View style={[styles.ctaBar, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
        {isLocked ? (
          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.enterCtaBtn, styles.enterCtaBtnLocked, row]}
            onPress={onOpenPaywall}
          >
            <Lock size={20} color={COLORS.white} />
            <Text style={styles.enterCtaText}>
              قفل است · ارتقا به اشتراک ویژه
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.ctaStack}>
            {!!linkedVideoClip && !!onStartVideoClip && (
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.videoCtaBtn, row]}
                onPress={onStartVideoClip}
              >
                <Film size={19} color={COLORS.primary} />
                <Text style={styles.videoCtaText}>
                  {rtl
                    ? `شروع با ویدیوی زنده (${linkedVideoClip.duration_seconds || 20} ثانیه)`
                    : `Practice with Live Video (${linkedVideoClip.duration_seconds || 20}s)`}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.88}
              style={[styles.enterCtaBtn, row, !audioPrep.finished && styles.enterCtaBtnWaiting]}
              onPress={onEnterScene}
              disabled={!audioPrep.finished}
              accessibilityState={{ disabled: !audioPrep.finished, busy: !audioPrep.finished }}
            >
              {audioPrep.finished ? (
                <View style={rtl ? styles.flipX : undefined}>
                  <Play size={20} color={COLORS.white} fill={COLORS.white} />
                </View>
              ) : (
                <ActivityIndicator size="small" color={COLORS.white} />
              )}
              <Text style={styles.enterCtaText}>
                {audioPrep.finished
                  ? t('enterScene')
                  : t('sceneAudioPreparing')
                      .replace('{done}', String(audioPrep.done))
                      .replace('{total}', String(audioPrep.total))}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      <WordDictionaryModal
        word={dictWord}
        defaultShowPersian={false}
        rtl={rtl}
        onClose={() => setDictWord(null)}
      />

      <FullSceneSelfCheckModal
        visible={selfCheckOpen}
        onClose={() => setSelfCheckOpen(false)}
        title={scenario?.title}
        lines={dialogueItems.map((d, idx) => ({
          id: d.id || String(idx),
          speaker: d.speaker,
          english: d.dialogue,
          persian: d.translation,
          audioUrl: d.audioUrl,
        }))}
        hotspots={hotspotSelfCheckGroups}
        initialHotspotIndex={selfCheckHotspotIdx}
        rtl={rtl}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hotspotMemorizePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E9F7F1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  hotspotMemorizeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#0E7C5B',
  },
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  // مثلث پخش در فارسی رو به چپ (جهت «جلو»).
  flipX: { transform: [{ scaleX: -1 }] },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 16,
    marginBottom: 16,
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCardTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
  },
  infoCardBody: {
    marginTop: 12,
    gap: 10,
  },
  grammarBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F2EDE4',
    gap: 12,
  },
  grammarTopicPill: {
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: '#F6CDBE',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 2,
    maxWidth: '100%',
  },
  grammarTopic: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#FF4D15',
    textAlign: 'left',
    writingDirection: 'ltr',
    flexShrink: 1,
  },
  grammarExplanationBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FAF8F4',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  grammarExplanationSegments: {
    flex: 1,
    gap: 8,
  },
  grammarInlineEnBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EDE7DC',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  grammarInlineEnText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#191C21',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  grammarExplanation: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 24,
    color: '#2B303A',
  },
  grammarAudioBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF1EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  grammarExamplesWrap: {
    gap: 8,
  },
  grammarExamplesLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#8E95A5',
  },
  grammarExample: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderLeftWidth: 3,
    borderLeftColor: '#FF4D15',
    gap: 4,
  },
  grammarExampleText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    lineHeight: 21,
    color: '#191C21',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  grammarExampleTranslation: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    lineHeight: 20,
    color: '#697082',
  },
  drillCard: {
    marginTop: 4,
    backgroundColor: '#FFF9F5',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F6CDBE',
    padding: 12,
    gap: 10,
  },
  drillHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drillTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
  drillCounter: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    color: '#8E95A5',
  },
  drillSentence: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    lineHeight: 22,
    color: '#191C21',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  drillOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  drillChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DFD3',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  drillChipRight: {
    backgroundColor: '#ECFDF5',
    borderColor: '#10B981',
  },
  drillChipWrong: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  drillChipText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: '#191C21',
  },
  drillChipTextRight: {
    color: '#047857',
  },
  drillChipTextWrong: {
    color: '#B91C1C',
  },
  drillFeedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  drillFeedbackText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11.5,
    color: '#047857',
  },
  drillNextBtn: {
    backgroundColor: '#FF4D15',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  drillNextText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  wordGroup: {
    gap: 8,
  },
  wordGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  wordGroupName: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: '#697082',
  },
  wordChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wordChip: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  wordChipTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  wordChipWord: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
    color: '#191C21',
  },
  wordChipMeaning: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: '#697082',
    marginTop: 1,
  },
  wordsToggle: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: '#FF4D15',
  },
  container: {
    flex: 1,
    backgroundColor: '#F9F7F4',
  },
  introScroll: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  floatingHeader: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 99,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#181615',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  introCoverWrapper: {
    height: 248,
    borderRadius: 26,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 16,
    backgroundColor: '#181615',
    shadowColor: '#181615',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 5,
  },
  introCover: {
    width: '100%',
    height: '100%',
    justifyContent: 'space-between',
    padding: 16,
  },
  introCoverScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(24, 22, 21, 0.22)',
  },
  introCoverBottomScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '58%',
    backgroundColor: 'rgba(24, 22, 21, 0.62)',
  },
  heroTopPillWrap: {
    width: '100%',
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(24, 22, 21, 0.72)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  heroPillDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF4D15',
  },
  heroPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  heroOverlayContent: {
    gap: 4,
  },
  heroKicker: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    zIndex: 4,
  },
  heroCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(24, 22, 21, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  heroLevelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(24, 22, 21, 0.72)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroLevelPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  heroStatsPill: {
    backgroundColor: 'rgba(24, 22, 21, 0.72)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroStatsPillText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.92)',
  },
  heroDescOverlay: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  introTabsTrack: {
    flexDirection: 'row',
    backgroundColor: '#F0ECE3',
    borderRadius: 999,
    padding: 4,
    gap: 4,
    marginBottom: 18,
  },
  introTabPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 999,
  },
  introTabPillActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#181615',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  introTabText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#6B6560',
  },
  introTabTextActive: {
    fontFamily: FONT_FAMILY.bold,
    color: '#181615',
  },
  sectionHeaderText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    color: '#181615',
    marginBottom: 10,
  },
  groupedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EFECE6',
    paddingHorizontal: 14,
    marginBottom: 20,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  groupedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  groupedIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupedRowTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
  },
  groupedRowSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11.5,
    color: '#6B6560',
    marginTop: 2,
  },
  groupedDivider: {
    height: 1,
    backgroundColor: '#F4F0EA',
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  previewMoreLink: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#FF4D15',
  },
  dialogueRow: {
    paddingVertical: 14,
    gap: 5,
  },
  dialogueEnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    lineHeight: 21,
    color: '#181615',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  dialogueFaText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    lineHeight: 20,
    color: '#6B6560',
  },
  heroTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 24,
    lineHeight: 30,
    color: '#FFFFFF',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(15, 20, 28, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtn: {
    left: 16,
    right: undefined,
  },
  introHeader: {
    marginBottom: 20,
  },
  introTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  introLevelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  introLevelBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
  },
  introTitle: {
    flex: 1,
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 27,
    letterSpacing: -0.5,
  },
  introDesc: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statPill: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EFECE6',
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  statNumber: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 21,
  },
  statLabel: {
    color: '#6B6560',
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    marginTop: 2,
  },
  conversationsLabel: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    marginBottom: 12,
  },
  conversationsList: {
    gap: 10,
    marginBottom: 20,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
    shadowColor: '#181615',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  convNumCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  convTitle: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    marginBottom: 4,
  },
  convFaTitle: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
  },
  moreSentencesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  moreSentencesText: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13,
  },
  tipBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF8F5',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFE0D4',
    gap: 12,
    marginBottom: 24,
  },
  tipIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFE5D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipTitle: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    marginBottom: 4,
  },
  tipText: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 20,
    flex: 1,
  },
  warmUpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 18,
    padding: 14,
    gap: 12,
    marginBottom: 20,
  },
  warmUpIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFEDD5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  warmUpTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  warmUpTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#9A3412',
  },
  warmUpBadge: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  warmUpBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 9,
    color: '#FFFFFF',
  },
  warmUpText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: '#C2410C',
    lineHeight: 17,
  },
  ctaBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
    backgroundColor: '#F9F7F4',
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
  },
  enterCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF4D15',
    borderRadius: 28,
    height: 56,
    gap: 10,
    shadowColor: '#FF4D15',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
  },
  ctaStack: {
    gap: 8,
  },
  videoCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF0EB',
    borderWidth: 1.5,
    borderColor: '#FF4D15',
    borderRadius: 24,
    height: 48,
  },
  videoCtaText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: '#FF4D15',
  },
  enterCtaText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
  },
  enterCtaBtnWaiting: {
    opacity: 0.75,
  },
  audioFailRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  audioFailText: {
    color: '#697082',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
  },
  audioRetryText: {
    color: '#FF4D15',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
  },
  enterCtaBtnLocked: {
    backgroundColor: '#FF4D15',
  },
  lockedCard: {
    backgroundColor: '#FFF8F5',
    borderWidth: 1.5,
    borderColor: '#FFCCBC',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 16,
    alignItems: 'center',
    gap: 8,
  },
  lockIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF4D15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  lockedCardTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 17,
    color: '#181615',
    textAlign: 'center',
  },
  lockedCardDesc: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    color: '#7C2D12',
    textAlign: 'center',
    lineHeight: 21,
    paddingHorizontal: 8,
  },
  lockedCardBtn: {
    marginTop: 8,
    backgroundColor: '#FF4D15',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 24,
  },
  lockedCardBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
