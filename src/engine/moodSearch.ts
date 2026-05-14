import { Game } from '../types/game';
import { TasteVector, Dimension, DIMENSIONS } from './dimensions';
import { TasteCluster } from '../store/tasteProfile';
import { MoodKey, rankGames } from './tasteEngine';

const ALL_DIMS: Dimension[] = [...DIMENSIONS];

export interface MoodResult {
  game: Game;
  score: number;
  moodMatchLine: string;
}

// ─── Vector helpers ───────────────────────────────────────────────────────────

function clampVector(v: TasteVector): TasteVector {
  const out = {} as TasteVector;
  for (const k of ALL_DIMS) {
    out[k] = Math.max(0, Math.min(10, v[k]));
  }
  return out;
}

function addDelta(base: TasteVector, delta: Partial<TasteVector>): TasteVector {
  const result = { ...base };
  for (const k of ALL_DIMS) {
    const d = (delta as Record<string, number>)[k] ?? 0;
    result[k] = result[k] + d;
  }
  return clampVector(result);
}

function blendVectors(a: TasteVector, b: TasteVector, bWeight: number): TasteVector {
  const out = {} as TasteVector;
  for (const k of ALL_DIMS) {
    out[k] = a[k] * (1 - bWeight) + b[k] * bWeight;
  }
  return out;
}

