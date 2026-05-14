import { DEFAULT_VECTOR, GENRE_NUDGES, TasteVector } from '../engine/dimensions';

export function buildUserVectorFromGenres(
  selectedGenres: string[],
  playStyle: string | null,
): TasteVector {
  const v = { ...DEFAULT_VECTOR };
  for (const genre of selectedGenres) {
    const nudge = GENRE_NUDGES[genre] ?? {};
    for (const [k, delta] of Object.entries(nudge)) {
      (v as Record<string, number>)[k] = Math.min(
        10,
        Math.max(0, (v as Record<string, number>)[k] + (delta as number) * 0.5),
      );
    }
  }
  if (playStyle === 'casual') {
    v.difficulty = Math.max(0, v.difficulty - 2);
    v.complexity  = Math.max(0, v.complexity  - 2);
  } else if (playStyle === 'hardcore') {
    v.difficulty = Math.min(10, v.difficulty + 2);
    v.complexity  = Math.min(10, v.complexity  + 2);
  }
  return v;
}
