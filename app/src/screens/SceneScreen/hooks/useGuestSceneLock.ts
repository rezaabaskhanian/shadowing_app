import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GUEST_FIRST_SCENE_KEY = '@guest_first_scene_id';

interface GuestLockInput {
  isGuest: boolean;
  scenarioId: any;
  language: string;
  toast: { info: (msg: string) => void };
  openAuthModal: () => void;
}

/**
 * مهمان فقط در اولین صحنه‌ای که باز کرده می‌تواند ضبط کند؛ در صحنه‌های بعدی
 * از او خواسته می‌شود ثبت‌نام کند. خروجی true یعنی کار باید متوقف شود.
 */
export function useGuestSceneLock({ isGuest, scenarioId, language, toast, openAuthModal }: GuestLockInput) {
  const [guestSecondSceneLocked, setGuestSecondSceneLocked] = useState(false);

  useEffect(() => {
    if (!isGuest || !scenarioId) {
      setGuestSecondSceneLocked(false);
      return;
    }
    const idStr = String(scenarioId);
    AsyncStorage.getItem(GUEST_FIRST_SCENE_KEY)
      .then((firstId) => {
        if (!firstId) {
          AsyncStorage.setItem(GUEST_FIRST_SCENE_KEY, idStr).catch(() => {});
          setGuestSecondSceneLocked(false);
        } else {
          setGuestSecondSceneLocked(firstId !== idStr);
        }
      })
      .catch(() => setGuestSecondSceneLocked(false));
  }, [isGuest, scenarioId]);

  return useCallback(() => {
    if (!guestSecondSceneLocked) return false;
    toast.info(
      language === 'fa'
        ? 'صحنه اول رایگان بود! برای ضبط در صحنه دوم و ذخیره پیشرفتت، ثبت‌نام کن'
        : 'First scene was free! Sign up to record in the second scene and save your progress'
    );
    openAuthModal();
    return true;
  }, [guestSecondSceneLocked, toast, language, openAuthModal]);
}

