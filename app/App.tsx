import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AppState, Modal, StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen } from './src/screens/SplashScreen';
import { AuthScreens } from './src/screens/AuthScreens';
import { ScenesProvider } from './src/data/ScenesContext';
import { VocabProvider } from './src/data/VocabContext';
import { LanguageProvider } from './src/data/i18n';
import { AuthProvider, useAuth } from './src/data/AuthContext';
import { SubscriptionProvider } from './src/data/SubscriptionContext';
import { PracticeSettingsProvider } from './src/data/PracticeSettingsContext';

import { NotificationProvider } from './src/data/NotificationContext';
import { NotificationBanner } from './src/components/NotificationBanner';
import { ToastProvider } from './src/data/ToastContext';
import { queryClient } from './src/data/queryClient';
import { Toast } from './src/components/Toast';
import { OnboardingScreens } from './src/screens/OnboardingScreens';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { track, trackAppOpen, trackScreen } from './src/services/analytics';
import { NativeNotificationService } from './src/services/NativeNotificationService';
import { stopAllAudio } from './src/services/audio/trackPlayerSetup';

type OnboardingGateStatus = 'checking' | 'show' | 'hide';

const ONBOARDING_SEEN_KEY = 'onboarding_v1_seen';

// برای آنالیتیکس: نام route فعلی، تا با هر جابه‌جایی «دیدن صفحه» ثبت شود.
const navigationRef = createNavigationContainerRef<Record<string, object | undefined>>();

function AppContent({ showSplash }: { showSplash: boolean }) {
  const {
    isAuthenticated,
    isRestoring,
    authModalVisible,
    closeAuthModal,
  } = useAuth();
  // ورود خودکار مهمان غیرفعال شد تا کاربر مستقیم به صفحه لاگین/ثبت‌نام بیاید.
  // const [guestAttempted, setGuestAttempted] = useState(false);

  // والک‌ثروِ اولین بازکردنِ اپ — مستقل از لاگین است (قبل از اینکه بدانیم
  // کاربر هست یا نیست نمایش داده می‌شود)، فقط یک‌بار در طول عمر نصب.
  const [onboardingStatus, setOnboardingStatus] = useState<OnboardingGateStatus>('checking');
  const [openDemoOnAuth, setOpenDemoOnAuth] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(ONBOARDING_SEEN_KEY)
      .then((seen) => active && setOnboardingStatus(seen === '1' ? 'hide' : 'show'))
      .catch(() => active && setOnboardingStatus('hide'));
    return () => {
      active = false;
    };
  }, []);
  const completeOnboarding = () => {
    track('onboarding_completed');
    setOnboardingStatus('hide');
    AsyncStorage.setItem(ONBOARDING_SEEN_KEY, '1').catch(() => {});
  };

  // «ورود موفق» فقط وقتی ثبت می‌شود که کاربر واقعاً از حالت خارج‌شده وارد شود،
  // نه وقتی نشستِ قبلی موقع باز شدن اپ بازیابی می‌شود.
  const wasAuthenticated = useRef<boolean | null>(null);
  useEffect(() => {
    if (isRestoring) return;
    if (wasAuthenticated.current === false && isAuthenticated) track('signed_in');
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated, isRestoring]);

  // نام صفحه‌ی قبلی، تا رندرهای تکراری روی همان صفحه دوباره ثبت نشوند.
  const lastScreen = useRef<string | null>(null);
  const onNavigationStateChange = () => {
    const name = navigationRef.getCurrentRoute()?.name;
    if (name && name !== lastScreen.current) {
      lastScreen.current = name;
      trackScreen(name);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    return NativeNotificationService.subscribeNotificationTaps((screen) => {
      if (navigationRef.isReady()) {
        navigationRef.navigate(screen as never);
      }
    });
  }, [isAuthenticated]);

  /*
  // ورود خودکار مهمان غیرفعال شد تا کاربر قبل از ورود به اپ صفحه لاگین را ببیند.
  useEffect(() => {
    if (
      !showSplash &&
      !isRestoring &&
      onboardingStatus === 'hide' &&
      !isAuthenticated &&
      !loggedOutExplicitly &&
      !guestAttempted
    ) {
      setGuestAttempted(true);
      ensureGuestSession();
    }
  }, [showSplash, isRestoring, onboardingStatus, isAuthenticated, loggedOutExplicitly, guestAttempted, ensureGuestSession]);
  */

  if (showSplash || isRestoring || onboardingStatus === 'checking') {
    return (
      <>
        <StatusBar barStyle="dark-content" />
        <SplashScreen />
      </>
    );
  }

  if (onboardingStatus === 'show') {
    return (
      <>
        <StatusBar barStyle="dark-content" />
        <OnboardingScreens
          onDone={completeOnboarding}
          onTryDemo={() => {
            setOpenDemoOnAuth(true);
            completeOnboarding();
          }}
        />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <NotificationProvider>
        <StatusBar barStyle="light-content" />
        <NotificationBanner />
        <AuthScreens initialMode={openDemoOnAuth ? 'demo' : 'login'} />
      </NotificationProvider>
    );
  }

  // تست تعیین سطح دیگر بعد از ورود اجباری نیست؛ موقع شروع مسیر آموزشی
  // پیشنهاد می‌شود (PathStartSheet در Home).
  return (
    <NotificationProvider>
      <ScenesProvider>
        <VocabProvider>
          <PracticeSettingsProvider>
            <NavigationContainer
              ref={navigationRef}
              onReady={onNavigationStateChange}
              onStateChange={onNavigationStateChange}
            >
              <StatusBar barStyle="light-content" />
              <NotificationBanner />
              <AppNavigator />
              <Modal visible={authModalVisible} animationType="slide" onRequestClose={closeAuthModal}>
                <AuthScreens initialMode="register" onClose={closeAuthModal} />
              </Modal>
            </NavigationContainer>
          </PracticeSettingsProvider>
        </VocabProvider>
      </ScenesProvider>
    </NotificationProvider>
  );
}

const SPLASH_MIN_MS = 1200;

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  // اسپلش حداقل این مدت دیده می‌شود؛ اگر بازیابی نشست/آنبوردینگ بیشتر طول
  // بکشد، AppContent خودش تا آماده‌شدن داده روی اسپلش می‌ماند.
  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, SPLASH_MIN_MS);

    return () => clearTimeout(splashTimer);
  }, []);

  // آنالیتیکس: باز شدن اپ، هم در اجرای اول هم هر بار که از پس‌زمینه برمی‌گردد
  // (trackAppOpen خودش برگشت‌های نزدیک به هم را یک جلسه حساب می‌کند).
  useEffect(() => {
    trackAppOpen();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') trackAppOpen();
      // بیرون رفتن از اپ: صدا و ضبط قطع، اعلان پخش پاک.
      if (state === 'background') stopAllAudio();
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <LanguageProvider>
            <ToastProvider>
              <AuthProvider>
                <SubscriptionProvider>
                  <AppContent showSplash={showSplash} />
                </SubscriptionProvider>
              </AuthProvider>
              <Toast />
            </ToastProvider>
          </LanguageProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
