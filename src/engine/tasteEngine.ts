import { Game, ScoredGame } from '../types/game';
import { TasteVector, DIMENSIONS, Dimension } from './dimensions';
import { TasteCluster } from '../store/tasteProfile';

export type MoodKey =
  | 'quick_session'
  | 'epic_adventure'
  | 'chill_out'
  | 'challenge_me'
  | 'scary_night'
  | 'creative_mode';

const ALL_DIMS: Dimension[] = [...DIMENSIONS];

const BASE_WEIGHTS: Record<Dimension, number> = {
  pace:        1.8,
  difficulty:  1.6,
  story:       1.5,
  social:      1.2,
  openWorld:   1.4,
  violence:    1.0,
  complexity:  1.5,
  length:      1.2,
  horror:      1.6,
  creativity:  1.3,
  retro:       0.9,
  competitive: 1.2,
};

// ─── Cosine similarity ────────────────────────────────────────────────────────

function weightedCosine(a: TasteVector, b: TasteVector): number {
  let dot = 0, normA = 0, normB = 0;
  for (const k of ALL_DIMS) {
    const w  = BASE_WEIGHTS[k];
    const av = a[k] * w;
    const bv = b[k] * w;
    dot   += av * bv;
    normA += av * av;
    normB += bv * bv;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// ─── Cluster blending ─────────────────────────────────────────────────────────

function blendWithCluster(base: TasteVector, cluster?: TasteCluster | null): TasteVector {
  if (!cluster || cluster.signalCount < 1) return base;
  const clusterWeight = Math.min(cluster.signalCount / 5, 0.75);
  const result = {} as TasteVector;
  for (const k of ALL_DIMS) {
    result[k] = base[k] * (1 - clusterWeight) + cluster.positiveVector[k] * clusterWeight;
  }
  return result;
}

function computeNegativePenalty(vec: TasteVector, cluster?: TasteCluster | null): number {
  if (!cluster || cluster.signalCount < 2) return 0;
  const negSim = weightedCosine(vec, cluster.negativeVector);
  return negSim > 0.85 ? (negSim - 0.85) / 0.15 * 35 : 0;
}

function computeClusterConfidenceBonus(vec: TasteVector, cluster?: TasteCluster | null): number {
  if (!cluster || cluster.signalCount < 2) return 0;
  let bonus = 0, totalConf = 0;
  for (const k of ALL_DIMS) {
    const conf  = cluster.confidence[k] ?? 0;
    const match = 1 - Math.abs(vec[k] - cluster.positiveVector[k]) / 10;
    bonus     += conf * match;
    totalConf += conf;
  }
  if (totalConf === 0) return 0;
  return (bonus / totalConf) * 20;
}

// ─── Mood boost ───────────────────────────────────────────────────────────────

const MOOD_BOOST_TARGETS: Record<MoodKey, Partial<TasteVector>> = {
  quick_session:   { length: 2, pace: 8, complexity: 3 },
  epic_adventure:  { length: 9, story: 9, openWorld: 8 },
  chill_out:       { difficulty: 2, pace: 3, violence: 2 },
  challenge_me:    { difficulty: 9, competitive: 7 },
  scary_night:     { horror: 9, story: 7, social: 2 },
  creative_mode:   { creativity: 9, social: 6, competitive: 2 },
};

function computeMoodBoost(game: Game, moodKey?: MoodKey | null, cap = 12): number {
  if (!moodKey) return 0;
  const targets = MOOD_BOOST_TARGETS[moodKey];
  let score = 0;
  for (const [dim, target] of Object.entries(targets) as [Dimension, number][]) {
    score += Math.max(0, 10 - Math.abs(game.tasteVector[dim] - target)) * 0.5;
  }
  return Math.min(score, cap);
}

export function applyMoodBoost(vector: TasteVector, mood: MoodKey): TasteVector {
  const deltas: Record<MoodKey, Partial<TasteVector>> = {
    quick_session:  { length: -4, pace: 3, complexity: -3 },
    epic_adventure: { length: 4, story: 4, openWorld: 3 },
    chill_out:      { difficulty: -4, pace: -3, violence: -4 },
    challenge_me:   { difficulty: 5, competitive: 3 },
    scary_night:    { horror: 6, story: 3, social: -3 },
    creative_mode:  { creativity: 6, social: 2, competitive: -4 },
  };
  const delta = deltas[mood];
  const result = { ...vector };
  for (const k of ALL_DIMS) {
    const d = (delta as Partial<TasteVector>)[k] ?? 0;
    result[k] = Math.min(10, Math.max(0, result[k] + d));
  }
  return result;
}

// ─── Match reason copy ────────────────────────────────────────────────────────

const MOOD_LABELS: Record<MoodKey, string> = {
  quick_session:  'Quick session pick',
  epic_adventure: 'Epic adventure',
  chill_out:      'Chill-out pick',
  challenge_me:   'Challenge accepted',
  scary_night:    'Scary night pick',
  creative_mode:  'Creative mode',
};

export function buildMatchReason(game: Game, userVector: TasteVector, moodKey?: MoodKey | null): string {
  const v = game.tasteVector;
  const moodLabel = moodKey ? MOOD_LABELS[moodKey] : null;

  let base = '';

  // Story + RPG
  if (v.story >= 8 && v.complexity >= 6) {
    base = 'Deep story-driven RPG — exactly your style';
  } else if (v.story >= 8) {
    base = 'Narrative-driven — rich story you\'ll love';
  }
  // Fast + competitive
  else if (v.pace >= 8 && v.competitive >= 7) {
    base = 'Fast, brutal, and competitive — your kind of game';
  }
  // Chill
  else if (v.difficulty <= 3 && v.violence <= 2) {
    base = 'Chill puzzle game for when you want to unwind';
  }
  // Horror
  else if (v.horror >= 7) {
    base = 'Atmospheric horror — spine-tingling, just how you like it';
  }
  // Creative / sandbox
  else if (v.creativity >= 8) {
    base = 'Sandbox creativity — build and explore at your own pace';
  }
  // Open world
  else if (v.openWorld >= 8 && v.length >= 7) {
    base = 'Massive open world — you\'ll lose yourself for hours';
  }
  // Hard
  else if (v.difficulty >= 8) {
    base = 'Brutally hard — rewarding once mastered';
  }
  // Retro/indie
  else if (v.retro >= 5 && v.difficulty >= 6) {
    base = 'Indie precision platformer — challenging and charming';
  }
  // Multiplayer social
  else if (v.social >= 8) {
    base = 'Best with friends — social, chaotic fun';
  }
  // Strategy
  else if (v.complexity >= 8 && v.pace <= 3) {
    base = 'Deep strategy — one more turn, always one more turn';
  }
  // Simulation
  else if (v.creativity >= 6 && v.pace <= 3) {
    base = 'Cozy life-sim — easy to pick up, hard to put down';
  }
  // Default
  else {
    const dims: { key: Dimension; label: string }[] = [
      { key: 'pace',       label: v.pace > 5 ? 'fast-paced action' : 'slow-burn depth' },
      { key: 'story',      label: 'compelling story' },
      { key: 'difficulty', label: 'satisfying challenge' },
    ];
    // Find best matching dimension
    let bestDim = dims[0];
    let bestMatch = Math.abs(v[dims[0].key] - userVector[dims[0].key]);
    for (const d of dims) {
      const diff = Math.abs(v[d.key] - userVector[d.key]);
      if (diff < bestMatch) { bestMatch = diff; bestDim = d; }
    }
    base = `Great match for your taste — ${bestDim.label}`;
  }

  return moodLabel ? `${moodLabel} · ${base}` : base;
}

// ─── Ranker ───────────────────────────────────────────────────────────────────

export function rankGames(
  games: Game[],
  userVector: TasteVector,
  cluster?: TasteCluster | null,
  moodKey?: MoodKey | null,
): ScoredGame[] {
  const effectiveVector = blendWithCluster(userVector, cluster);

  const scored: ScoredGame[] = games.map((game) => {
    const cosineSim        = weightedCosine(game.tasteVector, effectiveVector) * 100;
    const negativePenalty  = computeNegativePenalty(game.tasteVector, cluster);
    const clusterBonus     = computeClusterConfidenceBonus(game.tasteVector, cluster);
    const moodBoostCap     = !cluster ? 25 : 12;
    const moodBoost        = computeMoodBoost(game, moodKey, moodBoostCap);
    const popularityBoost  = !cluster ? Math.min((game.popularityScore / 100) * 15, 15) : 0;

    const score = cosineSim - negativePenalty + clusterBonus + moodBoost + popularityBoost;

    return {
      ...game,
      score,
      matchReason: buildMatchReason(game, effectiveVector, moodKey),
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}
