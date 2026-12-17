import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronUp, Eye, EyeOff, Scissors, Sparkles, Volume2, Zap } from 'lucide-react-native';

import { BORDER_RADIUS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';
import { SHADOWS } from '../../../theme/elevation';
import type { DialogueItem } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import { usePracticeSettings, type TextDisplayMode } from '../../../data/PracticeSettingsContext';
import { DialogueSentenceContent } from './DialogueSentenceContent';
import { DialogueVocabChips } from './DialogueVocabChips';
import { DialoguePhrases } from './DialoguePhrases';
import { DialogueVerbTags } from './DialogueVerbTags';
import { WordDictionaryModal } from '../../../components/WordDictionaryModal';
import { matchPhrasalVerbs } from '../../../data/phrasalVerbs';

/**
 * شادویینگ پلکانی برای جمله‌های طولانی (۳ کلمه ← ۵ کلمه ← جمله کامل)
 * تا زبان‌آموز بتواند جمله را گام‌به‌گام و بدون فشار ذهنی سایه‌زنی کند.
 */
const buildProgressiveStages = (raw: string): { labelFa: string; labelEn: string; text: string }[] => {
  const clean = (raw || '').trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  if (words.length <= 4) return [];

  const stages: { labelFa: string; labelEn: string; text: string }[] = [];
  const firstCount = words.length === 5 ? 2 : 3;
  stages.push({
    labelFa: `گام ۱ (${firstCount} کلمه)`,
    labelEn: `Step 1 (${firstCount}w)`,
    text: `${words.slice(0, firstCount).join(' ')}...`,
  });
  if (words.length > 5) {
    stages.push({
      labelFa: 'گام ۲ (۵ کلمه)',
      labelEn: 'Step 2 (5w)',
      text: `${words.slice(0, 5).join(' ')}...`,
    });
  }
  stages.push({
    labelFa: 'گام پایانی (کامل)',
    labelEn: 'Final (Full)',
    text: clean,
  });
  return stages;
};

/** تقسیم جمله‌های طولانی به ۲ تا ۳ تکه‌ی کوتاه قابل‌تکرار (الگوی Speak Chunking) */
const splitSentenceChunks = (raw: string): string[] => {
  const clean = (raw || '').trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  if (words.length <= 7) return [];

  const byPunct = clean
    .split(/(?<=[,;?!.])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (byPunct.length >= 2 && byPunct.every((p) => p.split(' ').length >= 2)) {
    return byPunct.slice(0, 3);
  }

  const conjMatch = clean.match(/^(.{12,}?)\s+(and|but|so|because|when|if|or)\s+(.{8,})$/i);
  if (conjMatch) {
    return [conjMatch[1].trim(), `${conjMatch[2]} ${conjMatch[3]}`.trim()];
  }

  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
};

/**
 * جعبه‌ی متن دیالوگ در استودیوی شدویینگ (Editorial Polish)
 * با فرمت کارت کتابی، سربرگ نام شخصیت، ترجمه گرم، دکمه آشکارسازی و لایتنر
 */
export const DialogueSentenceBox: React.FC<{
  activeStepIndex: number;
  currentDialogue: DialogueItem;
  textRevealed: boolean;
  onToggleRevealText: () => void;
  onOpenLeitner: () => void;
  masterPositionSeconds?: number;
  textDisplayMode: TextDisplayMode;
  onChangeTextDisplayMode: (mode: TextDisplayMode) => void;
  accentColor: string;
  accentLightColor: string;
  evaluation?: EvaluationResult;
  recordingPositionSeconds?: number;
  onSpeakChunk?: (chunk: string) => void;
  rtl?: boolean;
  t: (key: string) => string;
}> = ({
  activeStepIndex,
  currentDialogue,
  textRevealed,
  onToggleRevealText,
  onOpenLeitner,
  masterPositionSeconds,
  textDisplayMode,
  onChangeTextDisplayMode: _onChangeTextDisplayMode,
  accentColor,
  accentLightColor,
  evaluation,
  recordingPositionSeconds,
  onSpeakChunk,
  rtl = false,
  t,
}) => {
  const { repeatsPerStep, progressiveShadowing } = usePracticeSettings();
  const speakerName = currentDialogue.speaker || '';
  const [sentenceWord, setSentenceWord] = React.useState<string | null>(null);
  const [vocabExpanded, setVocabExpanded] = React.useState(false);
  const [chunkExpanded, setChunkExpanded] = React.useState(false);
  const [activeStageIdx, setActiveStageIdx] = React.useState(0);

  React.useEffect(() => {
    setVocabExpanded(false);
    setChunkExpanded(false);
    setActiveStageIdx(0);
  }, [currentDialogue.dialogue]);

  const progressiveStages = React.useMemo(
    () => (progressiveShadowing ? buildProgressiveStages(currentDialogue.dialogue || '') : []),
    [currentDialogue.dialogue, progressiveShadowing]
  );

  const sentenceChunks = React.useMemo(
    () => splitSentenceChunks(currentDialogue.dialogue || ''),
    [currentDialogue.dialogue]
  );

  const detectedPhrasals = React.useMemo(
    () => matchPhrasalVerbs(currentDialogue.dialogue || ''),
    [currentDialogue.dialogue]
  );

  const vocabAndPhraseCount =
    (currentDialogue.words?.length || 0) +
    (currentDialogue.phrases?.length || 0) +
    detectedPhrasals.length;

  return (
    <View style={styles.cardContainer}>
      {/* سربرگ کارت */}
      {activeStepIndex === 2 ? (
        <View style={[styles.headerRow, rtl && styles.rowReverse]}>
          <View style={[styles.recallHeaderRight, rtl && styles.rowReverse]}>
            <View style={[styles.speakerDot, { backgroundColor: '#FF4D15' }]} />
            <Text style={styles.speakerText}>{speakerName || (rtl ? 'گوینده' : 'Speaker')}</Text>
            <Text style={styles.recallHeaderMuted}>
              {rtl ? '• یادآوری بدون متن' : '• Blind Recall'}
            </Text>
          </View>
          <View style={[styles.xpBadgePill, rtl && styles.rowReverse]}>
            <Zap size={11} color="#0E7C5B" fill="#0E7C5B" />
            <Text style={styles.xpBadgeText}>{rtl ? '+۱۵ XP' : '+15 XP'}</Text>
          </View>
        </View>
      ) : textDisplayMode === 'bubble' && activeStepIndex !== 3 ? (
        <View style={[styles.headerRow, rtl && styles.rowReverse]}>
          <Text style={styles.bubbleHeaderAccent}>
            {rtl ? 'ترجمه و واژگان' : 'Translation & Vocab'}
          </Text>
          <Text style={styles.bubbleHeaderMuted}>
            {rtl ? 'نمایش: حباب روی تصویر' : 'Display: Bubble'}
          </Text>
        </View>
      ) : null}

      {/* در مرحله ضبط وقتی متن مخفی است، باکس خط‌چین یادآوری نمایش داده می‌شود */}
      {activeStepIndex === 2 && !textRevealed ? (
        <>
          <View style={styles.recallDashedBox}>
            <View style={styles.recallEyeCircle}>
              <EyeOff size={18} color="#FF4D15" />
            </View>
            <Text style={styles.recallPromptText}>
              {rtl ? 'جمله را از حافظه خودت تکرار و ضبط کن' : 'Recall & record the sentence from memory'}
            </Text>
            <TouchableOpacity
              style={[styles.recallShowBtn, rtl && styles.rowReverse]}
              onPress={onToggleRevealText}
              activeOpacity={0.85}
            >
              <Eye size={15} color="#181615" />
              <Text style={styles.recallShowBtnText}>{t('showText')}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.noXpHint}>{t('showTextNoXpHint')}</Text>
        </>
      ) : (
        <>
          {/* محتوای جمله انگلیسی (در مرحله مقایسه داخل حباب بالای تصویر است) */}
          {textDisplayMode === 'card' && activeStepIndex !== 3 && (
            <>
              <View style={styles.sentenceWrap}>
                {evaluation && (
                  <View style={[styles.evaluationPill, rtl && styles.rowReverse]}>
                    <Sparkles size={14} color="#0E7C5B" />
                    <Text style={styles.evaluationScoreText}>
                      {`نمره تلفظ هوش مصنوعی: ${Math.round(evaluation.overall_score)}٪`}
                    </Text>
                  </View>
                )}
                <DialogueSentenceContent
                  activeStepIndex={activeStepIndex}
                  currentDialogue={currentDialogue}
                  textRevealed={textRevealed}
                  masterPositionSeconds={masterPositionSeconds}
                  evaluation={evaluation}
                  recordingPositionSeconds={recordingPositionSeconds}
                  onPressWord={setSentenceWord}
                />
              </View>
              <View style={styles.cardDivider} />
            </>
          )}

          {/* ترجمه فارسی */}
          {!!currentDialogue.translation && (
            <Text
              style={[
                styles.translationText,
                (textDisplayMode === 'bubble' || activeStepIndex === 3) && styles.translationBubbleBold,
                rtl && { textAlign: 'right' },
              ]}
            >
              {activeStepIndex === 3 ? `«${currentDialogue.translation}»` : currentDialogue.translation}
            </Text>
          )}

          {/* دکمه مخفی‌کردن متن در مرحله ضبط */}
          {activeStepIndex === 2 && (
            <TouchableOpacity
              style={[styles.recallShowBtn, { alignSelf: 'center', marginTop: 6 }, rtl && styles.rowReverse]}
              onPress={onToggleRevealText}
              activeOpacity={0.85}
            >
              <EyeOff size={14} color="#181615" />
              <Text style={styles.recallShowBtnText}>{t('hideText')}</Text>
            </TouchableOpacity>
          )}
        </>
      )}

      {/* شادویینگ پلکانی ۳ ← ۵ ← کامل برای جمله‌های طولانی + نمایش تعداد تکرار */}
      {activeStepIndex !== 2 && progressiveStages.length >= 2 && (
        <View style={styles.vocabCollapseWrap}>
          <View style={[styles.chunkToggleBtn, rtl && styles.rowReverse]}>
            <View style={[styles.chunkToggleLeft, rtl && styles.rowReverse]}>
              <Scissors size={13} color="#FF4D15" />
              <Text style={styles.chunkToggleText}>
                {rtl ? 'شادویینگ پلکانی (ساده به کامل)' : 'Progressive Shadowing'}
              </Text>
            </View>
            <View style={styles.repeatTargetBadge}>
              <Text style={styles.repeatTargetText}>
                {repeatsPerStep === 0
                  ? (rtl ? 'تکرار: بی‌نهایت' : 'Loop: ∞')
                  : (rtl ? `تکرار هر مرحله: ${repeatsPerStep}×` : `${repeatsPerStep}× per step`)}
              </Text>
            </View>
          </View>
          <View style={[styles.stageChipsRow, rtl && styles.rowReverse]}>
            {progressiveStages.map((st, idx) => {
              const selected = activeStageIdx === idx;
              return (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.8}
                  style={[styles.stageChip, selected && styles.stageChipActive]}
                  onPress={() => {
                    setActiveStageIdx(idx);
                    onSpeakChunk?.(st.text.replace(/\.\.\.$/, ''));
                  }}
                >
                  <Text style={[styles.stageChipText, selected && styles.stageChipTextActive]}>
                    {rtl ? st.labelFa : st.labelEn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.stagePreviewBox}
            onPress={() => onSpeakChunk?.((progressiveStages[activeStageIdx]?.text || '').replace(/\.\.\.$/, ''))}
          >
            <Text style={styles.stagePreviewText}>
              {progressiveStages[activeStageIdx]?.text}
            </Text>
            <View style={styles.chunkSpeakBadge}>
              <Volume2 size={14} color="#FF4D15" />
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* تمرین تکه-تکه برای جمله‌های طولانی (الگوی Speak) */}
      {activeStepIndex !== 2 && sentenceChunks.length >= 2 && (
        <View style={styles.vocabCollapseWrap}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.chunkToggleBtn, rtl && styles.rowReverse]}
            onPress={() => setChunkExpanded((v) => !v)}
          >
            <View style={[styles.chunkToggleLeft, rtl && styles.rowReverse]}>
              <Scissors size={13} color="#FF4D15" />
              <Text style={styles.chunkToggleText}>
                {rtl
                  ? `تمرین تکه-تکه (${sentenceChunks.length} بخش کوتاه)`
                  : `Practice in ${sentenceChunks.length} Chunks`}
              </Text>
            </View>
            {chunkExpanded ? (
              <ChevronUp size={15} color="#FF4D15" />
            ) : (
              <ChevronDown size={15} color="#FF4D15" />
            )}
          </TouchableOpacity>

          {chunkExpanded && (
            <View style={styles.chunkList}>
              {sentenceChunks.map((chunk, idx) => (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.8}
                  style={styles.chunkItem}
                  onPress={() => onSpeakChunk?.(chunk)}
                >
                  <Text style={styles.chunkIndex}>{idx + 1}.</Text>
                  <Text style={styles.chunkText}>{chunk}</Text>
                  <View style={styles.chunkSpeakBadge}>
                    <Volume2 size={14} color="#FF4D15" />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      {/* واژگان، اصطلاحات و افعال (به‌صورت پیش‌فرض جمع شده تا تمرکز روی جمله بماند) */}
      {activeStepIndex !== 2 && vocabAndPhraseCount > 0 && (
        <View style={styles.vocabCollapseWrap}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.vocabToggleBtn, rtl && styles.rowReverse]}
            onPress={() => setVocabExpanded((v) => !v)}
          >
            <Text style={styles.vocabToggleText}>
              {rtl
                ? `لغات و اصطلاحات این جمله (${vocabAndPhraseCount})`
                : `Words & Phrases (${vocabAndPhraseCount})`}
            </Text>
            {vocabExpanded ? (
              <ChevronUp size={15} color="#6B6560" />
            ) : (
              <ChevronDown size={15} color="#6B6560" />
            )}
          </TouchableOpacity>
        </View>
      )}

      {activeStepIndex !== 2 && vocabExpanded && (
        <DialogueVocabChips
          words={currentDialogue.words}
          contextSentence={currentDialogue.dialogue}
          onOpenLeitner={onOpenLeitner}
          accentColor={accentColor}
          accentLightColor={accentLightColor}
          rtl={rtl}
          t={t}
        />
      )}

      {activeStepIndex !== 2 && activeStepIndex !== 3 && vocabExpanded && (
        <DialoguePhrases
          phrases={currentDialogue.phrases}
          sentence={currentDialogue.dialogue}
          accentColor={accentColor}
          t={t}
        />
      )}

      {activeStepIndex !== 2 && activeStepIndex !== 3 && vocabExpanded && (
        <DialogueVerbTags
          dialogueId={currentDialogue.dialogueId}
          accentColor={accentColor}
          accentLightColor={accentLightColor}
          t={t}
        />
      )}

      <WordDictionaryModal
        word={sentenceWord}
        contextSentence={currentDialogue.dialogue}
        defaultShowPersian={false}
        rtl={rtl}
        onClose={() => setSentenceWord(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  recallHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recallHeaderMuted: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#6B6560',
  },
  xpBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E9F7F1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  xpBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#0E7C5B',
  },
  recallDashedBox: {
    backgroundColor: '#FAF8F4',
    borderRadius: 18,
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: '#DFD9CE',
    paddingVertical: 20,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 12,
  },
  recallEyeCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recallPromptText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13.5,
    color: '#181615',
    textAlign: 'center',
  },
  recallShowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F2EDE4',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  recallShowBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#181615',
  },
  compareFocusFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F4F0EA',
    gap: 8,
  },
  compareFocusLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#6B6560',
  },
  compareFocusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF0EB',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  compareFocusWord: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
    color: '#FF4D15',
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EFECE6',
    padding: 18,
    marginBottom: 12,
    ...SHADOWS.level1,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  speakerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF7F2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  speakerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  speakerText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#181615',
  },
  rightControlsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  prosodyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3EFE6',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  prosodyBtnOn: {
    backgroundColor: '#F5F3FF',
    borderColor: '#DDD6FE',
  },
  prosodyBtnText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 10.5,
    color: '#6B6560',
  },
  prosodyBtnTextOn: {
    color: '#7C3AED',
    fontFamily: FONT_FAMILY.bold,
  },
  displayModeRow: {
    flexDirection: 'row',
    backgroundColor: '#F3EFE6',
    borderRadius: BORDER_RADIUS.full,
    padding: 2,
    gap: 2,
  },
  displayModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  displayModeBtnOn: {
    backgroundColor: '#FFFFFF',
    ...SHADOWS.level1,
  },
  displayModeBtnText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#6B6560',
  },
  sentenceWrap: {
    marginVertical: 4,
    alignItems: 'center',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F4F0EA',
    marginVertical: 12,
  },
  bubbleHeaderAccent: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
  bubbleHeaderMuted: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11,
    color: '#6B6560',
  },
  translationBubbleBold: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15.5,
    lineHeight: 24,
  },
  translationText: {
    color: '#66605B',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 10,
  },
  translationRecall: {
    color: '#181615',
    fontFamily: FONT_FAMILY.bold,
    fontSize: 20,
    marginTop: 6,
    marginBottom: 10,
  },
  revealBtn: {
    marginTop: 8,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: BORDER_RADIUS.full,
  },
  revealBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12.5,
  },
  noXpHint: {
    marginTop: 4,
    alignSelf: 'center',
    color: '#9CA3AF',
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
  },
  shadowBannerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BORDER_RADIUS.full,
    marginTop: 8,
  },
  evaluationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: 10,
  },
  evaluationScoreText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#065F46',
  },
  shadowBannerText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
  },
  checkWordChip: {
    alignSelf: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginTop: 8,
  },
  checkWordChipText: {
    color: '#DC2626',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
  },
  vocabCollapseWrap: {
    marginTop: 10,
  },
  vocabToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  vocabToggleText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: '#6B6560',
  },
  chunkToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF5F0',
    borderWidth: 1,
    borderColor: '#FFD9CC',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chunkToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chunkToggleText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
  chunkList: {
    marginTop: 8,
    gap: 6,
  },
  chunkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  chunkIndex: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FF4D15',
  },
  chunkText: {
    flex: 1,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13.5,
    color: '#181615',
    textAlign: 'left',
  },
  chunkSpeakBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatTargetBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#FFF0EB',
  },
  repeatTargetText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#FF4D15',
  },
  stageChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  stageChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3EFEA',
  },
  stageChipActive: {
    backgroundColor: '#FF4D15',
  },
  stageChipText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    color: '#57534E',
  },
  stageChipTextActive: {
    fontFamily: FONT_FAMILY.bold,
    color: '#FFFFFF',
  },
  stagePreviewBox: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E3DC',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  stagePreviewText: {
    flex: 1,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
    color: '#181615',
    textAlign: 'left',
  },
});
