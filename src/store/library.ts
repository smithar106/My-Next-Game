import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type GameShelf = 'want_to_play' | 'playing' | 'completed';

export interface BacklogEntry {
  gameId:       string;
  title:        string;
  coverUrl?:    string;
  genres:       string[];
  shelf:        GameShelf;
  addedAt:      number;
  userRating?:  1 | 2 | 3 | 4 | 5;
  completedAt?: number;
  hoursPlayed?: number;
}

interface LibraryState {
  entries: BacklogEntry[];

  addGame:       (entry: Omit<BacklogEntry, 'addedAt'>) => void;
  removeGame:    (id: string) => void;
  moveGame:      (id: string, shelf: GameShelf) => void;
  rateGame:      (id: string, rating: 1 | 2 | 3 | 4 | 5) => void;
  markCompleted: (id: string, hours?: number) => void;
  getShelf:      (shelf: GameShelf) => BacklogEntry[];
  isInLibrary:   (id: string) => boolean;
  getEntry:      (id: string) => BacklogEntry | undefined;
}

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      entries: [],

      addGame: (entry) => {
        set((s) => {
          const exists = s.entries.find((e) => e.gameId === entry.gameId);
          if (exists) {
            return {
              entries: s.entries.map((e) =>
                e.gameId === entry.gameId ? { ...e, shelf: entry.shelf } : e
              ),
            };
          }
          return { entries: [...s.entries, { ...entry, addedAt: Date.now() }] };
        });
      },

      removeGame: (id) => set((s) => ({ entries: s.entries.filter((e) => e.gameId !== id) })),

      moveGame: (id, shelf) => set((s) => ({
        entries: s.entries.map((e) => e.gameId === id ? { ...e, shelf } : e),
      })),

      rateGame: (id, rating) => set((s) => ({
        entries: s.entries.map((e) => e.gameId === id ? { ...e, userRating: rating } : e),
      })),

      markCompleted: (id, hours) => set((s) => ({
        entries: s.entries.map((e) => e.gameId === id
          ? { ...e, shelf: 'completed', completedAt: Date.now(), hoursPlayed: hours ?? e.hoursPlayed }
          : e
        ),
      })),

      getShelf:    (shelf) => get().entries.filter((e) => e.shelf === shelf),
      isInLibrary: (id)    => get().entries.some((e) => e.gameId === id),
      getEntry:    (id)    => get().entries.find((e) => e.gameId === id),
    }),
    {
      name: 'mng-library',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
