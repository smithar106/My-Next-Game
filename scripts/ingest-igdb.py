#!/usr/bin/env python3
"""
ingest-igdb.py — Fetches games from IGDB and upserts them to Supabase.

Usage:
  python ingest-igdb.py [--dry-run] [--resume] [--offset N] [--limit N]

Requirements:
  pip install requests
  Copy .env.example to .env and fill in credentials.
"""

import os
import sys
import json
import time
import argparse
import requests
from pathlib import Path
from typing import Optional

CHECKPOINT_FILE = Path("/tmp/mng_ingest_progress.json")

# ─── Genre ID → dimension nudges ──────────────────────────────────────────────
# IGDB genre IDs: https://api-docs.igdb.com/#genre
GENRE_ID_MAP = {
    2:  {"dim_shooter":  1},  # Point-and-click (unused)
    4:  {"dim_story": 2},      # Fighting-like
    5:  {"dim_competitive": 2, "dim_pace": 1},  # Shooter
    7:  {"dim_story": 3, "dim_complexity": 2},  # Music (mapped loosely)
    8:  {"dim_complexity": 3, "dim_length": 3, "dim_story": 2},   # Platform RPG
    9:  {"dim_complexity": 2, "dim_story": 1},  # Puzzle
    10: {"dim_story": 3, "dim_creativity": 1},  # Racing
    11: {"dim_competitive": 3, "dim_social": 2, "dim_pace": 2},   # Real Time Strategy (RTS)
    12: {"dim_competitive": 2, "dim_social": 3, "dim_pace": 2},   # Role-playing (RPG)
    13: {"dim_story": 4, "dim_length": 3, "dim_complexity": 2},   # Simulator
    14: {"dim_creativity": 4, "dim_complexity": 2},  # Sport
    15: {"dim_competitive": 3, "dim_social": 3, "dim_pace": 3},   # Strategy
    16: {"dim_complexity": 4, "dim_pace": 1},  # Turn-based strategy (TBS)
    24: {"dim_creativity": 3, "dim_pace": 1},  # Tactical
    25: {"dim_complexity": 3},  # Hack and slash/Beat 'em up
    26: {"dim_pace": 3, "dim_violence": 2},  # Quiz/Trivia
    30: {"dim_horror": 4, "dim_story": 2},   # Pinball
    31: {"dim_pace": 2},  # Adventure
    32: {"dim_story": 3, "dim_openWorld": 2, "dim_length": 2},    # Indie
    33: {"dim_creativity": 2, "dim_retro": 1},  # Arcade
    34: {"dim_retro": 3, "dim_pace": 2},  # Visual Novel
    35: {"dim_story": 4, "dim_length": 2},  # Card & Board Game
}

GENRE_NAME_MAP = {
    "fighting":          {"dim_competitive": 4, "dim_pace": 4, "dim_difficulty": 2, "dim_violence": 3},
    "shooter":           {"dim_pace": 4, "dim_violence": 3, "dim_competitive": 3},
    "rpg":               {"dim_story": 4, "dim_length": 3, "dim_complexity": 3, "dim_openWorld": 2},
    "strategy":          {"dim_complexity": 4, "dim_pace": -2, "dim_difficulty": 2, "dim_length": 2},
    "horror":            {"dim_horror": 5, "dim_story": 2, "dim_violence": 2},
    "puzzle":            {"dim_complexity": 3, "dim_pace": -2, "dim_difficulty": 2},
    "platformer":        {"dim_pace": 2, "dim_difficulty": 2, "dim_retro": 1},
    "sports":            {"dim_competitive": 3, "dim_social": 3, "dim_pace": 2},
    "simulation":        {"dim_creativity": 3, "dim_pace": -2, "dim_complexity": 2},
    "racing":            {"dim_pace": 4, "dim_competitive": 2},
    "adventure":         {"dim_story": 3, "dim_openWorld": 2},
    "action":            {"dim_pace": 3, "dim_violence": 2},
    "indie":             {"dim_creativity": 2, "dim_retro": 1},
}


def load_env():
    """Load .env file from same dir as this script."""
    env_path = Path(__file__).parent / ".env"
    if not env_path.exists():
        env_path = Path(__file__).parent / ".env.example"
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())


def get_twitch_token(client_id: str, client_secret: str) -> str:
    resp = requests.post(
        "https://id.twitch.tv/oauth2/token",
        params={
            "client_id": client_id,
            "client_secret": client_secret,
            "grant_type": "client_credentials",
        },
        timeout=10,
    )
    resp.raise_for_status()
    return resp.json()["access_token"]


def fetch_igdb_games(
    client_id: str,
    token: str,
    offset: int = 0,
    limit: int = 500,
) -> list:
    body = f"""
fields id,name,cover.*,genres.*,summary,platforms.*,
       first_release_date,rating,rating_count,total_rating,total_rating_count;
sort total_rating_count desc;
where total_rating_count > 100;
limit {limit};
offset {offset};
"""
    resp = requests.post(
        "https://api.igdb.com/v4/games",
        headers={
            "Client-ID": client_id,
            "Authorization": f"Bearer {token}",
            "Content-Type": "text/plain",
        },
        data=body.strip(),
        timeout=30,
    )
    resp.raise_for_status()
    return resp.json()


