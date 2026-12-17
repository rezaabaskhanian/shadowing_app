import { useCallback, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import type { Scenario } from '../../../data/scenarios';
import type { useScenes } from '../../../data/ScenesContext';
import {
  DEFAULT_COVER_URI,
  DEFAULT_SCENE_ASPECT,
  HERO_EXTRA_HEIGHT,
  MAX_HERO_RATIO,
} from '../sceneConstants';

/**
 * ابعاد کادر عکس بالای صفحه + خودِ تصویر کاور.
 *
 * ابعاد صفحه زنده خوانده می‌شود تا با چرخش گوشی اندازه‌ی کادر درست بماند.
 * ارتفاع کادر از روی نسبتِ خودِ تصویر ساخته می‌شود تا عکس کل کادر را پر کند
 * و عرضش بریده نشود (سقفِ MAX_HERO_RATIO فقط برای تصویرهای خیلی عمودی است).
 * heroImageWidth/Height اندازه‌ی واقعیِ رندرشده‌ی عکس است — SceneCameraHero
 * موقعیتِ هات‌اسپات/حباب را نسبت به همین حساب می‌کند.
 */
export function useHeroLayout(
  scenario: Scenario | null,
  scenes: ReturnType<typeof useScenes>['scenes'],
  scenarioId: any
) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [imageAspectRatio, setImageAspectRatio] = useState(DEFAULT_SCENE_ASPECT);

  const imageFitHeight = Math.round(screenWidth / imageAspectRatio) + HERO_EXTRA_HEIGHT;
  const topViewHeight = Math.min(imageFitHeight, Math.round(screenHeight * MAX_HERO_RATIO));
  const heroImageHeight = topViewHeight;
  const heroImageWidth = Math.round(heroImageHeight * imageAspectRatio);

  const metaScenario = scenario || scenes.find((s) => s.id === scenarioId) || null;
  const coverImage = metaScenario?.imageUri
    ? typeof metaScenario.imageUri === 'string'
      ? { uri: metaScenario.imageUri }
      : metaScenario.imageUri
    : { uri: DEFAULT_COVER_URI };

  // ابعاد واقعی از خودِ تصویرِ لودشده خوانده می‌شود (نه Image.getSize که برای
  // آدرس‌های سرور محلی می‌تواند بی‌صدا شکست بخورد).
  const handleCoverLoad = useCallback((event: any) => {
    const { width, height } = event?.nativeEvent?.source ?? {};
    if (width > 0 && height > 0) setImageAspectRatio(width / height);
  }, []);

  return {
    screenWidth,
    screenHeight,
    topViewHeight,
    heroImageHeight,
    heroImageWidth,
    metaScenario,
    coverImage,
    handleCoverLoad,
  };
}
