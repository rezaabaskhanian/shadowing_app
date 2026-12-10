import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Flag, Flame, Mic, RotateCcw, SlidersHorizontal, Sparkles, Volume2, X } from 'lucide-react-native';

import { COLORS } from '../../theme/colors';
import { FONT_FAMILY } from '../../theme/typography';
import { SHADOWS } from '../../theme/elevation';
import { HotspotPulse } from '../../components/HotspotPulse';

// زوم‌اوت (۴۵۰) + زوم‌این (۵۵۰): پالس بعد از نشستنِ دوربین روی نقطه ظاهر می‌شود.
const CAMERA_SETTLE_MS = 1000;

// بازه‌ی مجاز زوم دوربین. برای هات‌اسپات‌های نزدیک وسط تصویر همان حداقل کافی
// است؛ برای هات‌اسپات‌های نزدیک لبه/گوشه، زوم به‌صورت پویا تا همین سقف بالا
// می‌رود تا نقطه واقعاً وسط صفحه بیفتد (نه اینکه فقط pan محدود شود و نقطه
// همان‌جای لبه بماند). سقف را زیاد بالا نمی‌بریم تا حس نامعقول «چسبیدن به
// تصویر» ایجاد نشود.
const MIN_CAMERA_SCALE = 1.05;
const MAX_CAMERA_SCALE = 1.45;

interface ActiveCameraTarget {
  x: number;
  y: number;
  hotspotId: string;
}

interface SceneCamera {
  scale: number;
  panX: number;
  panY: number;
}

/**
 * زوم + جابه‌جایی (pan) لازم برای وسط‌چین‌کردن دقیق یک نقطه. برخلاف نسخه‌ی
 * قبلی (زوم ثابت + pan محدودشده)، اینجا اول می‌بینیم با چه زومی می‌شود نقطه
 * را دقیقاً وسط آورد (بدون افتادن فضای خالی کنار تصویر)، و همان زوم را تا
 * سقف MAX_CAMERA_SCALE استفاده می‌کنیم — یعنی هات‌اسپات‌های نزدیک لبه/گوشه
 * بیشتر زوم می‌شوند تا واقعاً به وسط برسند، نه اینکه کنار لبه بمانند. فقط
 * برای نقاط خیلی‌خیلی نزدیک به خودِ لبه (که زومِ لازم غیرمعقول زیاد می‌شود)
 * با همین سقف، حداکثر ممکن به وسط نزدیک می‌شوند (نه صد‌درصد دقیق).
 * هم انیمیشن دوربین و هم محاسبه‌ی موقعیت حباب دیالوگ از همین تابع استفاده
 * می‌کنند تا همیشه با هم هماهنگ بمانند.
 */
const CAMERA_ZOOM_ENABLED = true;

function computeSceneCamera(
  target: { x: number; y: number },
  screenWidth: number,
  topViewHeight: number,
  imageHeight: number
): SceneCamera {
  // عکس صحنه همیشه کامل دیده می‌شود (درخواست کاربر، ۱۴۰۵/۰۸/۰۶): زوم روی هات‌اسپات
  // بخشی از عکس را می‌برید. نقطه‌ی هات‌اسپات با پالس روی همان عکس کامل نشان داده می‌شود.
  if (!CAMERA_ZOOM_ENABLED) return { scale: 1, panX: 0, panY: 0 };
  // اگر کادر بلندتر از ارتفاعِ واقعیِ رندرشده‌ی عکس باشد (letterbox عمودی —
  // مثلاً در مرحله‌ی شدو که کادر عمداً حداقل نصفِ صفحه است)، y نرمال‌شده‌ی
  // هدف باید نسبت به خودِ عکس حساب شود، نه کل کادر؛ وگرنه دوربین روی نقطه‌ای
  // شیفته‌شده به‌اندازه‌ی حاشیه‌ی letterbox زوم می‌کند.
  const verticalMargin = (topViewHeight - imageHeight) / 2;
  const offsetX = target.x * screenWidth - screenWidth / 2;
  const offsetY = verticalMargin + target.y * imageHeight - topViewHeight / 2;

  // زومی که این‌قدر جابه‌جایی را (بدون فضای خالی کنار تصویر) ممکن می‌کند:
  // |offset| <= (dim/2)*(1-1/scale)  →  scale >= 1 / (1 - 2*|offset|/dim)
  const requiredScale = (offset: number, dim: number) => {
    const ratio = Math.min(Math.abs(offset) / (dim / 2), 0.97); // سقف نزدیک ۱ برای جلوگیری از زوم بی‌نهایت دقیقاً روی خودِ لبه
    return 1 / (1 - ratio);
  };

  const scale = Math.min(
    MAX_CAMERA_SCALE,
    Math.max(MIN_CAMERA_SCALE, requiredScale(offsetX, screenWidth), requiredScale(offsetY, topViewHeight))
  );

  const maxPanX = (screenWidth / 2) * (1 - 1 / scale);
  const maxPanY = (topViewHeight / 2) * (1 - 1 / scale);
  const rawPanX = -offsetX;
  const rawPanY = -offsetY;

  return {
    scale,
    panX: Math.max(-maxPanX, Math.min(maxPanX, rawPanX)),
    panY: Math.max(-maxPanY, Math.min(maxPanY, rawPanY)),
  };
}

