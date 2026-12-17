import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { SceneCore } from './useSceneCore';

/**
 * خروج از صحنه + دکمه‌ی back گوشی.
 *
 * اگر صفحه‌ی بازکننده returnTo داده باشد همان‌جا برمی‌گردیم؛ وگرنه به خانه.
 * با backBehavior="history"، goBack به آخرین صفحه در تاریخچه برمی‌گردد.
 */
export function useSceneExit(c: SceneCore) {
  const { navigation, route, inScene, dispatch } = c;
  const { setShowResult, setLessonCompleteVisible, setInScene, setShowAllDialogues } = c;
  const returnTo: string | undefined = route.params?.returnTo;
  const returnParams = route.params?.returnParams;

  const resetToHome = useCallback(() => {
    // ریست حالت‌های داخلی صحنه و توقف صدا
    setShowResult(false);
    setLessonCompleteVisible(false);
    setInScene(false);
    setShowAllDialogues(false);
    try {
      dispatch({ type: 'PAUSE' });
    } catch {}

    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    if (returnTo) {
      navigation.navigate(returnTo, returnParams);
      return;
    }
    navigation.navigate('Home');
    // setterها پایدارند؛ همان وابستگی‌های نسخه‌ی قبلی حفظ شده.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, returnTo, returnParams]);

  // دکمه‌ی back سخت‌افزاری: اول از پلیر به صفحه‌ی معرفی، بعد خروج از صحنه.
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (inScene) {
          setInScene(false);
          return true;
        }
        resetToHome();
        return true;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [inScene, resetToHome])
  );

  return { returnTo, resetToHome };
}

