import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Game, ScoredGame } from '../types/game';
import { TasteVector } from '../engine/dimensions';
import { rankGames, MoodKey } from '../engine/tasteEngine';
import { TasteCluster } from './tasteProfile';

export type CardAction = 'default' | 'saved' | 'dismissed';

export interface FeedCard {
  scoredGame: ScoredGame;
  action:     CardAction;
}

interface FeedState {
  cards:        FeedCard[];
  dismissedIds: string[];
  recentGenres: string[];

  buildFeed: (games: Game[], userVector: TasteVector, cluster?: TasteCluster | null, moodKey?: MoodKey | null) => void;
  setAction: (id: string, action: CardAction) => void;
  refreshFeed: (games: Game[], userVector: TasteVector, cluster?: TasteCluster | null) => void;
}

export const useFeed = create<FeedState>()(
  persist(
    (set, get) => ({
      cards:        [],
      dismissedIds: [],
      recentGenres: [],

      buildFeed: (games, userVector, cluster, moodKey) => {
        const { dismissedIds } = get();
        const ranked = rankGames(games, userVector, cluster, moodKey);
        const existingActions = new Map(get().cards.map((c) => [c.scoredGame.id, c.action]));
        const cards: FeedCard[] = ranked.map((sg) => {
          const action = dismissedIds.includes(sg.id)
            ? 'dismissed'
            : (existingActions.get(sg.id) ?? 'default');
          return { scoredGame: sg, action: action as CardAction };
        });
        set({ cards });
      },

      setAction: (id, action) => {
        set((s) => {
          const cards = s.cards.map((c) =>
            c.scoredGame.id === id ? { ...c, action } : c
          );
          let dismissedIds = action === 'dismissed'
            ? [...new Set([...s.dismissedIds, id])]
            : s.dismissedIds.filter((x) => x !== id);
          if (dismissedIds.length > 500) dismissedIds = dismissedIds.slice(-500);
          const genre = s.cards.find((c) => c.scoredGame.id === id)?.scoredGame.genres ?? [];
          const recentGenres = [...s.recentGenres, ...genre].slice(-10);
          return { cards, dismissedIds, recentGenres };
        });
      },

      refreshFeed: (games, userVector, cluster) => {
        set({ dismissedIds: [], recentGenres: [] });
        get().buildFeed(games, userVector, cluster);
      },
    }),
    {
      name: 'mng-feed',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ dismissedIds: s.dismissedIds, recentGenres: s.recentGenres }),
    }
  )
);
