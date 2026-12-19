import { useMemo, useState } from 'react';
import type { ShadowPromptState, SpeedMode } from '../sceneConstants';

const SPEED_MODES: SpeedMode[] = ['ladder', 1.0, 0.85, 0.75, 1.25];

interface SpeedInput {
  shadowPromptState: ShadowPromptState;
  repeatCount: number;
  flowMode: string;
  activeStepIndex: number;
}

/**
 * نردبان سرعت: ladder (خودکار: 0.85x در دور اول/زمزمه، 1.0x در شادوئینگ کامل)
 * یا سرعت ثابت دستی.
 */
export function useSpeedLadder({ shadowPromptState, repeatCount, flowMode, activeStepIndex }: SpeedInput) {
  const [speedMode, setSpeedMode] = useState<SpeedMode>('ladder');

  const effectivePlaybackRate = useMemo(() => {
    if (speedMode !== 'ladder') return speedMode;
    // دور اول یا زمزمه با سرعت آرام‌تر برای گرفتن تلفظ دقیق؛ بعد ۱.۰x استاندارد.
    if (
      shadowPromptState === 'mumbling' ||
      repeatCount <= 1 ||
      (flowMode === 'smart_flow' && activeStepIndex === 0)
    ) {
      return 0.85;
    }
    return 1.0;
  }, [speedMode, shadowPromptState, repeatCount, flowMode, activeStepIndex]);

  const toggleSpeed = () => {
    const nextIdx = (SPEED_MODES.indexOf(speedMode) + 1) % SPEED_MODES.length;
    setSpeedMode(SPEED_MODES[nextIdx]);
  };

  const toggleSimpleSpeed = () => {
    setSpeedMode(effectivePlaybackRate < 0.95 ? 1.0 : 0.8);
  };

  return { speedMode, effectivePlaybackRate, toggleSpeed, toggleSimpleSpeed };
}

