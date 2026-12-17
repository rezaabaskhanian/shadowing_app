import React from 'react';
import { View } from 'react-native';
import { AudioPlayer } from '../../../components/AudioPlayer';
import { SpeakingLessonView } from '../SpeakingLessonView';
import { ttsStopThenSpeak } from '../sceneTts';
import { sceneStyles } from '../sceneStyles';
import type { SceneController } from '../hooks/useSceneController';

export const SceneSpeakLessonSection: React.FC<{ c: SceneController }> = ({ c }) => {
  const { speak, scenarioId, metaScenario, coverImage, dialogueItems } = c;
  const { resetToHome, setSpeakLessonMode, setInScene, dispatch, navigation, rtl } = c;

  return (
    <View style={sceneStyles.container}>
      <AudioPlayer
        uri={speak.uri}
        shouldPlay={false}
        playbackRate={1.0}
        actionCommand={speak.cmd}
        actionNonce={speak.nonce}
        loadedRecordingPath={null}
        recordingProfile="speech"
        onRecordingMeter={(db, positionMs) =>
          speak.handlersRef.current?.onRecordingMeter(db, positionMs)
        }
        onRecordingStatusUpdate={(status, filePath, mimeType) => {
          speak.setCmd('none');
          speak.handlersRef.current?.onRecordingStatus(status, filePath, mimeType);
        }}
        onPlaybackStatusUpdate={(status) => {
          speak.handlersRef.current?.onPlaybackStatus(status);
        }}
      />
      <SpeakingLessonView
        sceneId={String(scenarioId ?? metaScenario?.id ?? '')}
        sceneTitle={metaScenario?.title || ''}
        sceneCategory={metaScenario?.category}
        coverImageUri={
          typeof coverImage === 'object' && 'uri' in coverImage ? coverImage.uri : undefined
        }
        seedLines={dialogueItems.slice(0, 6).map((d) => ({
          speaker: d.speaker,
          text: d.dialogue,
        }))}
        onExit={resetToHome}
        onOpenShadowing={() => {
          speak.setCmd('none');
          setSpeakLessonMode(false);
          setInScene(true);
          dispatch({ type: 'START_SHADOWING', items: dialogueItems });
        }}
        onOpenPaywall={() => navigation.navigate('Paywall')}
        onPlayRemoteAudio={speak.playUri}
        onSpeakFallbackTTS={ttsStopThenSpeak}
        onStartRecord={speak.startRecord}
        onStopRecord={speak.stopRecord}
        registerAudioHandlers={speak.register}
        rtl={rtl}
      />
    </View>
  );
};