export function cosineSimVec(a: TasteVector, b: TasteVector): number {
  let dot = 0, magA = 0, magB = 0;
  for (const k of ALL_DIMS) {
    dot  += a[k] * b[k];
    magA += a[k] * a[k];
    magB += b[k] * b[k];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

// ─── Keyword rules ────────────────────────────────────────────────────────────

interface KeywordRule {
  patterns: RegExp[];
  delta: Partial<TasteVector>;
  label: string;
}

const KEYWORD_RULES: KeywordRule[] = [
  {
    patterns: [/\bquick\b/, /\bshort\b/, /\bcasual\b/, /\bfew hours\b/],
    delta: { length: -4, pace: 2, complexity: -2 },
    label: 'quick session',
  },
  {
    patterns: [/\bepic\b/, /\blong\b/, /\bhundreds of hours\b/],
    delta: { length: 4, story: 2, openWorld: 2 },
    label: 'epic experience',
  },
  {
    patterns: [/\bstory\b/, /\bnarrative\b/, /\brpg\b/],
    delta: { story: 4, complexity: 2, length: 2 },
    label: 'story-driven',
  },
  {
    patterns: [/\bscary\b/, /\bhorror\b/, /\bdark\b/, /\batmospheric\b/],
    delta: { horror: 5, story: 2, social: -2 },
    label: 'horror',
  },
  {
    patterns: [/\bchill\b/, /\brelax\b/, /\beasy\b/, /\bcozy\b/],
    delta: { difficulty: -3, pace: -3, violence: -3 },
    label: 'chill',
  },
  {
    patterns: [/\bhard\b/, /\bchallenge\b/, /\brutal\b/, /\bdifficult\b/, /\bsouls[\s-]?like\b/],
    delta: { difficulty: 5, complexity: 2 },
    label: 'challenging',
  },
  {
    patterns: [/\bmultiplayer\b/, /\bfriends\b/, /\bonline\b/, /\bco[\s-]?op\b/],
    delta: { social: 5, competitive: 2 },
    label: 'multiplayer',
  },
  {
    patterns: [/\bcreative\b/, /\bbuild\b/, /\bsandbox\b/, /\bcraft\b/],
    delta: { creativity: 5, openWorld: 2 },
    label: 'creative sandbox',
  },
  {
    patterns: [/\bcompetitive\b/, /\besports\b/, /\branked\b/],
    delta: { competitive: 5, pace: 2, social: 2 },
    label: 'competitive',
  },
  {
    patterns: [/\bopen world\b/, /\bexplore\b/, /\bexploration\b/],
    delta: { openWorld: 5, length: 2 },
    label: 'open world',
  },
  {
    patterns: [/\bpuzzle\b/, /\bproblem[\s-]?solving\b/, /\bbrain\b/],
    delta: { complexity: 4, pace: -2, violence: -2 },
    label: 'puzzle',
  },
  {
    patterns: [/\baction\b/, /\bfast[\s-]?paced\b/, /\badrenaline\b/],
    delta: { pace: 5, violence: 2 },
    label: 'fast-paced action',
  },
  {
    patterns: [/\bretro\b/, /\bpixel\b/, /\bclassic\b/, /\b8[\s-]?bit\b/],
    delta: { retro: 5 },
    label: 'retro',
  },
  {
    patterns: [/\bno violence\b/, /\bno combat\b/, /\bpeaceful\b/],
    delta: { violence: -5, horror: -3 },
    label: 'peaceful',
  },
];

// Mood chip → preset MoodKey mapping
export const MOOD_CHIP_MAP: Record<string, MoodKey> = {
  'Quick session ⚡':   'quick_session',
  'Epic adventure 🗺️': 'epic_adventure',
  'Chill out 😌':       'chill_out',
  'Challenge me 💀':    'challenge_me',
  'Scary night 👻':     'scary_night',
  'Creative mode 🔨':   'creative_mode',
};

// ─── isMoodQuery ──────────────────────────────────────────────────────────────

const MOOD_TRIGGER_PATTERNS: RegExp[] = [
  ...KEYWORD_RULES.flatMap((r) => r.patterns),
  /\bi (?:want|need|feel like)\b/i,
  /\bmood\b/i,
  /\bsomething\b/i,
];

export function isMoodQuery(query: string): boolean {
  const q = query.toLowerCase();
  return MOOD_TRIGGER_PATTERNS.some((p) => p.test(q));
}

// ─── parseMoodQuery ───────────────────────────────────────────────────────────

export function parseMoodQuery(query: string): { delta: Partial<TasteVector>; labels: string[] } {
  const q = query.toLowerCase();
  const combined: Partial<TasteVector> = {};
  const labels: string[] = [];
  for (const rule of KEYWORD_RULES) {
    if (rule.patterns.some((p) => p.test(q))) {
      for (const [k, v] of Object.entries(rule.delta) as [Dimension, number][]) {
        combined[k] = ((combined[k] ?? 0) as number) + v;
      }
      if (!labels.includes(rule.label)) labels.push(rule.label);
    }
  }
  return { delta: combined, labels };
}

// ─── moodSearch ───────────────────────────────────────────────────────────────

function buildMoodMatchLine(game: Game, labels: string[]): string {
  if (labels.length === 0) return game.summary.slice(0, 80);
  const topLabels = labels.slice(0, 2).join(', ');
  const v = game.tasteVector;
  const parts: string[] = [];
  if (labels.includes('quick session') && v.length <= 3) parts.push('short and focused');
  if (labels.includes('horror') && v.horror >= 7) parts.push('genuinely scary');
  if (labels.includes('chill') && v.difficulty <= 3) parts.push('very relaxing');
  if (labels.includes('challenging') && v.difficulty >= 8) parts.push('brutally hard');
  if (labels.includes('multiplayer') && v.social >= 7) parts.push('great with friends');
  if (labels.includes('creative sandbox') && v.creativity >= 7) parts.push('endless creativity');
  if (labels.includes('competitive') && v.competitive >= 7) parts.push('ranked-ready');
  if (labels.includes('open world') && v.openWorld >= 8) parts.push('massive open world');
  if (labels.includes('story-driven') && v.story >= 8) parts.push('deep narrative');
  if (parts.length > 0) {
    return `Matches your mood: ${topLabels} — ${parts[0]}`;
  }
  return `Matches your mood: ${topLabels}`;
}

export function moodSearch(
  query: string,
  games: Game[],
  userVector: TasteVector,
  cluster?: TasteCluster | null,
): MoodResult[] {
  const { delta, labels } = parseMoodQuery(query);
  let targetVector = addDelta(userVector, delta);
  if (cluster && cluster.signalCount >= 2) {
    targetVector = blendVectors(targetVector, cluster.positiveVector, 0.3);
  }

  const scored = games.map((game) => ({
    game,
    score: cosineSimVec(targetVector, game.tasteVector),
    moodMatchLine: buildMoodMatchLine(game, labels),
  }));

  return scored.sort((a, b) => b.score - a.score).slice(0, 25);
}
