import React, { useCallback, useState } from 'react';
import {
  NativeModules,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mic,
  Play,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';

import { COLORS, SPACING } from '../theme/colors';
import { FONT_FAMILY, TEXT_STYLES } from '../theme/typography';
import { AudioPlayer } from '../components/AudioPlayer';
import { ensureMicPermission } from '../services/micPermission';
import { useLanguage } from '../data/i18n';

const { SystemTts } = NativeModules;

interface GuestDemoScreenProps {
  onClose: () => void;
  onStartRegister: () => void;
}

const DEMO_LINES = [
  {
    speaker: 'Barista',
    en: 'Hi! What can I get started for you today?',
    fa: 'سلام! امروز چه نوشیدنی‌ای براتون آماده کنم؟',
  },
  {
    speaker: 'You',
    en: "I'd like an iced latte with oat milk, please.",
    fa: 'لطفاً یه آیس لاته با شیر جو دو سر می‌خوام.',
  },
];

/**
 * تجربه‌ی سریع ۶۰ ثانیه‌ای بدون نیاز به ثبت‌نام: کاربر قبل از ساخت حساب،
 * یک صحنه‌ی واقعی را می‌شنود، تکرار و ضبط می‌کند و حس اصلی اپ را می‌گیرد.
 */
export const GuestDemoScreen: React.FC<GuestDemoScreenProps> = ({
  onClose,
  onStartRegister,
}) => {
  const { language } = useLanguage();
  const rtl = language === 'fa';
  const insets = useSafeAreaInsets();

  const [activeIdx, setActiveIdx] = useState(1);
  const [recording, setRecording] = useState(false);
  const [recordedPath, setRecordedPath] = useState<string | null>(null);
  const [actionCommand, setActionCommand] = useState<
    'none' | 'start_record' | 'stop_record' | 'play_recording'
  >('none');
  const [actionNonce, setActionNonce] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const currentLine = DEMO_LINES[activeIdx];

  const speakLine = useCallback((text: string) => {
    if (SystemTts && typeof SystemTts.speak === 'function') {
      SystemTts.speak(text).catch(() => { });
    }
  }, []);

  const handleToggleRecord = useCallback(async () => {
    setMicError(null);
    if (recording) {
      setActionCommand('stop_record');
      setActionNonce((n) => n + 1);
      return;
    }
    const granted = await ensureMicPermission();
    if (!granted) {
      setMicError('برای تمرین تلفظ اجازه دسترسی به میکروفون لازم است');
      return;
    }
    setActionCommand('start_record');
    setActionNonce((n) => n + 1);
  }, [recording]);

  const handlePlayRecording = useCallback(() => {
    if (!recordedPath) return;
    setActionCommand('play_recording');
    setActionNonce((n) => n + 1);
  }, [recordedPath]);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 16) + 8,
          paddingBottom: Math.max(insets.bottom, 16) + 12,
        },
      ]}
    >
      <AudioPlayer
        uri={null}
        shouldPlay={false}
        actionCommand={actionCommand}
        actionNonce={actionNonce}
        loadedRecordingPath={recordedPath}
        recordingProfile="speech"
        onRecordingStatusUpdate={(status, filePath) => {
          if (status === 'recording') {
            setRecording(true);
            return;
          }
          setRecording(false);
          setActionCommand('none');
          if (status === 'error') {
            setMicError('مشکل در ضبط صدا — لطفاً دوباره امتحان کنید');
            return;
          }
          if (status === 'stopped' && filePath) {
            setRecordedPath(filePath);
          }
        }}
        onRecordedPlaybackEnd={() => setActionCommand('none')}
      />

      <View style={[styles.header, rtl && styles.rowReverse]}>
        <View style={styles.badge}>
          <Sparkles size={14} color={COLORS.primary} />
          <Text style={styles.badgeText}>تست سریع بدون ثبت‌نام</Text>
        </View>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
          <X size={18} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sceneHeroCard}>
          <Text style={styles.sceneTag}>☕ سناریوی کافه • سطح کاربردی</Text>
          <Text style={styles.sceneTitle}>At the Coffee Shop</Text>
          <Text style={styles.sceneDesc}>
            اول جمله را بشنو، بعد مثل باریستا یا مشتری تکرارش کن و صدات را بشنو!
          </Text>
        </View>

        <View style={styles.linesBox}>
          {DEMO_LINES.map((line, i) => {
            const selected = i === activeIdx;
            return (
              <TouchableOpacity
                key={i}
                style={[styles.lineCard, selected && styles.lineCardActive]}
                activeOpacity={0.85}
                onPress={() => {
                  setActiveIdx(i);
                  speakLine(line.en);
                }}
              >
                <View style={styles.lineTop}>
                  <Text style={styles.speakerLabel}>{line.speaker}</Text>
                  <TouchableOpacity
                    style={styles.listenBtn}
                    onPress={() => speakLine(line.en)}
                  >
                    <Volume2 size={15} color={COLORS.primary} />
                    <Text style={styles.listenText}>شنیدن</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.lineEn}>{line.en}</Text>
                <Text style={styles.lineFa}>{line.fa}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.practiceCard}>
          <Text style={styles.practiceTitle}>نوبت توئه! این جمله را تکرار کن:</Text>
          <Text style={styles.targetSentence}>{currentLine.en}</Text>

          <TouchableOpacity
            style={[styles.micBtn, recording && styles.micBtnActive]}
            onPress={handleToggleRecord}
            activeOpacity={0.85}
          >
            {recording ? (
              <Square size={22} color={COLORS.white} fill={COLORS.white} />
            ) : (
              <Mic size={24} color={COLORS.white} />
            )}
          </TouchableOpacity>
          <Text style={styles.micHint}>
            {recording
              ? 'در حال ضبط... بعد از گفتن جمله دوباره بزن'
              : 'بزن و با صدای بلند تکرار کن'}
          </Text>

          {!!micError && <Text style={styles.errorText}>{micError}</Text>}

          {!!recordedPath && (
            <View style={styles.resultBox}>
              <View style={styles.resultHeader}>
                <CheckCircle2 size={18} color="#2F8A5B" />
                <Text style={styles.resultTitle}>عالی! صدات ضبط شد 🎉</Text>
              </View>
              <Text style={styles.resultSub}>
                برای گرفتن نمره تلفظ هوش مصنوعی، ۵۰+ صحنه‌ی تصویری و مکالمه زنده با شخصیت‌ها، رایگان ثبت‌نام کن:
              </Text>
              <TouchableOpacity
                style={styles.replayBtn}
                onPress={handlePlayRecording}
                activeOpacity={0.8}
              >
                <Play size={14} color={COLORS.primary} />
                <Text style={styles.replayText}>شنیدن صدای خودم</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.ctaBtn}
        onPress={onStartRegister}
        activeOpacity={0.88}
      >
        <Text style={styles.ctaText}>
          {recordedPath ? 'ساخت حساب رایگان و دیدن نمره AI' : 'ثبت‌نام رایگان و ورود به اپ'}
        </Text>
        {rtl ? (
          <ArrowLeft size={18} color={COLORS.white} />
        ) : (
          <ArrowRight size={18} color={COLORS.white} />
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FDFBF7',
    paddingHorizontal: SPACING.l,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.m,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF3EE',
    borderWidth: 1,
    borderColor: '#F6CDBE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  badgeText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
  },
  closeBtn: {
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#EFECE6',
  },
  content: {
    gap: 14,
    paddingBottom: 20,
  },
  sceneHeroCard: {
    backgroundColor: '#FFF3EE',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F6CDBE',
    gap: 4,
  },
  sceneTag: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
  },
  sceneTitle: {
    ...TEXT_STYLES.headlineSm,
    color: COLORS.text,
    textAlign: 'left',
  },
  sceneDesc: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  linesBox: {
    gap: 10,
  },
  lineCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFECE6',
    gap: 4,
  },
  lineCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFFAF7',
  },
  lineTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  speakerLabel: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
    fontFamily: FONT_FAMILY.bold,
  },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#FFF3EE',
  },
  listenText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.semiBold,
  },
  lineEn: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.text,
    fontFamily: FONT_FAMILY.semiBold,
    textAlign: 'left',
  },
  lineFa: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  practiceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFECE6',
    alignItems: 'center',
    gap: 10,
  },
  practiceTitle: {
    ...TEXT_STYLES.labelMd,
    color: COLORS.textSecondary,
  },
  targetSentence: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.text,
    fontFamily: FONT_FAMILY.bold,
    textAlign: 'center',
  },
  micBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  micBtnActive: {
    backgroundColor: COLORS.error,
  },
  micHint: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.muted,
  },
  errorText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.error,
  },
  resultBox: {
    width: '100%',
    backgroundColor: '#EEF9F2',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BFE5CE',
    gap: 6,
    alignItems: 'center',
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resultTitle: {
    ...TEXT_STYLES.labelMd,
    color: '#1F6B43',
    fontFamily: FONT_FAMILY.bold,
  },
  resultSub: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  replayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#F6CDBE',
    marginTop: 2,
  },
  replayText: {
    ...TEXT_STYLES.labelSm,
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.semiBold,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    paddingVertical: 14,
    marginTop: 8,
  },
  ctaText: {
    ...TEXT_STYLES.bodyMd,
    color: COLORS.white,
    fontFamily: FONT_FAMILY.bold,
  },
});
