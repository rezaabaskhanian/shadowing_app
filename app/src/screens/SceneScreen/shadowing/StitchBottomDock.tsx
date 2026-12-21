import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, MessageSquare, Mic, Play, RotateCcw, Square, Volume2 } from 'lucide-react-native';

import { ListeningWaveStrip, MicPulseRing } from '../../../components/ListeningPulse';
import { FONT_FAMILY } from '../../../theme/typography';
import { StitchChatInputDock } from './StitchChatInputDock';
import { stitchStyles } from './StitchShadowingStyles';

interface StitchBottomDockProps {
  insetsBottom: number;
  isKaraoke: boolean;
  playing: boolean;
  recording: boolean;
  rtl?: boolean;
  isQa?: boolean;
  chatMode?: boolean;
  checking?: boolean;
  onReplay: () => void;
  onToggleRecord: () => void;
  onNext: () => void;
  onToggleChatMode?: () => void;
  onSubmitText?: (text: string) => void;
}

export const StitchBottomDock: React.FC<StitchBottomDockProps> = ({
  insetsBottom,
  isKaraoke,
  playing,
  recording,
  rtl = true,
  isQa = false,
  chatMode = false,
  checking = false,
  onReplay,
  onToggleRecord,
  onNext,
  onToggleChatMode,
  onSubmitText,
}) => {
  if (chatMode && !isKaraoke && onSubmitText && onToggleChatMode) {
    return (
      <StitchChatInputDock
        insetsBottom={insetsBottom}
        rtl={rtl}
        isQa={isQa}
        checking={checking}
        onSubmitText={onSubmitText}
        onSwitchToVoice={onToggleChatMode}
        onNext={onNext}
      />
    );
  }

  return (
    <View style={[stitchStyles.bottomDock, { paddingBottom: Math.max(insetsBottom, 16) + 8 }]}>
      <ListeningWaveStrip active={!isKaraoke && recording} />
      <View style={stitchStyles.controlsRow}>
        <TouchableOpacity style={stitchStyles.dockSideBtn} onPress={onReplay} activeOpacity={0.8}>
          <RotateCcw size={20} color="#181615" />
        </TouchableOpacity>

        <View style={styles.micWrap}>
          <MicPulseRing active={!isKaraoke && recording} size={74} color="#DC2626" />
          <TouchableOpacity
            style={[
              stitchStyles.mainActionCircle,
              !isKaraoke && recording && stitchStyles.mainActionCircleRecording,
            ]}
            onPress={isKaraoke ? onReplay : onToggleRecord}
            activeOpacity={0.88}
          >
            {isKaraoke ? (
              playing ? (
                <Volume2 size={28} color="#FFFFFF" />
              ) : (
                <Play size={28} color="#FFFFFF" fill="#FFFFFF" />
              )
            ) : recording ? (
              <Square size={24} color="#FFFFFF" fill="#FFFFFF" />
            ) : (
              <Mic size={30} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={stitchStyles.dockSideBtn} onPress={onNext} activeOpacity={0.8}>
          <ChevronRight size={20} color="#181615" />
        </TouchableOpacity>
      </View>

      {!isKaraoke && !recording && onToggleChatMode && (
        <TouchableOpacity
          style={[styles.cantSpeakPill, rtl && styles.rowReverse]}
          onPress={onToggleChatMode}
          activeOpacity={0.8}
        >
          <MessageSquare size={14} color="#6B6560" />
          <Text style={styles.cantSpeakText}>
            {rtl ? 'الان نمی‌توانم صحبت کنم (حالت چت)' : "Can't speak now (chat mode)"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  micWrap: { alignItems: 'center', justifyContent: 'center' },
  cantSpeakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F2EFEA',
  },
  cantSpeakText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: '#57534E',
  },
});
