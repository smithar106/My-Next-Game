export const DIMENSIONS = [
  'pace',         // slow exploration (0) → fast-paced action (10)
  'difficulty',   // casual/easy (0) → brutally hard (10)
  'story',        // pure gameplay (0) → narrative-driven (10)
  'social',       // solo only (0) → multiplayer-essential (10)
  'openWorld',    // linear (0) → fully open world (10)
  'violence',     // non-violent (0) → very violent (10)
  'complexity',   // pick-up-and-play (0) → deep systems (10)
  'length',       // under 5hrs (0) → 100+ hour epics (10)
  'horror',       // not scary (0) → survival horror (10)
  'creativity',   // no building (0) → full sandbox/creative (10)
  'retro',        // modern AAA (0) → retro/pixel style (10)
  'competitive',  // co-op/chill (0) → ranked/esports (10)
] as const;

export type Dimension = typeof DIMENSIONS[number];
export type TasteVector = Record<Dimension, number>;

export const DEFAULT_VECTOR: TasteVector = {
  pace: 6, difficulty: 4, story: 5, social: 3, openWorld: 5,
  violence: 4, complexity: 5, length: 5, horror: 2, creativity: 4,
  retro: 3, competitive: 3,
};

// Genre → dimension nudges for onboarding seeding
export const GENRE_NUDGES: Record<string, Partial<TasteVector>> = {
  'Action':      { pace: 9, violence: 7, difficulty: 5 },
  'RPG':         { story: 8, length: 8, complexity: 7, openWorld: 6 },
  'Strategy':    { complexity: 9, pace: 2, difficulty: 7, length: 6 },
  'Horror':      { horror: 9, pace: 4, story: 7, violence: 6 },
  'Indie':       { creativity: 7, retro: 5, story: 6, difficulty: 5 },
  'Shooter':     { pace: 9, violence: 8, competitive: 7, social: 5 },
  'Puzzle':      { complexity: 7, pace: 2, difficulty: 6, violence: 0 },
  'Open World':  { openWorld: 9, length: 8, story: 6, pace: 5 },
  'Platformer':  { pace: 7, difficulty: 6, retro: 5, creativity: 4 },
  'Sports':      { social: 7, competitive: 8, pace: 7, complexity: 3 },
  'Simulation':  { creativity: 8, pace: 2, social: 4, complexity: 6 },
  'Fighting':    { competitive: 9, pace: 9, difficulty: 7, violence: 7 },
};
