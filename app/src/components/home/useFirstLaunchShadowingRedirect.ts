import { useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MyLevel } from '../../api/assessment';
import type { Scenario } from '../../data/scenarios';
import { pickFirstSceneForLevel } from './firstSceneHelper';

const FIRST_LAUNCH_KEY = '@lingoflow_first_shadowing_auto_opened_v1';

interface Options {
  enabled: boolean;
  scenes: Scenario[];
  myLevel?: MyLevel | null;
  totalXP: number;
  todaySessions: number;
  onOpenFirstScene: (scene: Scenario) => void;
}

/**
 * Speak/ELSA-style Day-0 flow: opens the first playable shadowing scene ONCE
 * for a brand-new user (0 XP, 0 sessions, 0 completed scenes) so they hear
 * their own voice in under 60 seconds instead of hesitating on Home.
 */
export function useFirstLaunchShadowingRedirect({
  enabled,
  scenes,
  myLevel,
  totalXP,
  todaySessions,
  onOpenFirstScene,
}: Options) {
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!enabled || attemptedRef.current || scenes.length === 0) return;
    if (totalXP > 0 || todaySessions > 0 || scenes.some((s) => s.isCompleted)) return;

    attemptedRef.current = true;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    AsyncStorage.getItem(FIRST_LAUNCH_KEY)
      .then((seen) => {
        if (cancelled || seen === '1') return;
        const firstScene = pickFirstSceneForLevel(scenes, myLevel);
        if (!firstScene) return;
        AsyncStorage.setItem(FIRST_LAUNCH_KEY, '1').catch(() => {});
        timer = setTimeout(() => {
          if (!cancelled) onOpenFirstScene(firstScene);
        }, 350);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [enabled, scenes, myLevel, totalXP, todaySessions, onOpenFirstScene]);
}

