import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import * as authApi from '../api/auth';
import { getToken, clearToken, AuthExpiredError, setOnAuthExpiredListener } from '../api/client';

// آخرین پروفایل موفق، تا اگر اپ بدون اینترنت باز شد کاربر پشت صفحه‌ی ورود
// نماند. توکن روی دستگاه هست و معتبر است؛ فقط همین لحظه نمی‌شود چکش کرد.
const PROFILE_KEY = 'shadowing_user_profile';
const DEVICE_ID_KEY = '@lingoflow_guest_device_id';
const LOGGED_OUT_KEY = '@lingoflow_logged_out_explicitly';

async function getOrCreateDeviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(DEVICE_ID_KEY, generated);
    return generated;
  } catch {
    return `dev_${Date.now().toString(36)}_fallback`;
  }
}

async function cacheProfile(profile: authApi.UserInfo) {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile)).catch(() => {});
}

async function readCachedProfile(): Promise<authApi.UserInfo | null> {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as authApi.UserInfo) : null;
  } catch {
    return null;
  }
}

interface AuthContextType {
  isAuthenticated: boolean;
  isGuest: boolean;
  isRestoring: boolean;
  loggedOutExplicitly: boolean;
  authModalVisible: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  ensureGuestSession: () => Promise<boolean>;
  user: authApi.UserInfo | null;
  login: (phone: string, password: string) => Promise<void>;
  register: (nickname: string, phone: string, password: string, otpToken: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateNickname: (nickname: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  isGuest: false,
  isRestoring: true,
  loggedOutExplicitly: false,
  authModalVisible: false,
  openAuthModal: () => {},
  closeAuthModal: () => {},
  ensureGuestSession: async () => false,
  user: null,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
  updateNickname: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<authApi.UserInfo | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [loggedOutExplicitly, setLoggedOutExplicitly] = useState(false);
  const [authModalVisible, setAuthModalVisible] = useState(false);

  const openAuthModal = useCallback(() => setAuthModalVisible(true), []);
  const closeAuthModal = useCallback(() => setAuthModalVisible(false), []);

  useEffect(() => {
    setOnAuthExpiredListener(() => {
      AsyncStorage.removeItem(PROFILE_KEY).catch(() => {});
      queryClient.clear();
      setUser(null);
    });
    return () => setOnAuthExpiredListener(null);
  }, [queryClient]);

  useEffect(() => {
    (async () => {
      const explicitOut = await AsyncStorage.getItem(LOGGED_OUT_KEY).catch(() => null);
      if (explicitOut === '1') setLoggedOutExplicitly(true);
      const token = await getToken();
      if (token) {
        // اول با پروفایل ذخیره‌شده کاربر را وارد نشان می‌دهیم تا با اینترنت
        // کند/قطع، صفحه‌ی ورود جلویش باز نشود؛ بعد در پس‌زمینه تازه‌اش می‌کنیم.
        const cached = await readCachedProfile();
        if (cached) setUser(cached);

        try {
          const profile = await authApi.fetchProfile();
          setUser(profile);
          await cacheProfile(profile);
        } catch (e) {
          // فقط وقتی سرور صریحاً می‌گوید نشست باطل است بیرونش می‌کنیم (و آن هم
          // بعد از اینکه authFetch یک بار با refresh token تلاش کرده). خطای
          // شبکه نباید کاربر را از حساب بیندازد — قبلاً هر خطایی توکن را پاک
          // می‌کرد و باز کردن اپ در حالت آفلاین یعنی لاگین دوباره.
          if (e instanceof AuthExpiredError) {
            await clearToken();
            await AsyncStorage.removeItem(PROFILE_KEY).catch(() => {});
            queryClient.clear();
            setUser(null);
          }
        }
      }
      setIsRestoring(false);
    })();
  }, [queryClient]);

  const ensureGuestSession = useCallback(async (): Promise<boolean> => {
    try {
      const deviceId = await getOrCreateDeviceId();
      const profile = await authApi.guestLogin(deviceId);
      await AsyncStorage.removeItem(LOGGED_OUT_KEY).catch(() => {});
      setLoggedOutExplicitly(false);
      queryClient.clear();
      setUser(profile);
      await cacheProfile(profile);
      return true;
    } catch {
      return false;
    }
  }, [queryClient]);

  const login = useCallback(async (phone: string, password: string) => {
    const profile = await authApi.login(phone, password);
    await AsyncStorage.removeItem(LOGGED_OUT_KEY).catch(() => {});
    setLoggedOutExplicitly(false);
    setAuthModalVisible(false);
    queryClient.clear();
    setUser(profile);
    await cacheProfile(profile);
  }, [queryClient]);

  const register = useCallback(
    async (nickname: string, phone: string, password: string, otpToken: string) => {
      const profile =
        user?.role === 'guest'
          ? await authApi.upgradeGuest(nickname, phone, password, otpToken)
          : await authApi.register(nickname, phone, password, otpToken);
      await AsyncStorage.removeItem(LOGGED_OUT_KEY).catch(() => {});
      setLoggedOutExplicitly(false);
      setAuthModalVisible(false);
      queryClient.clear();
      setUser(profile);
      await cacheProfile(profile);
    },
    [queryClient, user?.role]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    await AsyncStorage.setItem(LOGGED_OUT_KEY, '1').catch(() => {});
    await AsyncStorage.removeItem(PROFILE_KEY).catch(() => {});
    setLoggedOutExplicitly(true);
    setAuthModalVisible(false);
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const refreshProfile = useCallback(async () => {
    const profile = await authApi.fetchProfile();
    setUser(profile);
    await cacheProfile(profile);
  }, []);

  const updateNickname = useCallback(async (nickname: string) => {
    const profile = await authApi.updateProfile(nickname);
    setUser(profile);
    await cacheProfile(profile);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      isAuthenticated: !!user,
      isGuest: user?.role === 'guest',
      isRestoring,
      loggedOutExplicitly,
      authModalVisible,
      openAuthModal,
      closeAuthModal,
      ensureGuestSession,
      user,
      login,
      register,
      logout,
      refreshProfile,
      updateNickname,
    }),
    [
      user,
      isRestoring,
      loggedOutExplicitly,
      authModalVisible,
      openAuthModal,
      closeAuthModal,
      ensureGuestSession,
      login,
      register,
      logout,
      refreshProfile,
      updateNickname,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
