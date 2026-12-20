import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronRight, Mic, Send } from 'lucide-react-native';

import { FONT_FAMILY } from '../../../theme/typography';

interface StitchChatInputDockProps {
  insetsBottom: number;
  rtl: boolean;
  isQa: boolean;
  checking: boolean;
  onSubmitText: (text: string) => void;
  onSwitchToVoice: () => void;
  onNext: () => void;
}

export const StitchChatInputDock: React.FC<StitchChatInputDockProps> = ({
  insetsBottom,
  rtl,
  isQa,
  checking,
  onSubmitText,
  onSwitchToVoice,
  onNext,
}) => {
  const [text, setText] = useState('');

  const handleSend = () => {
    const clean = text.trim();
    if (!clean || checking) return;
    setText('');
    onSubmitText(clean);
  };

  const canSend = Boolean(text.trim()) && !checking;
  const placeholder = isQa
    ? (rtl ? 'پاسخت را به انگلیسی بنویس...' : 'Type your answer in English...')
    : (rtl ? 'جمله انگلیسی را تایپ کن...' : 'Type the English sentence...');

  return (
    <View style={[styles.dock, { paddingBottom: Math.max(insetsBottom, 12) }]}>
      <View style={[styles.topRow, rtl && styles.rowReverse]}>
        <TouchableOpacity
          style={[styles.voicePill, rtl && styles.rowReverse]}
          onPress={onSwitchToVoice}
          activeOpacity={0.82}
        >
          <Mic size={13} color="#C2410C" />
          <Text style={styles.voicePillText}>
            {rtl ? 'برگشت به میکروفون' : 'Use microphone'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skipBtn} onPress={onNext} activeOpacity={0.8}>
          <ChevronRight size={18} color="#181615" />
        </TouchableOpacity>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor="#A39D96"
          autoCapitalize="sentences"
          autoCorrect={false}
          returnKeyType="send"
          blurOnSubmit={false}
          onSubmitEditing={handleSend}
          editable={!checking}
        />
        <TouchableOpacity
          style={[styles.sendBtn, !canSend && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!canSend}
          activeOpacity={0.85}
        >
          {checking ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Send size={18} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  dock: {
    backgroundColor: '#FAF8F5',
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
    paddingHorizontal: 14,
    paddingTop: 8,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  voicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF0EB',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  voicePillText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: '#C2410C',
  },
  skipBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2EFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DFD5',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 15,
    color: '#181615',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F24E1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});

