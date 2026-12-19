import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Languages, Mic, RotateCcw, Volume2 } from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { GradientFill } from '../../components/GradientFill';
import type { DialogueItem } from '../../data/scenarios';

interface SceneExploreModeProps {
  currentDialogue: DialogueItem;
  onStartShadowing: () => void;
  onPlayLine: () => void;
  onReplayConversation: () => void;
  sceneFinished?: boolean;
  rtl: boolean;
  t: (key: string) => string;
}

export const SceneExploreMode: React.FC<SceneExploreModeProps> = ({
  currentDialogue,
  onStartShadowing,
  onPlayLine,
  onReplayConversation,
  sceneFinished = false,
  rtl,
  t,
}) => {
  const [showMeaning, setShowMeaning] = useState(false);

  useEffect(() => {
    setShowMeaning(false);
  }, [currentDialogue.dialogue]);

  const row = rtl && styles.rowReverse;
  const meaningLabel = rtl
    ? showMeaning ? 'مخفی کردن معنی' : 'نمایش معنی'
    : showMeaning ? 'Hide' : 'Meaning';

  return (
    <View style={styles.container}>
      <View style={styles.lineCard}>
        <View style={[styles.cardHeader, row]}>
          <View style={[styles.speakerGroup, row]}>
            <View style={styles.speakerPill}>
              <Text style={styles.speakerText}>
                {(currentDialogue.speaker || 'SPEAKER').toUpperCase()}
              </Text>
            </View>
            <Text style={styles.firstLineLabel}>{t('exploreFirstLine')}</Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.meaningToggleBtn}
              onPress={() => setShowMeaning((v) => !v)}
              activeOpacity={0.8}
            >
              <Languages size={14} color="#4B5563" />
              <Text style={styles.meaningToggleText}>{meaningLabel}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.speakerBtn} onPress={onPlayLine} activeOpacity={0.8}>
              <Volume2 size={18} color={COLORS.primary} fill={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.centeredTextBlock}>
          <Text style={styles.englishText}>{currentDialogue.dialogue}</Text>
          {showMeaning && !!currentDialogue.translation && (
            <Text style={styles.translationText}>{currentDialogue.translation}</Text>
          )}
        </View>
      </View>

      <View style={styles.actionsStack}>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.replaySceneBtn, sceneFinished && styles.replaySceneBtnHighlighted]}
          onPress={onReplayConversation}
        >
          <View style={[styles.btnInner, row]}>
            <View style={styles.replayIconBadge}>
              <RotateCcw size={16} color={COLORS.primary} strokeWidth={2.3} />
            </View>
            <Text style={styles.replaySceneText}>
              {rtl ? 'پخش دوباره مکالمه از اول' : 'Replay Conversation from Start'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.startShadowingCtaBtn}
          onPress={onStartShadowing}
        >
          <GradientFill from="#FF4D15" to="#FF6B35" horizontal />
          <View style={[styles.btnInner, row]}>
            <View style={styles.micIconBadge}>
              <Mic size={19} color={COLORS.white} />
            </View>
            <Text style={styles.startShadowingCtaText}>
              {rtl ? 'شروع شدویینگ' : 'Start Shadowing'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  container: { flex: 1, paddingTop: 6, gap: 16, justifyContent: 'space-between' },
  lineCard: {
    backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EFECE6',
    padding: 16, shadowColor: '#181615', shadowOpacity: 0.04, shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 }, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  speakerGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  speakerPill: { backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8 },
  speakerText: { color: COLORS.primary, fontFamily: FONT_FAMILY.bold, fontSize: 12, letterSpacing: 0.8 },
  firstLineLabel: { color: COLORS.muted, fontFamily: FONT_FAMILY.regular, fontSize: 11 },
  speakerBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  meaningToggleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: '#F3EFEA',
  },
  meaningToggleText: { fontFamily: FONT_FAMILY.medium, fontSize: 11.5, color: '#4B5563' },
  centeredTextBlock: { paddingTop: 18, paddingBottom: 14, alignItems: 'center', justifyContent: 'center', gap: 10 },
  englishText: {
    color: COLORS.text, fontFamily: FONT_FAMILY.bold, fontSize: 22, lineHeight: 32,
    textAlign: 'center', writingDirection: 'ltr',
  },
  translationText: { color: COLORS.textSecondary, fontFamily: FONT_FAMILY.regular, fontSize: 14.5, textAlign: 'center' },
  actionsStack: { gap: 10, marginTop: 'auto' },
  replaySceneBtn: {
    height: 48, borderRadius: 16, backgroundColor: '#FAF7F2', borderWidth: 1.5, borderColor: '#E9E2D8',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16,
  },
  replaySceneBtnHighlighted: { backgroundColor: '#FFF5F0', borderColor: '#FDBA9C' },
  replayIconBadge: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#FFEAE1',
    alignItems: 'center', justifyContent: 'center',
  },
  replaySceneText: { fontFamily: FONT_FAMILY.bold, fontSize: 13.5, color: '#292524' },
  startShadowingCtaBtn: {
    height: 54, borderRadius: 18, overflow: 'hidden', backgroundColor: '#FF4D15',
    alignItems: 'center', justifyContent: 'center', elevation: 6,
    shadowColor: '#FF4D15', shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 },
  },
  micIconBadge: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  btnInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  startShadowingCtaText: { color: COLORS.white, fontFamily: FONT_FAMILY.bold, fontSize: 15.5 },
});
