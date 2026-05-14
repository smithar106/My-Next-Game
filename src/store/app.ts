import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppState {
  onboarded: boolean;
  skippedAuth: boolean;
  sawPaywall: boolean;
  sessionCount: number;
  lastOpenedAt: number | null;
  _hydrated: boolean;

  setOnboarded:   (v: boolean) => void;
  setSkippedAuth: (v: boolean) => void;
  setSawPaywall:  (v: boolean) => void;
  recordAppOpen:  () => void;
  resetAll:       () => void;
  setHydrated:    () => void;
}

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      onboarded:    false,
      skippedAuth:  false,
      sawPaywall:   false,
      sessionCount: 0,
      lastOpenedAt: null,
      _hydrated:    false,

      setOnboarded:   (onboarded)   => set({ onboarded }),
      setSkippedAuth: (skippedAuth) => set({ skippedAuth }),
      setSawPaywall:  (sawPaywall)  => set({ sawPaywall }),
      recordAppOpen:  () => set((s) => ({ lastOpenedAt: Date.now(), sessionCount: s.sessionCount + 1 })),
      resetAll: () => set({ onboarded: false, skippedAuth: false, sawPaywall: false, sessionCount: 0, lastOpenedAt: null }),
      setHydrated: () => set({ _hydrated: true }),
    }),
    {
      name: 'mng-app',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        onboarded:    s.onboarded,
        skippedAuth:  s.skippedAuth,
        sawPaywall:   s.sawPaywall,
        sessionCount: s.sessionCount,
        lastOpenedAt: s.lastOpenedAt,
      }),
      onRehydrateStorage: () => (state) => { state?.setHydrated(); },
    }
  )
);
