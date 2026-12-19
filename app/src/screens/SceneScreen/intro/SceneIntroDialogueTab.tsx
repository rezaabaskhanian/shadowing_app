import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Pause, Play } from 'lucide-react-native';

import { FONT_FAMILY } from '../../../theme/typography';
import type { DialogueItem } from '../../../data/scenarios';

interface SceneIntroDialogueTabProps {
  dialogueItems: DialogueItem[];
  showAllDialogues: boolean;
  onShowAllDialogues: () => void;
  onEnterScene: () => void;
  onPlayPreviewLine: (item: DialogueItem) => void;
  playingLineId?: string | null;
  audioReady: boolean;
  rtl: boolean;
  t: (key: string) => string;
}

export const SceneIntroDialogueTab: React.FC<SceneIntroDialogueTabProps> = ({
  dialogueItems,
  showAllDialogues,
  onShowAllDialogues,
  onEnterScene,
  onPlayPreviewLine,
  playingLineId,
  audioReady,
  rtl,
  t,
}) => {
  const previewDialogues = showAllDialogues ? dialogueItems : dialogueItems.slice(0, 3);
  const moreCount = Math.max(0, dialogueItems.length - previewDialogues.length);

  return (
    <View style={styles.container}>
      {moreCount > 0 && (
        <View style={[styles.headerRow, rtl && styles.rowReverse]}>
          <Text style={[styles.headerLabel, rtl && styles.textRight]}>
            {t('dialoguePreview')}
          </Text>
          <TouchableOpacity onPress={onShowAllDialogues} activeOpacity={0.75}>
            <Text style={styles.moreLink}>
              {moreCount} {t('moreSentencesSuffix')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {previewDialogues.map((item, index) => {
        const itemKey = item.id || String(index);
        const isPlaying = playingLineId === itemKey;
        const isHighlighted = isPlaying || (!playingLineId && index === 0);

        return (
          <TouchableOpacity
            key={itemKey}
            activeOpacity={0.82}
            style={styles.card}
            onPress={onEnterScene}
            disabled={!audioReady}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.playCircle, isHighlighted && styles.playCircleActive]}
              onPress={() => onPlayPreviewLine(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              {isPlaying ? (
                <Pause size={15} color="#C94A24" fill="#C94A24" />
              ) : (
                <Play
                  size={15}
                  color={isHighlighted ? '#C94A24' : '#181615'}
                  fill={isHighlighted ? '#C94A24' : '#181615'}
                  style={styles.playIconOffset}
                />
              )}
            </TouchableOpacity>

            <View style={styles.textCol}>
              <Text style={styles.enText}>{item.dialogue}</Text>
              {!!item.translation && (
                <Text style={[styles.faText, rtl && styles.textRight]}>
                  {item.translation}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  textRight: { textAlign: 'right' },
  container: { marginBottom: 8 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerLabel: { fontFamily: FONT_FAMILY.bold, fontSize: 14, color: '#181615' },
  moreLink: { fontFamily: FONT_FAMILY.bold, fontSize: 12.5, color: '#B94A2A' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ECE7DF',
    padding: 16,
    marginBottom: 12,
    shadowColor: '#181615',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  playCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircleActive: {
    backgroundColor: '#FCEEE8',
  },
  playIconOffset: { marginLeft: 2 },
  textCol: { flex: 1, gap: 6 },
  enText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15.5,
    lineHeight: 23,
    color: '#181615',
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  faText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 20,
    color: '#6B6560',
  },
});
