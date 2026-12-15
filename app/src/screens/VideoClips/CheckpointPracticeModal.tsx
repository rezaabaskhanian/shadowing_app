import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Sound from 'react-native-nitro-sound';
import { Check, Mic, Sparkles, Square, X } from 'lucide-react-native';
import {
  checkVideoCheckpointVoice,
  type CheckpointCheckResult,
  type VideoClipLine,
} from '../../api/videoClips';
import { ensureMicPermission } from '../../services/micPermission';
import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';

interface CheckpointPracticeModalProps {
  visible: boolean;
  clipId: string;
  line: VideoClipLine | null;
  onResumeVideo: () => void;
}

export const CheckpointPracticeModal: React.FC<CheckpointPracticeModalProps> = ({
  visible,
  clipId,
  line,
  onResumeVideo,
}) => {
  const exercises = line?.exercises || [];
  const [exIdx, setExIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [checking, setChecking] = useState(false);
  const [voiceResult, setVoiceResult] = useState<CheckpointCheckResult | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setExIdx(0);
      setPickedOption(null);
      setRecording(false);
      setChecking(false);
      setVoiceResult(null);
      setVoiceError(null);
    }
  }, [visible, line?.position]);

  if (!visible || !line) return null;

  const currentEx = exercises[exIdx];
  const hasMore = exIdx + 1 < exercises.length;

  const startVoice = async () => {
    const granted = await ensureMicPermission();
    if (!granted) {
      setVoiceError('اجازه میکروفون لازم است.');
      return;
    }
    setVoiceError(null);
    setVoiceResult(null);
    try {
      await Sound.startRecorder();
      setRecording(true);
    } catch {
      setVoiceError('شروع ضبط ناموفق بود.');
    }
  };

  const stopVoice = async () => {
    setRecording(false);
    setChecking(true);
    try {
      const path = await Sound.stopRecorder();
      const res = await checkVideoCheckpointVoice(clipId, {
        linePosition: line.position,
        filePath: path,
      });
      setVoiceResult(res);
    } catch {
      setVoiceError('بررسی صدا ناموفق بود؛ دوباره تلاش کنید.');
    } finally {
      setChecking(false);
    }
  };

  const goNextOrResume = () => {
    setPickedOption(null);
    setVoiceResult(null);
    setVoiceError(null);
    if (hasMore) {
      setExIdx((i) => i + 1);
    } else {
      onResumeVideo();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onResumeVideo}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <View style={styles.badge}>
              <Sparkles size={13} color={COLORS.primary} />
              <Text style={styles.badgeText}>
                {exercises.length > 0
                  ? `تمرین عبارت (${exIdx + 1} از ${exercises.length})`
                  : 'نکته کلیدی ویدیو'}
              </Text>
            </View>
            <TouchableOpacity onPress={onResumeVideo} style={styles.closeBtn}>
              <X size={18} color={COLORS.muted} />
            </TouchableOpacity>
          </View>

          {/* Original Dialogue Context */}
          <View style={styles.dialogueBox}>
            <Text style={styles.dialogueEn}>{line.text}</Text>
            {!!line.translation_fa && (
              <Text style={styles.dialogueFa}>{line.translation_fa}</Text>
            )}
            {!!line.target_phrase && (
              <View style={styles.phraseRow}>
                <Text style={styles.phraseText}>{line.target_phrase}</Text>
                {!!line.phrase_meaning_fa && (
                  <Text style={styles.phraseFa}> — {line.phrase_meaning_fa}</Text>
                )}
              </View>
            )}
          </View>

          {/* 3-Level Exercise Content */}
          {!currentEx ? (
            <TouchableOpacity style={styles.primaryBtn} onPress={onResumeVideo}>
              <Text style={styles.primaryBtnText}>ادامه ویدیو</Text>
            </TouchableOpacity>
          ) : currentEx.type === 'meaning_choice' || currentEx.type === 'fill_blank' ? (
            <View style={styles.exWrap}>
              <Text style={styles.exPrompt}>{currentEx.prompt_fa}</Text>
              {currentEx.type === 'fill_blank' && !!currentEx.blank_sentence && (
                <Text style={styles.blankSentence}>{currentEx.blank_sentence}</Text>
              )}
              <View style={styles.optionsCol}>
                {(currentEx.options || []).map((opt, idx) => {
                  const picked = pickedOption === idx;
                  const isCorrect = idx === (currentEx.answer_index ?? 0);
                  const showState = pickedOption !== null;
                  return (
                    <TouchableOpacity
                      key={idx}
                      disabled={showState}
                      onPress={() => setPickedOption(idx)}
                      style={[
                        styles.optionBtn,
                        showState && isCorrect && styles.optionCorrect,
                        showState && picked && !isCorrect && styles.optionWrong,
                      ]}
                    >
                      <Text style={styles.optionText}>{opt}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {pickedOption !== null && (
                <TouchableOpacity style={styles.primaryBtn} onPress={goNextOrResume}>
                  <Text style={styles.primaryBtnText}>
                    {hasMore ? 'مرحله بعد' : 'ادامه ویدیو'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.exWrap}>
              <Text style={styles.exPrompt}>{currentEx.prompt_fa}</Text>
              {!!currentEx.prompt_en && (
                <Text style={styles.blankSentence}>{currentEx.prompt_en}</Text>
              )}

              {voiceResult && (
                <View style={styles.resultCard}>
                  {!!voiceResult.transcript && (
                    <Text style={styles.transcriptText}>
                      شما گفتید: «{voiceResult.transcript}»
                    </Text>
                  )}
                  <View style={styles.dimRow}>
                    <Text
                      style={[
                        styles.dimBadge,
                        { color: voiceResult.content_correct ? COLORS.tertiary : COLORS.error },
                      ]}
                    >
                      {voiceResult.content_correct ? '✓ معنی درست' : '✗ نیاز به اصلاح معنی'}
                    </Text>
                    <Text
                      style={[
                        styles.dimBadge,
                        { color: voiceResult.target_phrase_used ? COLORS.tertiary : COLORS.warning },
                      ]}
                    >
                      {voiceResult.target_phrase_used ? '✓ عبارت هدف استفاده شد' : '• عبارت هدف استفاده نشد'}
                    </Text>
                  </View>
                  {!!voiceResult.feedback_fa && (
                    <Text style={styles.feedbackFa}>{voiceResult.feedback_fa}</Text>
                  )}
                </View>
              )}

              {!!voiceError && <Text style={styles.errorText}>{voiceError}</Text>}

              <TouchableOpacity
                style={[styles.micBtn, recording && styles.micBtnRecording]}
                onPress={recording ? stopVoice : startVoice}
                disabled={checking}
              >
                {checking ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : recording ? (
                  <Square size={22} color={COLORS.white} fill={COLORS.white} />
                ) : (
                  <Mic size={24} color={COLORS.white} />
                )}
              </TouchableOpacity>
              <Text style={styles.micHint}>
                {checking
                  ? 'در حال بررسی با Whisper...'
                  : recording
                  ? 'در حال ضبط... توقف'
                  : 'با صدای بلند جواب بده'}
              </Text>

              <TouchableOpacity style={styles.doneBtn} onPress={goNextOrResume}>
                <Check size={16} color={COLORS.white} />
                <Text style={styles.primaryBtnText}>
                  {hasMore ? 'مرحله بعد' : 'ادامه ویدیو'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 22, 21, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 14,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 12, color: COLORS.primary },
  closeBtn: { padding: 4 },
  dialogueBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  dialogueEn: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: COLORS.text, textAlign: 'left' },
  dialogueFa: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: COLORS.muted, textAlign: 'right' },
  phraseRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  phraseText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: COLORS.primary },
  phraseFa: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: COLORS.text },
  exWrap: { gap: 10, alignItems: 'center' },
  exPrompt: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: COLORS.text, textAlign: 'right', alignSelf: 'stretch' },
  blankSentence: { fontFamily: FONT_FAMILY.bold, fontSize: 16, color: COLORS.text, textAlign: 'center' },
  optionsCol: { alignSelf: 'stretch', gap: 8 },
  optionBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
  },
  optionCorrect: { borderColor: COLORS.tertiary, backgroundColor: COLORS.tertiaryLight },
  optionWrong: { borderColor: COLORS.error, backgroundColor: COLORS.errorLight },
  optionText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 14, color: COLORS.text, textAlign: 'center' },
  resultCard: {
    alignSelf: 'stretch',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  transcriptText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: COLORS.muted, textAlign: 'right' },
  dimRow: { flexDirection: 'row', justifyContent: 'space-around' },
  dimBadge: { fontFamily: FONT_FAMILY.bold, fontSize: 12 },
  feedbackFa: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: COLORS.text, textAlign: 'right' },
  errorText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: COLORS.error },
  micBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtnRecording: { backgroundColor: COLORS.error },
  micHint: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: COLORS.muted },
  primaryBtn: {
    alignSelf: 'stretch',
    backgroundColor: COLORS.primary,
    borderRadius: 999,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: COLORS.tertiary,
    borderRadius: 999,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 14.5, color: COLORS.white },
});

