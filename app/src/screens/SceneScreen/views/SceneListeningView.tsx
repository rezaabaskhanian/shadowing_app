import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Languages, Volume2, X } from 'lucide-react-native';

import { FONT_FAMILY } from '../../../theme/typography';
import {
  KEY_SHADOWING_LINES_COUNT,
  selectKeyShadowingLines,
} from '../shadowing/selectKeyLines';
import type { SceneController } from '../hooks/useSceneController';
import { SceneListeningDock } from './SceneListeningDock';

const toFa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
const FA_ORDINALS = [
  'جمله اول', 'جمله دوم', 'جمله سوم', 'جمله چهارم', 'جمله پنجم',
  'جمله ششم', 'جمله هفتم', 'جمله هشتم', 'جمله نهم', 'جمله دهم',
];
const faLineOrdinal = (idx: number) => FA_ORDINALS[idx] ?? `جمله ${toFa(idx + 1)}`;

export const SceneListeningView: React.FC<{ c: SceneController }> = ({ c }) => {
  const [showMeaning, setShowMeaning] = useState(false);

  useEffect(() => {
    setShowMeaning(false);
  }, [c.scenarioId]);

  const total = Math.max(1, c.dialogueItems.length);
  const progressPct = Math.max(5, Math.min(100, ((c.activeIndex + 1) / total) * 100));
  const heroHeight = Math.min(270, Math.max(210, Math.round(c.topViewHeight || 245)));
  const speakerName = (c.currentDialogue.speaker || '').trim().toUpperCase();
  const ordinalLabel = c.rtl ? faLineOrdinal(c.activeIndex) : `Line ${c.activeIndex + 1}`;
  const meaningLabel = c.rtl
    ? showMeaning ? 'مخفی کردن معنی' : 'نمایش معنی'
    : showMeaning ? 'Hide' : 'Meaning';

  return (
    <View style={styles.screen}>
      <View style={[styles.hero, { height: heroHeight }]}>
        <Image source={c.coverImage} style={styles.heroImage} resizeMode="cover" />

        <TouchableOpacity
          style={[styles.closeBtn, { top: c.insets.top + 10 }]}
          onPress={c.resetToHome}
          activeOpacity={0.85}
        >
          <X size={20} color="#181615" />
        </TouchableOpacity>

        <View style={[styles.progressTrack, c.rtl && styles.rowReverse]}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
      </View>

      <View style={styles.middleCanvas}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.leftCluster}>
              <TouchableOpacity
                style={[styles.meaningBtn, showMeaning && styles.meaningBtnActive]}
                onPress={() => setShowMeaning((v) => !v)}
                activeOpacity={0.8}
              >
                <Languages size={14} color={showMeaning ? '#FFFFFF' : '#181615'} />
                <Text style={[styles.meaningText, showMeaning && styles.meaningTextActive]}>
                  {meaningLabel}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.speakerCircle}
                onPress={c.handleReplay}
                activeOpacity={0.8}
              >
                <Volume2 size={17} color="#F24E1E" />
              </TouchableOpacity>
            </View>

            <View style={styles.rightCluster}>
              <Text style={styles.ordinalText} numberOfLines={1}>
                {ordinalLabel}
              </Text>
              {!!speakerName && (
                <View style={styles.speakerPill}>
                  <Text style={styles.speakerText} numberOfLines={1}>
                    {speakerName}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.cardCenter}>
            <Text style={styles.dialogueText}>{c.currentDialogue.dialogue}</Text>
            {showMeaning && !!c.currentDialogue.translation && (
              <Text style={styles.translationText}>{c.currentDialogue.translation}</Text>
            )}
          </View>

          <Text style={styles.counterText}>
            {c.activeIndex + 1} / {total}
          </Text>
        </View>
      </View>

      <SceneListeningDock
        insetsBottom={c.insets.bottom}
        rtl={c.rtl}
        playing={c.playing}
        playbackRate={c.effectivePlaybackRate}
        onToggleSpeed={c.toggleSimpleSpeed}
        onPrev={c.handlePrevDialogue}
        onTogglePlay={c.togglePlay}
        onNext={c.handleNextDialogue}
        onRestart={() => c.playDialogueAt(0)}
        onStartShadowing={() =>
          c.dispatch({
            type: 'START_SHADOWING',
            items: selectKeyShadowingLines(
              c.allDialogueItems,
              KEY_SHADOWING_LINES_COUNT,
              c.scenario?.grammarNote
            ),
          })
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FAF8F5' },
  rowReverse: { flexDirection: 'row-reverse' },
  hero: { width: '100%', backgroundColor: '#1C1917', position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  closeBtn: {
    position: 'absolute', right: 16, width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000000', shadowOpacity: 0.14, shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  progressTrack: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: 3.5,
    backgroundColor: 'rgba(255,255,255,0.28)', flexDirection: 'row',
  },
  progressFill: { height: '100%', backgroundColor: '#F24E1E' },
  middleCanvas: { flex: 1, justifyContent: 'center', paddingHorizontal: 18 },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 26, borderWidth: 1, borderColor: '#ECE7DF',
    paddingHorizontal: 20, paddingVertical: 20, minHeight: 240, justifyContent: 'space-between',
    shadowColor: '#181615', shadowOpacity: 0.04, shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 }, elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 8, direction: 'ltr',
  },
  leftCluster: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rightCluster: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  meaningBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: '#F4F1EC',
  },
  meaningBtnActive: { backgroundColor: '#181615' },
  meaningText: { fontFamily: FONT_FAMILY.medium, fontSize: 12.5, color: '#181615' },
  meaningTextActive: { color: '#FFFFFF' },
  speakerCircle: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF0EB',
    alignItems: 'center', justifyContent: 'center',
  },
  ordinalText: { fontFamily: FONT_FAMILY.medium, fontSize: 13, color: '#6B6560' },
  speakerPill: {
    backgroundColor: '#FFF0EB', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999,
  },
  speakerText: {
    fontFamily: FONT_FAMILY.bold, fontSize: 12, color: '#C2410C', letterSpacing: 0.6,
  },
  cardCenter: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24, gap: 12 },
  dialogueText: {
    fontFamily: FONT_FAMILY.bold, fontSize: 25, lineHeight: 36,
    color: '#181615', textAlign: 'center', writingDirection: 'ltr',
  },
  translationText: {
    fontFamily: FONT_FAMILY.medium, fontSize: 16, lineHeight: 25,
    color: '#6B6560', textAlign: 'center',
  },
  counterText: {
    fontFamily: FONT_FAMILY.medium, fontSize: 13.5, color: '#6B6560', textAlign: 'center',
  },
});

