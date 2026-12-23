import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronsRightIcon, MessageSquare, Mic, RotateCcw, Square, Volume2 } from 'lucide-react-native';

import { ListeningWaveStrip, MicPulseRing } from '../../../components/ListeningPulse';
import { FONT_FAMILY } from '../../../theme/typography';
import { StitchChatInputDock } from './StitchChatInputDock';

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
    <View style={[styles.dock, { paddingBottom: Math.max(insetsBottom, 14) + 10 }]}>
      <ListeningWaveStrip active={!isKaraoke && recording} />

      <View style={styles.controlsRow}>
        <TouchableOpacity style={[styles.sidePill, rtl && styles.rowReverse]} onPress={onReplay} activeOpacity={0.8}>
          <RotateCcw size={15} color="#181615" strokeWidth={2.2} />
          {/* <Text style={styles.sidePillText}>{rtl ? 'تکرار' : 'Replay'}</Text> */}
        </TouchableOpacity>
        <View style={styles.micWrap}>
          <MicPulseRing active={!isKaraoke && recording} size={68} color="#F24E1E" />
          <TouchableOpacity
            style={[styles.mainBtn, !isKaraoke && recording && styles.mainBtnRec]}
            onPress={isKaraoke ? onReplay : onToggleRecord}
            activeOpacity={0.86}
          >
            {isKaraoke ? (
              <Volume2 size={26} color="#181615" strokeWidth={2.2} />
            ) : recording ? (
              <Square size={22} color="#181615" strokeWidth={2.4} />
            ) : (
              <Mic size={26} color="#181615" strokeWidth={2.2} />
            )}
          </TouchableOpacity>
        </View>



        <TouchableOpacity style={[styles.sidePill, rtl && styles.rowReverse]} onPress={onNext} activeOpacity={0.8}>
          {rtl ? <ChevronRight size={16} color="#181615" strokeWidth={2.4} /> : <ChevronRight size={16} color="#181615" strokeWidth={2.4} />}
          {/* <Text style={styles.sidePillText}>{rtl ? 'بعدی' : 'Next'}</Text> */}
        </TouchableOpacity>

      </View>

      {!isKaraoke && !recording && onToggleChatMode && (
        <TouchableOpacity
          style={[styles.chatPill, rtl && styles.rowReverse]}
          onPress={onToggleChatMode}
          activeOpacity={0.8}
        >
          <MessageSquare size={14} color="#57534E" />
          <Text style={styles.chatText}>
            {rtl ? 'الان نمی‌توانم صحبت کنم (حالت چت)' : "Can't speak now (chat mode)"}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  dock: { backgroundColor: '#FAF8F5', paddingHorizontal: 24, paddingTop: 12, gap: 12 },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sidePill: {
    minWidth: 74,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F2EFEA',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  sidePillText: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#181615' },
  micWrap: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  mainBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#F24E1E', alignItems: 'center', justifyContent: 'center' },
  mainBtnRec: { backgroundColor: '#DC2626' },
  chatPill: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 6,
    paddingHorizontal: 15, paddingVertical: 8, borderRadius: 999, backgroundColor: '#EFECE6',
  },
  chatText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#57534E' },
});
