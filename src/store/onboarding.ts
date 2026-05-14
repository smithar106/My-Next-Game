import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface OnboardingState {
  selectedGenres: string[];
  playStyle:      string | null;

  toggleGenre:   (g: string) => void;
  setPlayStyle:  (s: string) => void;
  reset:         () => void;
}

export const useOnboarding = create<OnboardingState>()(
  persist(
    (set) => ({
      selectedGenres: [],
      playStyle:      null,

      toggleGenre: (g) => set((s) => ({
        selectedGenres: s.selectedGenres.includes(g)
          ? s.selectedGenres.filter((x) => x !== g)
          : [...s.selectedGenres, g],
      })),
      setPlayStyle: (playStyle) => set({ playStyle }),
      reset: () => set({ selectedGenres: [], playStyle: null }),
    }),
    {
      name: 'mng-onboarding',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
