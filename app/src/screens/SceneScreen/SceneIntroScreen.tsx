import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FONT_FAMILY } from '../../theme/typography';
import { is4000WordsItem } from '../../api/scenes';
import { AudioPlayer } from '../../components/AudioPlayer';
import { WordDictionaryModal } from '../../components/WordDictionaryModal';
import type { DialogueItem, Scenario } from '../../data/scenarios';
import { ttsStopThenSpeak } from './sceneTts';
import { SceneIntroHero } from './intro/SceneIntroHero';
import { SceneIntroDialogueTab } from './intro/SceneIntroDialogueTab';
import { SceneIntroGrammarTab } from './intro/SceneIntroGrammarTab';
import { SceneIntroWordsTab } from './intro/SceneIntroWordsTab';
import { SceneIntroAlerts, SceneIntroCtaBar } from './intro/SceneIntroFooter';

export interface SceneIntroScreenProps {
  scenario: Scenario | null;
  dialogueItems: DialogueItem[];
  coverImage: any;
  screenHeight: number;
  showAllDialogues: boolean;
  onShowAllDialogues: () => void;
  onClose: () => void;
  onEnterScene: () => void;
  audioPrep: { done: number; total: number; failed: number; finished: boolean };
  onRetryAudio: () => void;
  loadFailed: boolean;
  onRetryLoad: () => void;
  isLocked?: boolean;
  lockMessage?: string;
  onOpenPaywall?: () => void;
  linkedVideoClip?: { id: string; title: string; duration_seconds: number } | null;
  onStartVideoClip?: () => void;
  retentionSlot?: React.ReactNode;
  rtl?: boolean;
  t: (key: string) => string;
}

type IntroTabKey = 'dialogues' | 'grammar' | 'words';

export const SceneIntroScreen: React.FC<SceneIntroScreenProps> = (props) => {
  const {
    scenario, dialogueItems, coverImage, screenHeight,
    showAllDialogues, onShowAllDialogues, onClose, onEnterScene,
    audioPrep, onRetryAudio, loadFailed, onRetryLoad,
    isLocked = false, lockMessage, onOpenPaywall,
    linkedVideoClip, onStartVideoClip, retentionSlot, rtl = false, t,
  } = props;

  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<IntroTabKey>('dialogues');
  const [dictWord, setDictWord] = useState<string | null>(null);
  const [activeAudioUri, setActiveAudioUri] = useState<string | null>(null);
  const [audioCmd, setAudioCmd] = useState<'none' | 'play_original'>('none');
  const [audioNonce, setAudioNonce] = useState(0);
  const [grammarPlaying, setGrammarPlaying] = useState(false);
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);

  const grammarNote = scenario?.grammarNote;
  const triggerAudio = (uri: string) => {
    setActiveAudioUri(uri);
    setAudioCmd('play_original');
    setAudioNonce((n) => n + 1);
  };

  const toggleGrammarAudio = () => {
    if (!grammarNote?.audioUrl) return;
    setPlayingPreviewId(null);
    setGrammarPlaying(true);
    triggerAudio(grammarNote.audioUrl);
  };

  const handlePlayPreviewLine = (item: DialogueItem) => {
    const itemKey = item.id || item.dialogue;
    setGrammarPlaying(false);
    if (item.audioUrl) {
      setPlayingPreviewId(itemKey);
      triggerAudio(item.audioUrl);
    } else if (item.dialogue) {
      setPlayingPreviewId(null);
      ttsStopThenSpeak(item.dialogue);
    }
  };

  const isVocabScene = is4000WordsItem(scenario);
  const tabs: Array<{ key: IntroTabKey; label: string }> = [
    { key: 'dialogues', label: rtl ? 'پیش‌نمایش مکالمه' : 'Dialogue Preview' },
    {
      key: 'grammar',
      label: isVocabScene
        ? (rtl ? 'همایندها و کاربرد' : 'Collocations')
        : (rtl ? 'نکته گرامری' : 'Grammar'),
    },
    { key: 'words', label: rtl ? 'واژگان صحنه' : 'Scene Words' },
  ];

  return (
    <View style={styles.container}>
      <AudioPlayer
        uri={activeAudioUri}
        shouldPlay={false}
        actionCommand={audioCmd}
        actionNonce={audioNonce}
        onPlaybackStatusUpdate={(st) => {
          if (st === 'finished' || st === 'error' || st === 'no_audio') {
            setGrammarPlaying(false);
            setPlayingPreviewId(null);
          }
        }}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top, 14) + 6 }]}
        showsVerticalScrollIndicator={false}
      >
        <SceneIntroHero
          scenario={scenario} coverImage={coverImage} screenHeight={screenHeight}
          sentencesTotal={dialogueItems.length} onClose={onClose} rtl={rtl} t={t}
        />

        {retentionSlot}

        <View style={[styles.tabsTrack, rtl && styles.rowReverse]}>
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key} activeOpacity={0.85}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text numberOfLines={1} style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeTab === 'dialogues' && (
          <SceneIntroDialogueTab
            dialogueItems={dialogueItems} showAllDialogues={showAllDialogues}
            onShowAllDialogues={onShowAllDialogues} onEnterScene={onEnterScene}
            onPlayPreviewLine={handlePlayPreviewLine} playingLineId={playingPreviewId}
            audioReady={audioPrep.finished} rtl={rtl} t={t}
          />
        )}
        {activeTab === 'grammar' && (
          <SceneIntroGrammarTab
            grammarNote={grammarNote} audioPlaying={grammarPlaying}
            onToggleAudio={toggleGrammarAudio} isVocabScene={isVocabScene} rtl={rtl} t={t}
          />
        )}
        {activeTab === 'words' && (
          <SceneIntroWordsTab scenario={scenario} onSelectWord={setDictWord} rtl={rtl} t={t} />
        )}

        <SceneIntroAlerts
          isLocked={isLocked} lockMessage={lockMessage} onOpenPaywall={onOpenPaywall}
          loadFailed={loadFailed} onRetryLoad={onRetryLoad}
          audioPrep={audioPrep} onRetryAudio={onRetryAudio} t={t}
        />
        <View style={{ height: 20 }} />
      </ScrollView>

      <SceneIntroCtaBar
        paddingBottom={Math.max(insets.bottom, 12) + 6}
        isLocked={isLocked} onOpenPaywall={onOpenPaywall} onEnterScene={onEnterScene}
        audioPrep={audioPrep} linkedVideoClip={linkedVideoClip}
        onStartVideoClip={onStartVideoClip} rtl={rtl} t={t}
      />

      <WordDictionaryModal word={dictWord} defaultShowPersian={false} rtl={rtl} onClose={() => setDictWord(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  rowReverse: { flexDirection: 'row-reverse' },
  container: { flex: 1, backgroundColor: '#FAF8F5' },
  scroll: { paddingHorizontal: 20 },
  tabsTrack: {
    flexDirection: 'row', backgroundColor: '#F1EEE8',
    borderRadius: 999, padding: 4, gap: 4, marginBottom: 16,
  },
  tabPill: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, paddingHorizontal: 6, borderRadius: 999,
  },
  tabPillActive: {
    backgroundColor: '#FFFFFF', shadowColor: '#181615',
    shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  tabText: { fontFamily: FONT_FAMILY.medium, fontSize: 12, color: '#6B6560' },
  tabTextActive: { fontFamily: FONT_FAMILY.bold, color: '#B94A2A' },
});
