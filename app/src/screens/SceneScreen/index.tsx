import React from 'react';
import { StatusBar, View } from 'react-native';
import { useSceneController } from './hooks/useSceneController';
import { sceneStyles } from './sceneStyles';
import { SceneSpeakLessonSection } from './views/SceneSpeakLessonSection';
import { SceneIntroSection } from './views/SceneIntroSection';
import { SceneResultSection } from './views/SceneResultSection';
import { SceneAudioEngine } from './views/SceneAudioEngine';
import { ScenePracticeView } from './views/ScenePracticeView';
import { SceneModals } from './views/SceneModals';

/**
 * صفحه‌ی صحنه (SceneScreen).
 * هماهنگ‌کننده اصلی که state و هندلرها را از `useSceneController` می‌گیرد و
 * بخش فعال (درس گفتاری، معرفی صحنه، نتیجه پایان جلسه یا تمرین شادویینگ) را رندر می‌کند.
 */
export const SceneScreen = () => {
  const c = useSceneController();

  if (c.speakLessonMode && !c.showResult) {
    return <SceneSpeakLessonSection c={c} />;
  }

  if (!c.inScene) {
    return <SceneIntroSection c={c} />;
  }

  if (c.showResult) {
    return <SceneResultSection c={c} />;
  }

  return (
    <View style={sceneStyles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent={true} />
      <SceneAudioEngine c={c} />
      <ScenePracticeView c={c} />
      <SceneModals c={c} />
    </View>
  );
};
