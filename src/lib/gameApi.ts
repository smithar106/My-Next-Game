import { Game } from '../types/game';
import { MOCK_GAMES } from '../data/mockGames';

const SUPABASE_URL  = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_KEY  = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

function mapRow(row: Record<string, unknown>): Game {
  return {
    id:             String(row.id),
    igdbId:         Number(row.igdb_id),
    title:          String(row.title),
    coverUrl:       row.cover_url ? String(row.cover_url) : undefined,
    genres:         Array.isArray(row.genres) ? (row.genres as string[]) : [],
    summary:        String(row.summary ?? ''),
    platforms:      Array.isArray(row.platforms) ? (row.platforms as string[]) : [],
    popularityScore:Number(row.popularity_score ?? 0),
    releaseYear:    row.release_year ? Number(row.release_year) : undefined,
    rating:         row.rating ? Number(row.rating) : undefined,
    ratingCount:    row.rating_count ? Number(row.rating_count) : undefined,
    tasteVector: {
      pace:        Number(row.dim_pace        ?? 5),
      difficulty:  Number(row.dim_difficulty  ?? 5),
      story:       Number(row.dim_story       ?? 5),
      social:      Number(row.dim_social      ?? 5),
      openWorld:   Number(row.dim_open_world  ?? 5),
      violence:    Number(row.dim_violence    ?? 5),
      complexity:  Number(row.dim_complexity  ?? 5),
      length:      Number(row.dim_length      ?? 5),
      horror:      Number(row.dim_horror      ?? 5),
      creativity:  Number(row.dim_creativity  ?? 5),
      retro:       Number(row.dim_retro       ?? 5),
      competitive: Number(row.dim_competitive ?? 5),
    },
  };
}

export async function fetchAllGames(): Promise<Game[]> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return MOCK_GAMES;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/games_catalog?select=*&order=popularity_score.desc&limit=500`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
    );
    if (!res.ok) return MOCK_GAMES;
    const rows = await res.json() as Record<string, unknown>[];
    return rows.length > 0 ? rows.map(mapRow) : MOCK_GAMES;
  } catch {
    return MOCK_GAMES;
  }
}

export async function searchGames(query: string, limit = 20): Promise<Game[]> {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    const q = query.toLowerCase();
    return MOCK_GAMES.filter((g) =>
      g.title.toLowerCase().includes(q) ||
      g.genres.some((genre) => genre.toLowerCase().includes(q))
    ).slice(0, limit);
  }
  try {
    const encoded = encodeURIComponent(`%${query}%`);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/games_catalog?title=ilike.${encoded}&select=*&limit=${limit}`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
    );
    if (!res.ok) return [];
    const rows = await res.json() as Record<string, unknown>[];
    return rows.map(mapRow);
  } catch {
    return [];
  }
}
