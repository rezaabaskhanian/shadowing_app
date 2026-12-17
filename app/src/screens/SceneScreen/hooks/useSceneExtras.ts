import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { Scenario } from '../../../data/scenarios';
import { getUserStreak } from '../../../api/progress';
import { getPodcasts } from '../../../api/podcasts';
import { getVideoClipForScene, type VideoClipListItem } from '../../../api/videoClips';

/**
 * داده‌های جانبی صحنه: استریک کاربر، پادکستِ مرتبط (برای پیشنهاد در پایان درس)
 * و ویدیوکلیپِ وصل‌شده به این صحنه.
 */
export function useSceneExtras(
  userId: string | number | undefined,
  lessonCompleteVisible: boolean,
  scenarioId: any,
  scenario: Scenario | null
) {
  const [streakCount, setStreakCount] = useState(0);
  const [streakFreezes, setStreakFreezes] = useState<number | undefined>(undefined);
  const [streakInfoVisible, setStreakInfoVisible] = useState(false);
  // پادکستی که درباره‌ی همین صحنه ساخته شده؛ در پایان درس پیشنهاد می‌شود.
  const [scenePodcastId, setScenePodcastId] = useState<string | null>(null);
  const [linkedVideoClip, setLinkedVideoClip] = useState<VideoClipListItem | null>(null);

  useEffect(() => {
    if (!lessonCompleteVisible || !scenarioId) return;
    let active = true;
    getPodcasts()
      .then((list) => {
        const match = list.find((p) => p.scene_id && String(p.scene_id) === String(scenarioId));
        if (active) setScenePodcastId(match ? match.id : null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lessonCompleteVisible, scenarioId]);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let active = true;
      getUserStreak(userId as any)
        .then((s) => {
          if (!active) return;
          setStreakCount(s.current_streak);
          setStreakFreezes(s.freezes);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [userId])
  );

  useEffect(() => {
    const id = String(scenarioId ?? scenario?.id ?? '');
    if (!id) return;
    let active = true;
    getVideoClipForScene(id).then((clip) => {
      if (active) setLinkedVideoClip(clip);
    });
    return () => {
      active = false;
    };
  }, [scenarioId, scenario?.id]);

  return {
    streakCount,
    streakFreezes,
    streakInfoVisible,
    setStreakInfoVisible,
    scenePodcastId,
    linkedVideoClip,
  };
}

