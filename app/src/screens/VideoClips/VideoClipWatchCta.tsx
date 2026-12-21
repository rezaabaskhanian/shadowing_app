import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { HelpCircle, Mic, RotateCcw } from 'lucide-react-native';

import { FONT_FAMILY } from '../../theme/typography';

interface VideoClipWatchCtaProps {
  rtl: boolean;
  quizCount: number;
  onStartRoleplay: () => void;
  onReplay: () => void;
  onOpenQuiz: () => void;
}

/**
 * Voice-first footer for the Watch step: analytics showed 71% of clip users
 * jump into roleplay while only 7% take the quiz, so Roleplay is the primary CTA
 * and the comprehension quiz is a quiet optional shortcut.
 */
export const VideoClipWatchCta: React.FC<VideoClipWatchCtaProps> = ({
  rtl,
  quizCount,
  onStartRoleplay,
  onReplay,
  onOpenQuiz,
}) => {
  const rr = rtl ? styles.rowReverse : undefined;

  return (
    <View style={styles.wrap}>
      <View style={[styles.mainRow, rr]}>
        <TouchableOpacity style={[styles.primaryBtn, rr]} onPress={onStartRoleplay} activeOpacity={0.88}>
          <Mic size={18} color="#FFFFFF" strokeWidth={2.3} />
          <Text style={styles.primaryText}>
            {rtl ? 'اجرای نقش با صدا' : 'Speak the role'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.replayBtn, rr]} onPress={onReplay} activeOpacity={0.82}>
          <RotateCcw size={16} color="#181615" />
          <Text style={styles.replayText}>{rtl ? 'بازپخش' : 'Replay'}</Text>
        </TouchableOpacity>
      </View>

      {quizCount > 0 && (
        <TouchableOpacity style={[styles.quizLink, rr]} onPress={onOpenQuiz} activeOpacity={0.76}>
          <HelpCircle size={13} color="#6B6560" />
          <Text style={styles.quizLinkText}>
            {rtl ? 'سؤال‌های درک مطلب (اختیاری)' : 'Comprehension quiz (optional)'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  wrap: { gap: 8 },
  mainRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 2,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#F24E1E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#F24E1E',
    shadowOpacity: 0.24,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  primaryText: { fontFamily: FONT_FAMILY.bold, fontSize: 15, color: '#FFFFFF' },
  replayBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  replayText: { fontFamily: FONT_FAMILY.semiBold, fontSize: 13.5, color: '#181615' },
  quizLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  quizLinkText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
});

