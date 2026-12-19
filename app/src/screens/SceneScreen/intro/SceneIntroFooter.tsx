import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ArrowRight, Film, Lock } from 'lucide-react-native';

import { COLORS } from '../../../theme/colors';
import { FONT_FAMILY } from '../../../theme/typography';

interface SceneIntroAlertsProps {
  isLocked: boolean;
  lockMessage?: string;
  onOpenPaywall?: () => void;
  loadFailed: boolean;
  onRetryLoad: () => void;
  audioPrep: { done: number; total: number; failed: number; finished: boolean };
  onRetryAudio: () => void;
  t: (key: string) => string;
}

export const SceneIntroAlerts: React.FC<SceneIntroAlertsProps> = ({
  isLocked,
  lockMessage,
  onOpenPaywall,
  loadFailed,
  onRetryLoad,
  audioPrep,
  onRetryAudio,
  t,
}) => (
  <>
    {isLocked && (
      <View style={styles.lockedCard}>
        <View style={styles.lockIconCircle}>
          <Lock size={22} color={COLORS.white} />
        </View>
        <Text style={styles.lockedTitle}>این صحنه قفل است</Text>
        <Text style={styles.lockedDesc}>
          {lockMessage || 'برای تمرین این صحنه و دسترسی به تمام امکانات، اشتراک فعال لازم است.'}
        </Text>
        <TouchableOpacity style={styles.lockedBtn} activeOpacity={0.88} onPress={onOpenPaywall}>
          <Text style={styles.lockedBtnText}>مشاهده پلن‌ها و خرید اشتراک</Text>
        </TouchableOpacity>
      </View>
    )}

    {!isLocked && loadFailed && (
      <View style={styles.failRow}>
        <Text style={styles.failText}>{t('sceneLoadFailed')}</Text>
        <TouchableOpacity onPress={onRetryLoad} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={styles.retryText}>{t('sceneAudioRetry')}</Text>
        </TouchableOpacity>
      </View>
    )}

    {!isLocked && audioPrep.finished && audioPrep.failed > 0 && (
      <View style={styles.failRow}>
        <Text style={styles.failText}>
          {t('sceneAudioFailed').replace('{n}', String(audioPrep.failed))}
        </Text>
        <TouchableOpacity onPress={onRetryAudio} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={styles.retryText}>{t('sceneAudioRetry')}</Text>
        </TouchableOpacity>
      </View>
    )}
  </>
);

export const SceneIntroCtaBar: React.FC<{
  paddingBottom: number;
  isLocked: boolean;
  onOpenPaywall?: () => void;
  onEnterScene: () => void;
  audioPrep: { done: number; total: number; failed: number; finished: boolean };
  linkedVideoClip?: { id: string; title: string; duration_seconds: number } | null;
  onStartVideoClip?: () => void;
  rtl: boolean;
  t: (key: string) => string;
}> = ({
  paddingBottom, isLocked, onOpenPaywall, onEnterScene,
  audioPrep, linkedVideoClip, onStartVideoClip, rtl, t,
}) => {
  const row = rtl && styles.rowReverse;
  return (
    <View style={[styles.ctaBar, { paddingBottom }]}>
      {isLocked ? (
        <TouchableOpacity activeOpacity={0.88} style={[styles.enterBtn, row]} onPress={onOpenPaywall}>
          <Lock size={20} color={COLORS.white} />
          <Text style={styles.enterText}>قفل است · ارتقا به اشتراک ویژه</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.ctaStack}>
          {!!linkedVideoClip && !!onStartVideoClip && (
            <TouchableOpacity activeOpacity={0.88} style={[styles.videoBtn, row]} onPress={onStartVideoClip}>
              <Film size={19} color={COLORS.primary} />
              <Text style={styles.videoText}>
                {rtl
                  ? `شروع با ویدیوی زنده (${linkedVideoClip.duration_seconds || 20} ثانیه)`
                  : `Practice with Live Video (${linkedVideoClip.duration_seconds || 20}s)`}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.enterBtn, row, !audioPrep.finished && styles.waiting]}
            onPress={onEnterScene}
            disabled={!audioPrep.finished}
          >
            <Text style={styles.enterText}>
              {audioPrep.finished
                ? t('enterScene')
                : t('sceneAudioPreparing')
                    .replace('{done}', String(audioPrep.done))
                    .replace('{total}', String(audioPrep.total))}
            </Text>
            {audioPrep.finished ? (
              rtl ? (
                <ArrowLeft size={20} color="#181615" strokeWidth={2.4} />
              ) : (
                <ArrowRight size={20} color="#181615" strokeWidth={2.4} />
              )
            ) : (
              <ActivityIndicator size="small" color="#181615" />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  flipX: { transform: [{ scaleX: -1 }] },
  lockedCard: {
    backgroundColor: '#FFF8F5', borderWidth: 1.5, borderColor: '#FFCCBC',
    borderRadius: 20, padding: 20, marginBottom: 16, alignItems: 'center', gap: 8,
  },
  lockIconCircle: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF4D15',
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  lockedTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 17, color: '#181615', textAlign: 'center' },
  lockedDesc: { fontFamily: FONT_FAMILY.regular, fontSize: 13, color: '#7C2D12', textAlign: 'center', lineHeight: 21 },
  lockedBtn: { marginTop: 8, backgroundColor: '#FF4D15', paddingHorizontal: 20, paddingVertical: 11, borderRadius: 24 },
  lockedBtnText: { fontFamily: FONT_FAMILY.bold, fontSize: 13, color: '#FFFFFF' },
  failRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 10 },
  failText: { color: '#697082', fontFamily: FONT_FAMILY.regular, fontSize: 13 },
  retryText: { color: '#FF4D15', fontFamily: FONT_FAMILY.bold, fontSize: 13 },
  ctaBar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#FAF8F5' },
  ctaStack: { gap: 8 },
  videoBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#FFF0EB', borderWidth: 1.5, borderColor: '#FF4D15', borderRadius: 24, height: 48,
  },
  videoText: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#FF4D15' },
  enterBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F24E1E', borderRadius: 999, height: 56, gap: 10,
    shadowColor: '#F24E1E', shadowOpacity: 0.25, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  enterText: { color: '#181615', fontFamily: FONT_FAMILY.bold, fontSize: 16.5 },
  waiting: { opacity: 0.75 },
});

