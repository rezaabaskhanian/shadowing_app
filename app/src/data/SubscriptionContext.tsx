import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getSubscriptionStatus, type SubscriptionStatus } from '../api/billing';
import { useAuth } from './AuthContext';

interface SubscriptionContextValue {
  subscription: SubscriptionStatus | null;
  isSubscribed: boolean;
  loading: boolean;
  refreshSubscription: () => Promise<SubscriptionStatus | null>;
  markSubscribedLocally: () => void;
}

const SubscriptionContext = createContext<SubscriptionContextValue>({
  subscription: null,
  isSubscribed: false,
  loading: false,
  refreshSubscription: async () => null,
  markSubscribedLocally: () => {},
});

const cacheKey = (userId: string) => `@lingoflow_sub_status_v1_${userId}`;

const isStatusStillActive = (status: SubscriptionStatus | null): boolean => {
  if (!status?.active) return false;
  if (!status.expires_at) return true;
  const ts = new Date(status.expires_at).getTime();
  return Number.isNaN(ts) || ts > Date.now();
};

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const isAdmin = user?.role === 'admin';
  const userId = user?.id;

  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef<Promise<SubscriptionStatus | null> | null>(null);

  const refreshSubscription = useCallback(async (): Promise<SubscriptionStatus | null> => {
    if (!isAuthenticated || !userId) return null;
    if (inFlightRef.current) return inFlightRef.current;

    setLoading(true);
    const task = getSubscriptionStatus()
      .then((status) => {
        setSubscription(status);
        AsyncStorage.setItem(cacheKey(userId), JSON.stringify(status)).catch(() => {});
        return status;
      })
      .catch(() => {
        // Keep the last known verified status on transient network errors so paying users stay unlocked.
        return null;
      })
      .finally(() => {
        inFlightRef.current = null;
        setLoading(false);
      });

    inFlightRef.current = task;
    return task;
  }, [isAuthenticated, userId]);

  const markSubscribedLocally = useCallback(() => {
    setSubscription((prev) => ({
      active: true,
      expires_at: prev?.expires_at,
      plan_name: prev?.plan_name,
    }));
  }, []);

  // Load cached status immediately on sign-in, then refresh from server; clear on logout/account switch.
  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setSubscription(null);
      return;
    }

    let active = true;
    AsyncStorage.getItem(cacheKey(userId))
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as SubscriptionStatus;
        if (parsed && typeof parsed.active === 'boolean') {
          setSubscription(parsed);
        }
      })
      .catch(() => {});

    refreshSubscription();
    return () => { active = false; };
  }, [isAuthenticated, userId, refreshSubscription]);

  // Re-check when returning from background (e.g. admin granted subscription or Bazaar renewed).
  useEffect(() => {
    if (!isAuthenticated || !userId) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshSubscription();
    });
    return () => sub.remove();
  }, [isAuthenticated, userId, refreshSubscription]);

  const isSubscribed = isAdmin || isStatusStillActive(subscription);

  const value = useMemo(
    () => ({ subscription, isSubscribed, loading, refreshSubscription, markSubscribedLocally }),
    [subscription, isSubscribed, loading, refreshSubscription, markSubscribedLocally],
  );

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
};

export const useSubscription = () => useContext(SubscriptionContext);

