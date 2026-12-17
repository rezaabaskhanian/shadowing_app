import React from 'react';
import { Image, type ImageSourcePropType, Text, TouchableOpacity, View } from 'react-native';
import { Languages, Mic, RotateCcw, Square, X } from 'lucide-react-native';

import type { DialogueItem } from '../../../data/scenarios';
import type { EvaluationResult } from '../../../api/shadowing';
import { StitchClozeCard } from './StitchClozeCard';
import { StitchQaCard } from './StitchQaCard';
import { stitchStyles } from './StitchShadowingStyles';
import { useStitchShadowingFlow } from './useStitchShadowingFlow';

export interface StitchShadowingViewProps {
  insetsTop: number;
  insetsBottom: number;
  rtl: boolean;
  coverImage: ImageSourcePropType;
  currentDialogue: DialogueItem;
  activeIndex: number;
  totalLines: number;
  allDialogueItems: DialogueItem[];
  sceneTitle?: string;
  recording: boolean;
  evalState: 'idle' | 'scoring' | 'done' | 'error';
  evaluation?: EvaluationResult;
  onReplayAudio: () => void;
  onStartRecord: () => void;
  onStopRecord: () => void;
  onSelectLine: (idx: number) => void;
  onFinishSession: () => void;
  onClose: () => void;
}

export const StitchShadowingView: React.FC<StitchShadowingViewProps> = (props) => {
  const {
    insetsTop, insetsBottom, rtl, coverImage, currentDialogue,
    activeIndex, totalLines, recording, evalState, evaluation,
    onStartRecord, onStopRecord, onClose,
  } = props;
  const f = useStitchShadowingFlow(props);

  const safeTotal = Math.max(1, totalLines);
  const overallStep = f.phase === 'cloze' ? activeIndex + 1 : safeTotal + activeIndex + 1;
  const progressPct = (overallStep / (safeTotal * 2)) * 100;
  const scoreVal = evaluation ? Math.round(evaluation.overall_score) : null;
  const meaningLabel = rtl
    ? f.showMeaning ? 'مخفی کردن معنی' : 'نمایش معنی'
    : f.showMeaning ? 'Hide Meaning' : 'Show Meaning';

  return (
    <View style={stitchStyles.screen}>
      <View style={[stitchStyles.topBar, { paddingTop: insetsTop + 10 }]}>
        <TouchableOpacity style={stitchStyles.circleIconBtn} onPress={onClose} activeOpacity={0.8}>
          <X size={18} color="#181615" />
        </TouchableOpacity>

        {f.phase === 'cloze' ? (
          <TouchableOpacity
            style={[stitchStyles.meaningTopBtn, f.showMeaning && stitchStyles.meaningTopBtnActive]}
            onPress={() => f.setShowMeaning((v) => !v)}
            activeOpacity={0.85}
          >
            <Languages size={14} color={f.showMeaning ? '#FFFFFF' : '#374151'} />
            <Text style={[stitchStyles.meaningTopText, f.showMeaning && stitchStyles.meaningTopTextActive]}>
              {meaningLabel}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={stitchStyles.phaseTopBadge}>
            <Text style={stitchStyles.phaseTopText}>
              {rtl ? 'بخش ۲: پرسش و پاسخ' : 'Part 2: Q&A'}
            </Text>
          </View>
        )}
      </View>

      <View style={stitchStyles.centerArea}>
        <View style={stitchStyles.centeredAvatarWrap}>
          <Image source={coverImage} style={stitchStyles.roundedSceneThumb} resizeMode="cover" />
          <Text style={stitchStyles.speakerName}>
            {currentDialogue.speaker || (rtl ? 'گوینده' : 'Speaker')}
          </Text>
        </View>

        {f.phase === 'cloze' ? (
          <StitchClozeCard
            rtl={rtl}
            clozeStage={f.clozeStage}
            wordCount={f.wordCount}
            maskedText={f.maskedText}
            fullText={f.fullText}
            translation={currentDialogue.translation}
            showMeaning={f.showMeaning}
            evalState={evalState}
            scoreVal={scoreVal}
            resultFeedback={f.clozeFeedback}
          />
        ) : (
          <StitchQaCard
            rtl={rtl}
            question={f.question}
            targetSentence={f.fullText}
            transcript={evaluation?.transcript}
            evalState={evalState}
            qaOutcome={f.qaOutcome}
            onContinue={f.advanceQaQuestion}
          />
        )}

        <Text style={stitchStyles.counterText}>
          {f.phase === 'cloze'
            ? rtl ? `تمرین جمله ${activeIndex + 1} از ${safeTotal}` : `Sentence ${activeIndex + 1} / ${safeTotal}`
            : rtl ? `سوال ${activeIndex + 1} از ${safeTotal}` : `Question ${activeIndex + 1} / ${safeTotal}`}
        </Text>
      </View>

      <View style={[stitchStyles.bottomDock, { paddingBottom: Math.max(insetsBottom, 16) + 8 }]}>
        <View style={stitchStyles.progressTrack}>
          <View style={[stitchStyles.progressFill, { width: `${Math.max(6, Math.min(100, progressPct))}%` }]} />
        </View>

        <View style={stitchStyles.controlsRow}>
          <View style={stitchStyles.sideSlot} />

          <TouchableOpacity
            style={[stitchStyles.mainActionCircle, recording && stitchStyles.mainActionCircleRecording]}
            onPress={() => {
              if (recording) {
                f.markRecordStop();
                onStopRecord();
              } else {
                f.markRecordStart();
                onStartRecord();
              }
            }}
            activeOpacity={0.88}
          >
            {recording ? <Square size={22} color="#FFFFFF" fill="#FFFFFF" /> : <Mic size={26} color="#FFFFFF" />}
          </TouchableOpacity>

          <View style={stitchStyles.sideSlot}>
            <TouchableOpacity style={stitchStyles.replayCircleBtn} onPress={f.handleReplayButton} activeOpacity={0.8}>
              <RotateCcw size={18} color="#C2410C" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};
