import React from 'react';
import { AudioPlayer } from '../../../components/AudioPlayer';
import { ttsCanSpeak, ttsSpeakAsync } from '../sceneTts';
import type { SceneController } from '../hooks/useSceneController';

/** موتور صدای صحنه: هم صدای اصلی صحنه و هم کانال‌های jumpIn و patternDrill را اداره می‌کند. */
export const SceneAudioEngine: React.FC<{ c: SceneController }> = ({ c }) => {
  const {
    jumpInOpen,
    patternDrillOpen,
    jumpIn,
    drill,
    audioUri,
    playing,
    guideModalVisible,
    effectivePlaybackRate,
    actionCommand,
    audioNonce,
    playingRecordingUrl,
    handleRecordingStatus,
    handleRecordedPlaybackEnd,
    setMasterPositionSeconds,
    setRecordingPositionSeconds,
    dispatch,
    isShadowingMode,
    activeStepIndex,
    autoTimeoutRef,
    handleNextDialogue,
    flowMode,
    shadowPromptState,
    setShadowPromptState,
    currentDialogue,
  } = c;

  const scheduleAutoNext = (delayMs: number) => {
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
    autoTimeoutRef.current = setTimeout(() => {
      handleNextDialogue();
    }, delayMs);
  };

  const handleMissingAudio = () => {
    dispatch({ type: 'AUDIO_MISSING' });
    if (!isShadowingMode && activeStepIndex === 0) {
      scheduleAutoNext(1200);
    }
  };

  return (
    <AudioPlayer
      uri={jumpInOpen ? jumpIn.uri : audioUri}
      shouldPlay={jumpInOpen || patternDrillOpen ? false : playing && !guideModalVisible}
      playbackRate={jumpInOpen || patternDrillOpen ? 1.0 : effectivePlaybackRate}
      actionCommand={jumpInOpen ? jumpIn.cmd : patternDrillOpen ? drill.cmd : actionCommand}
      actionNonce={jumpInOpen ? jumpIn.nonce : patternDrillOpen ? drill.nonce : audioNonce}
      loadedRecordingPath={jumpInOpen || patternDrillOpen ? null : playingRecordingUrl}
      recordingProfile={jumpInOpen || patternDrillOpen ? 'speech' : 'default'}
      onRecordingMeter={
        jumpInOpen
          ? (db, positionMs) => jumpIn.handlersRef.current?.onRecordingMeter(db, positionMs)
          : undefined
      }
      onRecordingStatusUpdate={(status, filePath, mimeType) => {
        if (jumpInOpen) {
          jumpIn.setCmd('none');
          jumpIn.handlersRef.current?.onRecordingStatus(status, filePath, mimeType);
          return;
        }
        if (patternDrillOpen) {
          drill.setCmd('none');
          drill.handlersRef.current?.onRecordingStatus(status, filePath, mimeType);
          return;
        }
        handleRecordingStatus(status, filePath, mimeType);
      }}
      onRecordedPlaybackEnd={handleRecordedPlaybackEnd}
      onProgress={(positionSeconds, source) => {
        if (jumpInOpen) return;
        if (source === 'original') setMasterPositionSeconds(positionSeconds);
        else setRecordingPositionSeconds(positionSeconds);
      }}
      onPlaybackStatusUpdate={(status) => {
        if (jumpInOpen) {
          jumpIn.handlersRef.current?.onPlaybackStatus(status);
          return;
        }
        if (guideModalVisible) return;

        if (status === 'finished') {
          dispatch({ type: 'AUDIO_FINISHED' });
          if (!isShadowingMode && activeStepIndex === 0 && actionCommand !== 'start_record') {
            scheduleAutoNext(700);
            return;
          }
          if (flowMode === 'smart_flow' && activeStepIndex === 1 && actionCommand !== 'start_record') {
            if (shadowPromptState !== 'mumbling') {
              setShadowPromptState('waiting_ready');
            }
          }
        }

        if (status === 'no_audio' || status === 'error') {
          const lineText = (currentDialogue.dialogue || '').trim();
          if (ttsCanSpeak() && lineText) {
            ttsSpeakAsync(lineText)
              .then((spoke) => {
                if (!spoke) {
                  handleMissingAudio();
                  return;
                }
                dispatch({ type: 'AUDIO_FINISHED' });
                if (!isShadowingMode && activeStepIndex === 0 && actionCommand !== 'start_record') {
                  scheduleAutoNext(700);
                  return;
                }
                if (flowMode === 'smart_flow' && activeStepIndex === 1 && actionCommand !== 'start_record') {
                  setShadowPromptState('waiting_ready');
                }
              })
              .catch(handleMissingAudio);
            return;
          }
          handleMissingAudio();
        }
      }}
    />
  );
};

