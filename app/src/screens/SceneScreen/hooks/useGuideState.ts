import { useCallback, useEffect, useState, type MutableRefObject } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GUIDE_SEEN_KEY } from '../sceneConstants';

interface GuideTimers {
  clearPromptTimers: () => void;
  autoTimeoutRef: MutableRefObject<any>;
}

/** مودال‌های راهنما، گرم‌کردن صدا و تنظیمات تمرین. */
export function useGuideState({ clearPromptTimers, autoTimeoutRef }: GuideTimers) {
  const [guideModalVisible, setGuideModalVisible] = useState(false);
  const [warmUpVisible, setWarmUpVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);

  // راهنما فقط بار اول خودکار باز می‌شود.
  useEffect(() => {
    AsyncStorage.getItem(GUIDE_SEEN_KEY)
      .then((val) => {
        if (!val) {
          setGuideModalVisible(true);
        }
      })
      .catch(() => {});
  }, []);

  /** بستن راهنما و ثبتِ «دیده شد» (بدون شروع پخش). */
  const handleCloseIntroGuide = useCallback(() => {
    setGuideModalVisible(false);
    AsyncStorage.setItem(GUIDE_SEEN_KEY, 'true').catch(() => {});
  }, []);

  const handleOpenGuide = useCallback(() => {
    clearPromptTimers();
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
    setGuideModalVisible(true);
  }, [clearPromptTimers, autoTimeoutRef]);

  return {
    guideModalVisible,
    warmUpVisible,
    setWarmUpVisible,
    settingsModalVisible,
    setSettingsModalVisible,
    handleCloseIntroGuide,
    handleOpenGuide,
  };
}