interface SceneCameraHeroProps {
  coverImage: any;
  onCoverLoad: (event: any) => void;
  topViewHeight: number;
  /** ارتفاعِ واقعیِ رندرشده‌ی خودِ عکس داخل کادر (بدون letterbox). وقتی کادر
   * بلندتر از این باشد، فضای اضافه بالا/پایینِ عکس با letterbox پر می‌شود. */
  imageHeight: number;
  /** عرضِ واقعیِ رندرشده‌ی عکس — ممکن است از عرض صفحه بیشتر باشد (دو طرف
   * عکس بیرون از کادر، وسط‌چین). */
  imageWidth: number;
  screenWidth: number;
  insetsTop: number;
  activeTarget: ActiveCameraTarget | undefined;
  sceneFinished: boolean;
  /**
   * هر بار این مقدار عوض شود، دوربین دوباره روی هات‌اسپات فعلی زوم می‌کند —
   * حتی اگر هات‌اسپات تغییر نکرده باشد. برای اجرای دوباره‌ی انیمیشن با تعویض
   * مرحله‌ی تمرین استفاده می‌شود.
   */
  refocusKey?: string | number;
  streakCount: number;
  /** لمس بج استریک — باز کردن توضیح معنای استریک. */
  onStreakPress: () => void;
  /** خروج از صحنه و برگشت به خانه. */
  onExit: () => void;
  /** حباب دیالوگ بالای سر گوینده‌ی فعلی — متن/گوینده‌ی خط جاری. */
  bubbleSpeaker?: string;
  bubbleText?: string;
  /**
   * محتوای غنی‌تر برای داخل حباب (مثلاً جمله‌ی هایلایت‌شده‌ی کلمه‌به‌کلمه) —
   * وقتی داده شود به‌جای bubbleText رندر می‌شود. اگر نه این و نه bubbleText
   * چیزی نداشته باشند، حباب اصلاً نمایش داده نمی‌شود (همان راهی که حالت
   * «کارت پایین» را از تکرارِ هم‌زمانِ متن آزاد می‌کند).
   */
  bubbleContent?: React.ReactNode;
  /** فقط وقتی true است حباب نمایش داده می‌شود (با پایان صدای هر خط، بسته می‌شود). */
  bubbleVisible: boolean;
  /** وضعیت نمایش پیام آماده‌باش یا شمارش معکوس روی تصویر صحنه */
  shadowOverlayState?: 'idle' | 'waiting_ready' | 'mumbling' | 'countdown';
  countdownNum?: number;
  onConfirmReady?: () => void;
  onStartMumbling?: () => void;
  language?: string;
  rtl?: boolean;
  isShadowingMode?: boolean;
  onFinishAndReport?: () => void;
  onOpenSettings?: () => void;
  hotspotProgressLabel?: string;
  speakerBadgeLabel?: string;
}

const toLocaleDigits = (n: number | string, isRtl: boolean) =>
  isRtl ? String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]) : String(n);

/**
 * ناحیه‌ی تصویر بالای صفحه‌ی صحنه: عکس صحنه + دوربینی که با زوم و pan روی
 * هات‌اسپات فعال وسط‌چین می‌شود + کنترل‌های شناور روی تصویر (استریک و دکمه‌ی
 * خروج به خانه). تمام منطق انیمیشن دوربین همین‌جا کپسوله شده.
 */
