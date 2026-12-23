import type { MyLevel } from '../../api/assessment';
import type { Scenario } from '../../data/scenarios';
import { difficultyToLevel } from '../../api/scenes';

/**
 * Picks the fastest first playable scene for a brand-new user's level so they
 * reach their very first voice recording in the first session (5x better D7 retention).
 */
export function pickFirstSceneForLevel(
  scenes: Scenario[],
  level?: MyLevel | null,
): Scenario | null {
  if (!scenes.length) return null;
  const target = level?.scene_level ? difficultyToLevel(level.scene_level) : null;
  const matching = target
    ? scenes.find((s) => s.level === target && !s.isLocked && !s.isCompleted && (s.progress || 0) < 30)
      || scenes.find((s) => s.level === target && !s.isLocked && !s.isCompleted)
      || scenes.find((s) => s.level === target && !s.isLocked)
    : null;
  if (matching) return matching;
  return scenes.find((s) => !s.isLocked && !s.isCompleted) || scenes.find((s) => !s.isLocked) || null;
}
