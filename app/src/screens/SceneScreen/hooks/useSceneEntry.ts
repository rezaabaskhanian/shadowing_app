import { useEffect } from 'react';
import { track } from '../../../services/analytics';
import type { SceneCore } from './useSceneCore';

/** ورود از صفحه‌ی معرفی به پلیر صحنه (دستی یا خودکار). */
export function useSceneEntry(c: SceneCore) {
  const { audioPrep, scenarioId, setInScene, guideModalVisible, allDialogueItems, dispatch } = c;
  const { autoStartShadowing, autoStartedRef } = c;

  const handleEnterScene = () => {
    if (!audioPrep.finished) return;
    track('scene_opened', scenarioId ? String(scenarioId) : undefined);
    setInScene(true);
    // ورود به مرحله اول (تصویر ۳۰٪ با هات‌اسپات‌ها + کارت دیالوگ + پخش‌کننده پایین)
    if (!guideModalVisible && allDialogueItems.length > 0) {
      dispatch({ type: 'PLAY_LINE', index: 0, items: allDialogueItems });
    }
  };

  // اگر کاربر از دکمه‌ی «شروع اولین تمرین / شروع سایه‌گویی» در خانه آمده،
  // بلافاصله پس از آماده‌شدن صداها وارد مرحله اول صحنه می‌شود.
  useEffect(() => {
    if (!autoStartShadowing || autoStartedRef.current) return;
    if (!audioPrep.finished || allDialogueItems.length === 0) return;
    autoStartedRef.current = true;
    track('scene_opened', scenarioId ? String(scenarioId) : undefined);
    setInScene(true);
    if (!guideModalVisible) {
      dispatch({ type: 'PLAY_LINE', index: 0, items: allDialogueItems });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartShadowing, audioPrep.finished, allDialogueItems, guideModalVisible, scenarioId]);

  return { handleEnterScene };
}