export const SceneCameraHero: React.FC<SceneCameraHeroProps> = ({
  coverImage,
  onCoverLoad,
  topViewHeight,
  imageHeight,
  imageWidth,
  screenWidth,
  insetsTop,
  activeTarget,
  sceneFinished,
  refocusKey,
  streakCount,
  onStreakPress,
  onExit,
  bubbleSpeaker,
  bubbleText,
  bubbleContent,
  bubbleVisible,
  shadowOverlayState = 'idle',
  countdownNum = 3,
  onConfirmReady,
  onStartMumbling,
  language: _language = 'fa',
  rtl = true,
  isShadowingMode = false,
  onFinishAndReport,
  onOpenSettings,
  hotspotProgressLabel,
  speakerBadgeLabel,
}) => {
  const zoomAnim = useRef(new Animated.Value(1)).current;
  const panXAnim = useRef(new Animated.Value(0)).current;
  const panYAnim = useRef(new Animated.Value(0)).current;
  // فید این/اوت حباب دیالوگ — با شروع هر خط باز، با پایان صدایش بسته می‌شود.
  const bubbleAnim = useRef(new Animated.Value(0)).current;
  const showBubble =
    bubbleVisible && !sceneFinished && !!activeTarget && (!!bubbleText || !!bubbleContent);

  // اندازه‌ی واقعی جعبه‌ی حباب (طول متن هر جمله فرق می‌کند) — تا وقتی اندازه‌
  // گیری نشده یک تخمین منطقی استفاده می‌شود که خیلی از واقعیت دور نیست.
  const [bubbleSize, setBubbleSize] = useState({ width: 160, height: 56 });

  // موقعیت واقعیِ روی‌صفحه‌ی نقطه‌ی هات‌اسپات، با همان زوم+pan که دوربین
  // واقعاً به آن رسیده — با زوم پویا، اکثر هات‌اسپات‌ها (حتی نزدیک لبه) دقیقاً
  // وسط صفحه می‌افتند، پس حباب هم همان‌جا لنگر می‌شود.
  const anchor = useMemo(() => {
    if (!activeTarget) return null;
    const { scale, panX, panY } = computeSceneCamera(activeTarget, screenWidth, topViewHeight, imageHeight);
    const verticalMargin = (topViewHeight - imageHeight) / 2;
    // عکس وسط‌چین است و ممکن است از دو طرف کادر بیرون بزند.
    const horizontalMargin = (screenWidth - imageWidth) / 2;
    const offsetX = horizontalMargin + activeTarget.x * imageWidth - screenWidth / 2;
    const offsetY = verticalMargin + activeTarget.y * imageHeight - topViewHeight / 2;
    return {
      x: screenWidth / 2 + scale * (offsetX + panX),
      y: topViewHeight / 2 + scale * (offsetY + panY),
    };
  }, [activeTarget, screenWidth, topViewHeight, imageHeight, imageWidth]);

  // موقعیت نهایی جعبه‌ی حباب: نوکِ حباب دقیقاً روی خودِ هات‌اسپات می‌نشیند
  // (بدون هیچ جابه‌جایی مصنوعی)؛ فقط افقی کمی محدود می‌شود که جعبه از لبه‌ی
  // چپ/راست صفحه بیرون نزند و کامل خوانا بماند.
  const EDGE_MARGIN = 12;
  const bubbleLeft = anchor
    ? Math.max(
        EDGE_MARGIN,
        Math.min(anchor.x - bubbleSize.width / 2, screenWidth - EDGE_MARGIN - bubbleSize.width)
      )
    : 0;
  const bubbleAnchorY = anchor ? anchor.y : topViewHeight * 0.5;
  // اگر هات‌اسپات آن‌قدر نزدیک بالای کادر باشد که جعبه‌ی حباب از لبه‌ی بالای
  // کادر (که با overflow:hidden بریده می‌شود) رد شود، حباب برعکس، پایین نقطه
  // نمایش داده می‌شود. چون استریک/هدر شناور حین زوم مخفی می‌شود (کدِ پایین)،
  // دیگر نیازی به فضای اضافه برای آن نیست — فقط یک حاشیه‌ی کوچک برای این‌که
  // حباب دقیقاً روی لبه نچسبد.
  const TOP_SAFE_MARGIN = 16;
  const bubbleBelow = anchor ? bubbleAnchorY - bubbleSize.height < TOP_SAFE_MARGIN : false;
  const bubbleBottom = topViewHeight - bubbleAnchorY;
  const bubbleTop = bubbleAnchorY;

  useEffect(() => {
    Animated.timing(bubbleAnim, {
      toValue: showBubble ? 1 : 0,
      duration: showBubble ? 220 : 160,
      useNativeDriver: true,
    }).start();
  }, [showBubble, bubbleAnim]);
  // آخرین حالتی که دوربین رویش زوم کرده: ترکیب هات‌اسپات و refocusKey. تا وقتی
  // همین ترکیب فعال است (مثلاً چند خط دیالوگ پشت‌سرهم در یک هات‌اسپات و بدون
  // تعویض مرحله)، دوربین دست‌نخورده می‌ماند.
  const lastZoomedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const zoomOutAnim = () =>
      Animated.parallel([
        Animated.timing(zoomAnim, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(panXAnim, { toValue: 0, duration: 450, useNativeDriver: true }),
        Animated.timing(panYAnim, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]);

    // وقتی صحنه تمام شده یا هدفی برای زوم نداریم، دوربین کامل زوم اوت می‌کند
    // و دیگر زوم نمی‌کند (تا هدف جدیدی مشخص شود).
    if (sceneFinished || !activeTarget) {
      lastZoomedKeyRef.current = null;
      zoomOutAnim().start();
      return;
    }

    // اگر هم هات‌اسپات و هم refocusKey همان قبلی باشند (یعنی فقط خط دیالوگِ
    // داخل همین هات‌اسپات عوض شده)، دوربین زوم‌شده و دست‌نخورده می‌ماند. با
    // تغییر هات‌اسپات یا تعویض مرحله‌ی تمرین، انیمیشن زوم‌اوت→زوم‌این دوباره
    // اجرا می‌شود.
    const zoomKey = `${activeTarget.hotspotId}|${refocusKey ?? ''}`;
    if (zoomKey === lastZoomedKeyRef.current) {
      return;
    }
    lastZoomedKeyRef.current = zoomKey;

    // همان تابع مشترکی که موقعیت حباب دیالوگ هم از آن استفاده می‌کند — تا
    // دوربین و حباب همیشه دقیقاً روی یک نقطه هماهنگ بمانند. زوم اینجا پویاست:
    // هرچه هات‌اسپات به لبه نزدیک‌تر باشد، برای رساندنش به وسط، زوم بیشتری
    // لازم است.
    const { scale: targetScale, panX: targetPanX, panY: targetPanY } = computeSceneCamera(
      activeTarget,
      screenWidth,
      topViewHeight,
      imageHeight
    );

    // اول کامل از حالت زوم خارج شو (بازگشت به نمای عادی)، بعد به هات‌اسپات
    // بعدی زوم کن — همان جلوه‌ی «زوم اوت بعد زوم این» برای هر جابه‌جایی بین
    // هات‌اسپات‌ها.
    Animated.sequence([
      zoomOutAnim(),
      Animated.parallel([
        Animated.timing(zoomAnim, { toValue: targetScale, duration: 550, useNativeDriver: true }),
        Animated.timing(panXAnim, { toValue: targetPanX, duration: 550, useNativeDriver: true }),
        Animated.timing(panYAnim, { toValue: targetPanY, duration: 550, useNativeDriver: true }),
      ]),
    ]).start();
  }, [
    activeTarget,
    sceneFinished,
    refocusKey,
    screenWidth,
    topViewHeight,
    imageHeight,
    zoomAnim,
    panXAnim,
    panYAnim,
  ]);

  // وقتی دوربین دارد روی هات‌اسپاتی زوم می‌کند (یا زوم‌شده باقی مانده)، بج
  // استریک از روی تصویر برداشته می‌شود تا با حرکت دوربین/زوم تداخل نداشته
  // باشد؛ با پایان صحنه یا نبود هدف، دوربین زوم‌اوت می‌کند و بج دوباره دیده
  // می‌شود.
  const cameraZoomedIn = !!activeTarget && !sceneFinished;

  const bubbleInner = (
    <View style={[styles.bubbleBox, { maxWidth: screenWidth * 0.78 }]}>
      {bubbleSpeaker ? (
        <Text style={styles.bubbleSpeaker} numberOfLines={1}>
          {bubbleSpeaker.toUpperCase()}
        </Text>
      ) : null}
      {bubbleContent ?? (
        <Text style={styles.bubbleText} numberOfLines={4}>
          {bubbleText}
        </Text>
      )}
    </View>
  );

  return (
    <View style={[styles.playerTopView, { height: topViewHeight }]}>
      <View style={styles.zoomContainer}>
        <Animated.Image
          source={coverImage}
          onLoad={onCoverLoad}
          style={[
            {
              position: 'absolute',
              width: imageWidth,
              height: imageHeight,
              left: (screenWidth - imageWidth) / 2,
              top: (topViewHeight - imageHeight) / 2,
              transform: [
                { scale: zoomAnim },
                { translateX: panXAnim },
                { translateY: panYAnim },
              ],
            },
          ]}
          // اندازه‌ی عکس دقیقاً با نسبت خودش حساب شده؛ contain فقط احتیاط است.
          resizeMode="contain"
        />
      </View>

      {/* پالسِ هات‌اسپاتِ فعال، دقیقاً همان نقطه‌ای که نوکِ حباب رویش می‌نشیند. */}
      {cameraZoomedIn && anchor && activeTarget && (
        <HotspotPulse
          key={`${activeTarget.hotspotId}|${refocusKey ?? ''}`}
          x={anchor.x}
          y={anchor.y}
          appearDelayMs={CAMERA_SETTLE_MS}
        />
      )}

      {/* حباب دیالوگ — بالای سر گوینده‌ی فعلی. موقعیتش دقیقاً همان نقطه‌ی
          واقعی روی‌صفحه‌ی هات‌اسپات است (نه فرضِ «همیشه وسط»)، چون برای
          هات‌اسپات‌های نزدیک لبه/گوشه دوربین نمی‌تواند نقطه را کامل وسط
          بیاورد. معمولاً با «bottom» لنگر می‌کنیم تا با رشد متن، حباب به سمت
          بالا بزرگ شود و نوکش دقیقاً روی همان نقطه بماند؛ اما اگر هات‌اسپات
          آن‌قدر نزدیک بالای تصویر باشد که جایی برای حباب نماند (bubbleBelow)،
          برعکس عمل می‌کنیم: حباب را با «top» زیر نقطه می‌گذاریم و دم را از
          بالای جعبه می‌چسبانیم. افقی هم طوری محدود می‌شود که از لبه‌های صفحه
          بیرون نزند. */}
      <Animated.View
        pointerEvents="none"
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (Math.abs(width - bubbleSize.width) > 1 || Math.abs(height - bubbleSize.height) > 1) {
            setBubbleSize({ width, height });
          }
        }}
        style={[
          styles.bubbleWrap,
          bubbleBelow ? { top: bubbleTop } : { bottom: bubbleBottom },
          {
            left: bubbleLeft,
            opacity: bubbleAnim,
            transform: [
              {
                translateY: bubbleAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [bubbleBelow ? -10 : 10, 0],
                }),
              },
              {
                scale: bubbleAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }),
              },
            ],
          },
        ]}
      >
        {bubbleBelow ? (
          <>
            <View style={styles.bubbleTailUp} />
            {bubbleInner}
          </>
        ) : (
          <>
            {bubbleInner}
            <View style={styles.bubbleTail} />
          </>
        )}
      </Animated.View>

      {/* Overlay Header: in shadowing mode show Settings + Finish & Report (left) & Close X (right) */}
      <View style={[styles.imageHeaderOverlay, { top: insetsTop + 8 }]}>
        {isShadowingMode ? (
          <View style={styles.heroLeftActions}>
            {onOpenSettings && (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.darkCircleBtn}
                onPress={onOpenSettings}
              >
                <SlidersHorizontal size={16} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            {onFinishAndReport && (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.finishReportPill}
                onPress={onFinishAndReport}
              >
                <Flag size={13} color="#FFFFFF" />
                <Text style={styles.finishReportText}>
                  {rtl ? 'پایان و کارنامه' : 'Finish & Report'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={cameraZoomedIn}
            style={[styles.streakOverlayBadge, cameraZoomedIn && styles.hiddenOverlay]}
            onPress={onStreakPress}
          >
            <Text style={styles.streakOverlayText}>{streakCount}</Text>
            <Flame size={14} color={COLORS.secondary} fill={COLORS.secondary} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          activeOpacity={0.85}
          style={isShadowingMode ? styles.darkCircleBtn : styles.overlayIconBtn}
          onPress={onExit}
        >
          <X size={18} color={isShadowingMode ? '#FFFFFF' : COLORS.text} />
        </TouchableOpacity>
      </View>

      {/* Bottom Overlay Status Pills in Shadowing Mode */}
      {isShadowingMode && (hotspotProgressLabel || speakerBadgeLabel) && (
        <View style={styles.imageBottomOverlay} pointerEvents="none">
          {hotspotProgressLabel ? (
            <View style={styles.darkStatusPill}>
              <Text style={styles.darkStatusPillText} numberOfLines={1}>
                {hotspotProgressLabel}
              </Text>
            </View>
          ) : (
            <View />
          )}
          {speakerBadgeLabel ? (
            <View style={styles.darkStatusPill}>
              <Text style={styles.darkStatusPillText} numberOfLines={1}>
                {speakerBadgeLabel}
              </Text>
              <View style={styles.coralDot} />
            </View>
          ) : null}
        </View>
      )}

      {/* پیام آماده‌باش یا شمارش معکوس روی خود تصویر صحنه */}
      {shadowOverlayState === 'waiting_ready' && (
        <View style={styles.sceneOverlayCenterWrap} pointerEvents="box-none">
          <View style={styles.sceneReadyCard}>
            <View style={styles.sceneReadyIconWrap}>
              <Mic size={24} color="#FFF" />
            </View>
            <Text style={styles.sceneReadyTitle}>
              {rtl ? '🎙️ نوبت شماست!' : '🎙️ Your Turn!'}
            </Text>
            <Text style={styles.sceneReadySub}>
              {rtl
                ? 'گوش دادید؛ آماده‌اید شروع کنید یا ابتدا با زمزمه گرم کنید؟'
                : 'Ready to shadow or warm up mouth muscles with mumbling?'}
            </Text>
            <View style={[styles.heroActionsRow, rtl && styles.rowReverse]}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.sceneReadyBtn}
                onPress={onConfirmReady}
              >
                <Sparkles size={15} color="#FFF" />
                <Text style={styles.sceneReadyBtnText} numberOfLines={1} adjustsFontSizeToFit>
                  {rtl ? 'آماده‌ام! شروع تکرار 🚀' : "I'm Ready! Let's Go 🚀"}
                </Text>
              </TouchableOpacity>
              {onStartMumbling && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.sceneMumbleBtn}
                  onPress={onStartMumbling}
                >
                  <Volume2 size={14} color="#FFF" />
                  <Text style={styles.sceneMumbleBtnText} numberOfLines={1} adjustsFontSizeToFit>
                    {rtl ? '🗣️ گرم‌کردن با زمزمه' : '🗣️ Mumble Warm-up'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {shadowOverlayState === 'mumbling' && (
        <View style={styles.sceneOverlayCenterWrap} pointerEvents="box-none">
          <View style={[styles.sceneReadyCard, styles.sceneMumblingCard]}>
            <View style={[styles.sceneReadyIconWrap, styles.sceneMumblingIconWrap]}>
              <Volume2 size={24} color="#FFF" />
            </View>
            <Text style={[styles.sceneReadyTitle, { color: '#5B21B6' }]}>
              {rtl ? '🗣️ در حال زمزمه و گرم‌کردن...' : '🗣️ Mumbling Warm-up...'}
            </Text>
            <Text style={[styles.sceneReadySub, { color: '#6D28D9' }]}>
              {rtl
                ? 'بدون استرس، همراه با گوینده زیر لب زمزمه کنید تا ریتم در دهان بنشیند'
                : 'Murmur quietly along with the speaker to warm up mouth muscles'}
            </Text>
            <View style={[styles.heroActionsRow, rtl && styles.rowReverse]}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.sceneReadyBtn, { backgroundColor: '#7C3AED' }]}
                onPress={onConfirmReady}
              >
                <Sparkles size={15} color="#FFF" />
                <Text style={styles.sceneReadyBtnText}>
                  {rtl ? 'حالا آماده ضبط هستم! 🚀' : 'Ready to Record! 🚀'}
                </Text>
              </TouchableOpacity>
              {onStartMumbling && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.sceneMumbleBtn, { backgroundColor: '#EDE9FE' }]}
                  onPress={onStartMumbling}
                >
                  <RotateCcw size={14} color="#7C3AED" />
                  <Text style={styles.sceneMumbleBtnText}>
                    {rtl ? 'تکرار زمزمه' : 'Re-mumble'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {shadowOverlayState === 'countdown' && (
        <View style={styles.sceneOverlayCenterWrap} pointerEvents="none">
          <View style={styles.sceneCountdownCard}>
            <View style={styles.sceneCountdownCircle}>
              <Text style={styles.sceneCountdownNum}>{toLocaleDigits(countdownNum, rtl)}</Text>
            </View>
            <Text style={styles.sceneCountdownTitle}>
              {rtl
                ? countdownNum > 1
                  ? `آماده‌باش... ${toLocaleDigits(countdownNum, true)}`
                  : 'آماده‌باش... شروع صحبت! 🎙️'
                : countdownNum > 1
                  ? `Get ready... ${countdownNum}`
                  : 'Get ready... Speak now! 🎙️'}
            </Text>
          </View>
        </View>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  playerTopView: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    // هم‌رنگ پس‌زمینه تا اگر جایی نوار خالی کنار تصویر ماند، به‌جای مشکیِ تو
    // ذوق‌زن با بقیه‌ی صفحه یکدست شود.
    backgroundColor: COLORS.background,
  },
  zoomContainer: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  bubbleWrap: {
    position: 'absolute',
    // بدون تعیین «right»، عرض این View خودش را با محتوایش (جعبه + دم) تنظیم
    // می‌کند؛ alignItems دم را دقیقاً زیر وسط جعبه نگه می‌دارد.
    alignItems: 'center',
    zIndex: 15,
  },
  bubbleBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  bubbleSpeaker: {
    color: COLORS.primary,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10,
    letterSpacing: 0.6,
    marginBottom: 2,
    textAlign: 'center',
  },
  bubbleText: {
    color: '#14181F',
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  bubbleTail: {
    width: 14,
    height: 14,
    marginTop: -7,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 2,
    transform: [{ rotate: '45deg' }],
  },
  // همان دم، برای حالتی که حباب زیر نقطه قرار می‌گیرد (bubbleBelow) — قبل از
  // جعبه رندر می‌شود و با margin منفی از پایین به جعبه می‌چسبد.
  bubbleTailUp: {
    width: 14,
    height: 14,
    marginBottom: -7,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: 2,
    transform: [{ rotate: '45deg' }],
  },
  imageHeaderOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  overlayIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLeftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  darkCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(24, 22, 21, 0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishReportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0E7C5B',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    shadowColor: '#181615',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  finishReportText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  imageBottomOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  darkStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(24, 22, 21, 0.72)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    maxWidth: '48%',
  },
  darkStatusPillText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  coralDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF4D15',
  },
  streakOverlayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
  },
  streakOverlayText: {
    color: COLORS.text,
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
  },
  hiddenOverlay: {
    opacity: 0,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  sceneOverlayCenterWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
    elevation: 20,
    paddingHorizontal: 20,
  },
  sceneReadyCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: 'rgba(15, 23, 42, 0.90)',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 100, 34, 0.5)',
    paddingVertical: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.level2,
  },
  sceneReadyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    ...SHADOWS.level1,
  },
  sceneReadyTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    color: '#FFF',
    textAlign: 'center',
  },
  sceneReadySub: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 4,
  },
  heroActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    marginTop: 4,
  },
  sceneReadyBtn: {
    flexGrow: 1,
    flexBasis: '48%',
    minWidth: 155,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    ...SHADOWS.level1,
  },
  sceneReadyBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: '#FFF',
  },
  sceneMumbleBtn: {
    flexGrow: 1,
    flexBasis: '44%',
    minWidth: 140,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  sceneMumbleBtnText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 12,
    color: '#FFF',
  },
  sceneMumblingCard: {
    borderColor: '#7C3AED',
    backgroundColor: 'rgba(30, 27, 75, 0.92)',
  },
  sceneMumblingIconWrap: {
    backgroundColor: '#7C3AED',
  },
  sceneCountdownCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingVertical: 18,
    paddingHorizontal: 28,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 100, 34, 0.6)',
    gap: 12,
    ...SHADOWS.level2,
  },
  sceneCountdownCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.level2,
  },
  sceneCountdownNum: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 34,
    color: '#FFF',
  },
  sceneCountdownTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14.5,
    color: '#FFF',
    textAlign: 'center',
  },
});
