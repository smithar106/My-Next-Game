import { TasteVector } from '../engine/dimensions';

export interface Game {
  id: string;
  igdbId: number;
  title: string;
  coverUrl?: string;
  genres: string[];
  summary: string;
  tasteVector: TasteVector;
  popularityScore: number;
  releaseYear?: number;
  platforms: string[];
  rating?: number;
  ratingCount?: number;
}

export interface ScoredGame extends Game {
  score: number;
  matchReason: string;
}