def genre_names_to_dimensions(genres: list) -> dict:
    dims = {
        "dim_pace": 5.0, "dim_difficulty": 5.0, "dim_story": 5.0,
        "dim_social": 3.0, "dim_open_world": 5.0, "dim_violence": 4.0,
        "dim_complexity": 5.0, "dim_length": 5.0, "dim_horror": 2.0,
        "dim_creativity": 4.0, "dim_retro": 3.0, "dim_competitive": 3.0,
    }
    count = 0
    for g in genres:
        name_lower = (g.get("name") or "").lower()
        for keyword, nudges in GENRE_NAME_MAP.items():
            if keyword in name_lower:
                for dim_key, delta in nudges.items():
                    dims[dim_key] = max(0.0, min(10.0, dims.get(dim_key, 5.0) + delta * 0.6))
                count += 1
    return dims


def transform_game(game: dict) -> Optional[dict]:
    if not game.get("name"):
        return None

    cover_url = None
    if game.get("cover") and game["cover"].get("image_id"):
        cover_url = f"https://images.igdb.com/igdb/image/upload/t_cover_big/{game['cover']['image_id']}.jpg"

    genres = game.get("genres") or []
    genre_names = [g["name"] for g in genres if g.get("name")]

    platforms = game.get("platforms") or []
    platform_names = [p["name"] for p in platforms if p.get("name")][:5]

    release_year = None
    if game.get("first_release_date"):
        from datetime import datetime, timezone
        release_year = datetime.fromtimestamp(
            game["first_release_date"], tz=timezone.utc
        ).year

    dims = genre_names_to_dimensions(genres)
    rating = game.get("total_rating") or game.get("rating")
    rating_count = game.get("total_rating_count") or game.get("rating_count")

    return {
        "id": f"igdb:{game['id']}",
        "igdb_id": game["id"],
        "title": game["name"],
        "cover_url": cover_url,
        "genres": genre_names,
        "summary": (game.get("summary") or "")[:1000],
        "platforms": platform_names,
        "popularity_score": float(rating_count or 0) / 1000.0,
        "release_year": release_year,
        "rating": round(float(rating) / 10.0, 2) if rating else None,
        "rating_count": int(rating_count) if rating_count else None,
        **dims,
    }


def upsert_to_supabase(rows: list, supabase_url: str, service_key: str) -> int:
    resp = requests.post(
        f"{supabase_url}/rest/v1/games_catalog",
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates",
        },
        json=rows,
        timeout=60,
    )
    if resp.status_code not in (200, 201):
        print(f"  Supabase error {resp.status_code}: {resp.text[:200]}")
        return 0
    return len(rows)


def load_checkpoint() -> dict:
    if CHECKPOINT_FILE.exists():
        return json.loads(CHECKPOINT_FILE.read_text())
    return {"offset": 0, "total_upserted": 0}


def save_checkpoint(offset: int, total: int):
    CHECKPOINT_FILE.write_text(json.dumps({"offset": offset, "total_upserted": total}))


def main():
    load_env()

    parser = argparse.ArgumentParser(description="Ingest IGDB games into Supabase")
    parser.add_argument("--dry-run", action="store_true", help="Parse but don't write to Supabase")
    parser.add_argument("--resume",  action="store_true", help="Resume from checkpoint")
    parser.add_argument("--offset",  type=int, default=0,    help="Starting offset")
    parser.add_argument("--limit",   type=int, default=10000, help="Max total games to fetch")
    parser.add_argument("--batch",   type=int, default=500,  help="IGDB batch size (max 500)")
    args = parser.parse_args()

    client_id     = os.environ.get("IGDB_CLIENT_ID")
    client_secret = os.environ.get("IGDB_CLIENT_SECRET")
    supabase_url  = os.environ.get("SUPABASE_URL")
    service_key   = os.environ.get("SUPABASE_SERVICE_KEY")

    if not client_id or not client_secret:
        print("ERROR: Set IGDB_CLIENT_ID and IGDB_CLIENT_SECRET in scripts/.env")
        sys.exit(1)
    if not args.dry_run and (not supabase_url or not service_key):
        print("ERROR: Set SUPABASE_URL and SUPABASE_SERVICE_KEY in scripts/.env")
        sys.exit(1)

    # Determine starting offset
    if args.resume:
        cp = load_checkpoint()
        offset = cp["offset"]
        total_upserted = cp["total_upserted"]
        print(f"Resuming from offset {offset} ({total_upserted} already upserted)")
    else:
        offset = args.offset
        total_upserted = 0

    print("Authenticating with Twitch...")
    token = get_twitch_token(client_id, client_secret)
    print("Got access token.")

    while offset < args.limit:
        batch_size = min(args.batch, args.limit - offset)
        print(f"Fetching offset={offset} batch={batch_size}...")
        try:
            raw_games = fetch_igdb_games(client_id, token, offset, batch_size)
        except requests.HTTPError as e:
            print(f"IGDB error: {e}")
            break

        if not raw_games:
            print("No more games returned — done.")
            break

        rows = [r for g in raw_games if (r := transform_game(g)) is not None]
        print(f"  {len(rows)} valid rows")

        if args.dry_run:
            print(f"  [dry-run] Sample: {rows[0]['title'] if rows else 'n/a'}")
        else:
            # Upsert in sub-batches of 100
            for i in range(0, len(rows), 100):
                chunk = rows[i:i + 100]
                n = upsert_to_supabase(chunk, supabase_url, service_key)
                total_upserted += n
                print(f"  Upserted {n} rows (total: {total_upserted})")

        offset += len(raw_games)
        save_checkpoint(offset, total_upserted)

        # Respect IGDB free tier: 4 req/sec
        time.sleep(0.26)

    print(f"\nDone. Total upserted: {total_upserted}")
    if CHECKPOINT_FILE.exists():
        CHECKPOINT_FILE.unlink()


if __name__ == "__main__":
    main()
