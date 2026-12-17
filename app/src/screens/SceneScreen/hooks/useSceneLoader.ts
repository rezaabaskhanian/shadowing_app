import { useCallback, useEffect, useMemo, useState } from 'react';
import { expandScenarioToDialogueItems, type Scenario } from '../../../data/scenarios';
import type { useScenes } from '../../../data/ScenesContext';
import { isSceneLockedError } from '../../../api/scenes';
import { prefetchAudio, type PrefetchProgress } from '../../../services/audio/audioCache';

export type AudioPrepState = PrefetchProgress & { finished: boolean };

const emptyPrep = (): AudioPrepState => ({ done: 0, total: 0, failed: 0, finished: false });

/**
 * دریافت خودِ صحنه + پیش‌دانلود صدای همه‌ی جمله‌ها. تا کاربر صفحه‌ی معرفی را
 * می‌خواند صداها دانلود می‌شوند و دکمه‌ی ورود تا تمام شدن دانلود منتظر می‌ماند.
 */
export function useSceneLoader(
  scenarioId: any,
  getScene: ReturnType<typeof useScenes>['getScene']
) {
  const [scenario, setScenario] = useState<Scenario | null>(null);

  // خطوط دیالوگ (هر هات‌اسپات می‌تواند چند خط داشته باشد) در برابر خودِ
  // هات‌اسپات‌های صحنه — memo لازم است تا افکت دوربین بی‌دلیل اجرا نشود.
  const sceneHotspots = useMemo(() => scenario?.hotspots ?? [], [scenario]);
  const allDialogueItems = useMemo(
    () => (scenario ? expandScenarioToDialogueItems(scenario) : []),
    [scenario]
  );

  const [audioPrep, setAudioPrep] = useState<AudioPrepState>(emptyPrep);
  const [audioPrepRun, setAudioPrepRun] = useState(0);
  // دریافت صحنه شکست خورد (مثلاً اینترنت قطع)؛ صفحه‌ی معرفی دکمه‌ی تلاش دوباره نشان می‌دهد.
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadRun, setLoadRun] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [lockMessage, setLockMessage] = useState('');

  useEffect(() => {
    if (!scenario) return;
    let alive = true;
    setAudioPrep(emptyPrep());
    prefetchAudio([...allDialogueItems.map((d) => d.audioUrl), scenario.grammarNote?.audioUrl], (p) => {
      if (alive) setAudioPrep({ ...p, finished: false });
    }).then((p) => {
      if (alive) setAudioPrep({ ...p, finished: true });
    });
    return () => {
      alive = false;
    };
  }, [scenario, allDialogueItems, audioPrepRun]);

  useEffect(() => {
    let mounted = true;
    // صحنه‌ی قبلی (این تب زنده می‌ماند) نباید تا رسیدن صحنه‌ی تازه نمایش داده شود.
    setScenario(null);
    setLoadFailed(false);
    setIsLocked(false);
    setLockMessage('');
    setAudioPrep(emptyPrep());
    getScene(scenarioId)
      .then((s) => {
        if (!mounted) return;
        setScenario(s ?? null);
        if (!s) setLoadFailed(true);
      })
      .catch((e) => {
        if (!mounted) return;
        if (isSceneLockedError(e)) {
          setIsLocked(true);
          setLockMessage(e?.message || 'این صحنه قفل است؛ برای دسترسی باید اشتراک فعال داشته باشید');
          setScenario(null);
          return;
        }
        setScenario(null);
        setLoadFailed(true);
      });
    return () => {
      mounted = false;
    };
    // getScene با هر بار تازه شدن لیست صحنه‌ها عوض می‌شود؛ نباید صحنه‌ی باز را از نو بارگیری کند.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId, loadRun]);

  const retryAudio = useCallback(() => setAudioPrepRun((n) => n + 1), []);
  const retryLoad = useCallback(() => setLoadRun((n) => n + 1), []);

  return {
    scenario,
    sceneHotspots,
    allDialogueItems,
    audioPrep,
    retryAudio,
    loadFailed,
    retryLoad,
    isLocked,
    lockMessage,
  };
}

