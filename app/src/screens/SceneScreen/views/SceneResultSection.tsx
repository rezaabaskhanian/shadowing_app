import React from 'react';
import { SessionResultScreen } from '../../../components/SessionResultScreen';
import { LessonCompleteModal } from '../../../components/LessonCompleteModal';
import { is4000WordsItem } from '../../../api/scenes';
import type { SceneController } from '../hooks/useSceneController';

export const SceneResultSection: React.FC<{ c: SceneController }> = ({ c }) => {
  const {
    sessionScores,
    sessionResultLines,
    restartLesson,
    handleFinishLesson,
    activePartIndex,
    sceneHotspots,
    rtl,
    allDialogueItems,
    setActivePartIndex,
    setShowResult,
    clearPartResults,
    dispatch,
    lessonCompleteVisible,
    setLessonCompleteVisible,
    navigation,
    scenarioId,
    scenePodcastId,
    scenario,
    dialogueItems,
    resetToHome,
    scenes,
    setInScene,
    returnTo,
  } = c;

  const hasNextPart = activePartIndex !== null && activePartIndex + 1 < sceneHotspots.length;
  const available = scenes.filter(
    (s) => !is4000WordsItem(s) && !s.isLocked && s.id !== scenarioId
  );
  const curIdx = scenes.findIndex((s) => s.id === scenarioId);
  const afterCur =
    curIdx >= 0
      ? scenes.slice(curIdx + 1).find((s) => !is4000WordsItem(s) && !s.isLocked)
      : undefined;
  const nextSc = afterCur || available.find((s) => (s.progress || 0) < 100) || available[0];

  return (
    <>
      <SessionResultScreen
        score={sessionScores.score}
        pronunciation={sessionScores.pronunciation}
        fluency={sessionScores.fluency}
        rhythm={sessionScores.rhythm}
        hasRecordings={sessionScores.hasEvaluations}
        lines={sessionResultLines}
        onPracticeAgain={restartLesson}
        onFinishLesson={handleFinishLesson}
        nextPartLabel={
          hasNextPart
            ? rtl
              ? `ادامه به پارت ${activePartIndex! + 2} از ${sceneHotspots.length}`
              : `Continue to Part ${activePartIndex! + 2} of ${sceneHotspots.length}`
            : undefined
        }
        onNextPart={
          hasNextPart
            ? () => {
                const nextPart = activePartIndex! + 1;
                const nextHsId = sceneHotspots[nextPart]?.id;
                const nextLines = nextHsId
                  ? allDialogueItems.filter((d) => d.hotspotId === nextHsId)
                  : allDialogueItems;
                setActivePartIndex(nextPart);
                setShowResult(false);
                clearPartResults();
                dispatch({
                  type: 'START_SHADOWING',
                  items: nextLines.length > 0 ? nextLines : allDialogueItems,
                });
              }
            : undefined
        }
      />
      <LessonCompleteModal
        visible={lessonCompleteVisible}
        onStartActiveRecall={() => {
          setLessonCompleteVisible(false);
          navigation.navigate('ActiveRecall', { scenarioId, openedAt: Date.now() });
        }}
        onListenPodcast={
          scenePodcastId
            ? () => {
                setLessonCompleteVisible(false);
                navigation.navigate('Podcast', { podcastId: scenePodcastId, openedAt: Date.now() });
              }
            : undefined
        }
        onStartQuiz={() => {
          setLessonCompleteVisible(false);
          navigation.navigate('SceneQuiz', { scenarioId });
        }}
        onStartAiConversation={() => {
          setLessonCompleteVisible(false);
          navigation.navigate('AIConversation', { scenarioId, sceneTitle: scenario?.title });
        }}
        onStartFreeSpeech={() => {
          setLessonCompleteVisible(false);
          navigation.navigate('FreeSpeech', {
            scenarioId,
            sceneTitle: scenario?.title,
            sceneLines: dialogueItems.map((d) => ({ speaker: d.speaker, text: d.dialogue })),
          });
        }}
        onPracticeAgain={() => {
          setLessonCompleteVisible(false);
          restartLesson();
        }}
        onBackHome={() => {
          setLessonCompleteVisible(false);
          resetToHome();
        }}
        onOpenPaywall={() => {
          setLessonCompleteVisible(false);
          navigation.navigate('Paywall');
        }}
        {...(nextSc
          ? {
              nextSceneTitle: nextSc.title,
              onNextLesson: () => {
                setLessonCompleteVisible(false);
                setShowResult(false);
                setInScene(false);
                navigation.navigate('Shadowing', { scenarioId: nextSc.id, returnTo });
              },
            }
          : {})}
      />
    </>
  );
};

