import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface PremiumState {
  isPremium:  boolean;
  loading:    boolean;
  error:      string | null;

  purchase:      (period?: 'monthly' | 'annual') => Promise<void>;
  restore:       () => Promise<void>;
  setMockPremium:(v: boolean) => void;
  clearError:    () => void;
}

export const usePremium = create<PremiumState>()(
  persist(
    (set) => ({
      isPremium: false,
      loading:   false,
      error:     null,

      purchase: async (period = 'monthly') => {
        set({ loading: true, error: null });
        // RevenueCat integration placeholder
        // In production: import Purchases and call purchasePackage
        await new Promise((r) => setTimeout(r, 500));
        const rcKey = process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY;
        if (!rcKey) {
          // Dev mode: mock purchase
          set({ isPremium: true, loading: false });
          return;
        }
        set({ loading: false, error: 'Configure RevenueCat to enable purchases.' });
      },

      restore: async () => {
        set({ loading: true, error: null });
        await new Promise((r) => setTimeout(r, 500));
        set({ loading: false, error: 'No active subscription found.' });
      },

      setMockPremium: (v) => set({ isPremium: v }),
      clearError:     () => set({ error: null }),
    }),
    {
      name: 'mng-premium',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ isPremium: s.isPremium }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Always re-verify with RevenueCat on start; never trust cached value
          state.isPremium = false;
        }
      },
    }
  )
);
