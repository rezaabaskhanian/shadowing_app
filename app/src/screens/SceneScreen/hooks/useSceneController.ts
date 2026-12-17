import { useSceneCore } from './useSceneCore';
import { useSceneExit } from './useSceneExit';
import { useLinePlayback } from './useLinePlayback';
import { useSceneEntry } from './useSceneEntry';
import { useStepFlow } from './useStepFlow';
import { useDialogueNavigation } from './useDialogueNavigation';
import { useScenePersistence } from './useScenePersistence';
import { useRecordingScoring } from './useRecordingScoring';
import { useRecordingPlayback } from './useRecordingPlayback';
import { useSessionCompletion } from './useSessionCompletion';

/** تجمیع state پایه و همه‌ی هندلرهای صفحه‌ی صحنه در یک کنترلر واحد. */
export function useSceneController() {
  const core = useSceneCore();
  const exit = useSceneExit(core);
  const linePlayback = useLinePlayback(core);
  const entry = useSceneEntry(core);
  const stepFlow = useStepFlow(core, linePlayback.playDialogueAt);
  const nav = useDialogueNavigation(core, linePlayback.playDialogueAt);
  const persistence = useScenePersistence(core);
  const scoring = useRecordingScoring(
    core,
    persistence.revealedLinesRef,
    linePlayback.playDialogueAt
  );
  const recPlayback = useRecordingPlayback(core);
  const completion = useSessionCompletion(core);

  return {
    ...core,
    ...exit,
    ...linePlayback,
    ...entry,
    ...stepFlow,
    ...nav,
    ...persistence,
    ...scoring,
    ...recPlayback,
    ...completion,
  };
}

export type SceneController = ReturnType<typeof useSceneController>;

