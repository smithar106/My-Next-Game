import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TasteVector, Dimension, DIMENSIONS, DEFAULT_VECTOR } from '../engine/dimensions';

export interface DimConfidence {
  [dim: string]: number;
}

export interface TasteCluster {
  positiveVector: TasteVector;
  negativeVector: TasteVector;
  confidence:     DimConfidence;
  signalCount:    number;
  lastUpdated:    number;
}

export type SignalType = 'save' | 'like' | 'skip' | 'played' | 'rate_5' | 'rate_4' | 'rate_3' | 'rate_2' | 'rate_1';

const SIGNAL_WEIGHTS: Record<SignalType, number> = {
  save:   0.25,
  like:   0.18,
  skip:  -0.08,
  played: 0.35,
  rate_5: 0.40,
  rate_4: 0.20,
  rate_3: 0,
  rate_2: -0.20,
  rate_1: -0.40,
};

const ALL_DIMS: Dimension[] = [...DIMENSIONS];

function zeroVector(): TasteVector {
  return Object.fromEntries(ALL_DIMS.map((k) => [k, 0])) as TasteVector;
}

function weightedCentroid(pairs: [TasteVector, number][]): TasteVector {
  const totalW = pairs.reduce((s, [, w]) => s + w, 0);
  if (totalW === 0) return { ...DEFAULT_VECTOR };
  const result = zeroVector();
  for (const [vec, w] of pairs) {
    for (const k of ALL_DIMS) {
      result[k] += vec[k] * (w / totalW);
    }
  }
  return result;
}

function computeConfidence(pairs: [TasteVector, number][], centroid: TasteVector): DimConfidence {
  if (pairs.length === 0) return Object.fromEntries(ALL_DIMS.map((k) => [k, 0]));
  const totalW = pairs.reduce((s, [, w]) => s + w, 0);
  const conf: DimConfidence = {};
  for (const k of ALL_DIMS) {
    const variance = pairs.reduce((s, [vec, w]) => s + w * (vec[k] - centroid[k]) ** 2, 0) / totalW;
    const dataMass = Math.min(totalW / 5, 1);
    const spread   = Math.min(variance / 6, 1);
    conf[k] = dataMass * 0.6 + spread * 0.4;
  }
  return conf;
}

interface Signal {
  gameId:      string;
  gameVector:  TasteVector;
  type:        SignalType;
  weight:      number;
  timestamp:   number;
}

interface TasteProfileState {
  cluster:     TasteCluster | null;
  signals:     Signal[];
  signalCount: number;

  recordSignal: (game: { id: string; tasteVector: TasteVector }, type: SignalType, weight?: number) => void;
  recomputeCluster: () => void;
  resetProfile: () => void;
}

export const useTasteProfile = create<TasteProfileState>()(
  persist(
    (set, get) => ({
      cluster:     null,
      signals:     [],
      signalCount: 0,

      recordSignal: (game, type, weight) => {
        const w = weight ?? SIGNAL_WEIGHTS[type];
        if (w === 0) return;
        set((s) => {
          const updated = [
            ...s.signals.filter((sig) => !(sig.gameId === game.id && sig.type === type)),
            { gameId: game.id, gameVector: game.tasteVector, type, weight: w, timestamp: Date.now() },
          ].slice(-200);
          return { signals: updated, signalCount: s.signalCount + 1 };
        });
        get().recomputeCluster();
      },

      recomputeCluster: () => {
        const { signals } = get();
        const positive: [TasteVector, number][] = [];
        const negative: [TasteVector, number][] = [];
        for (const sig of signals) {
          if (sig.weight > 0) positive.push([sig.gameVector, sig.weight]);
          if (sig.weight < 0) negative.push([sig.gameVector, -sig.weight]);
        }
        const positiveVector = weightedCentroid(positive);
        const negativeVector = weightedCentroid(negative);
        const confidence     = computeConfidence(positive, positiveVector);
        const signalCount    = positive.reduce((s, [, w]) => s + w, 0) + negative.reduce((s, [, w]) => s + w, 0);
        set({ cluster: { positiveVector, negativeVector, confidence, signalCount, lastUpdated: Date.now() } });
      },

      resetProfile: () => set({ cluster: null, signals: [], signalCount: 0 }),
    }),
    {
      name: 'mng-taste-profile',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
