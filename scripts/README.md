# IGDB Ingest Script

Fetches games from the IGDB API and upserts them into your Supabase `games_catalog` table.

## Getting IGDB Credentials

1. Go to [dev.twitch.tv](https://dev.twitch.tv/console)
2. Log in with a Twitch account (create one if needed — it's free)
3. Click **Register Your Application**
4. Fill in a name, set OAuth Redirect URL to `http://localhost`, category to **Application Integration**
5. After saving, click **Manage** to see your **Client ID** and generate a **Client Secret**

## Setup

```bash
cd scripts
cp .env.example .env
# Edit .env with your credentials
pip install requests
```

## Running the ingest

```bash
# Full ingest (~10K games, ~5 minutes)
python ingest-igdb.py

# Dry run (no writes to Supabase)
python ingest-igdb.py --dry-run

# Resume from checkpoint if interrupted
python ingest-igdb.py --resume

# Custom offset and limit
python ingest-igdb.py --offset 500 --limit 2000
```

## Expected output

- ~50K games available in IGDB (filtered to those with >100 ratings)
- Script fetches in batches of 500, upserts in chunks of 100
- Checkpoint saved to `/tmp/mng_ingest_progress.json`
- Rate limited to 4 req/sec (IGDB free tier)
- Full ingest (~10K games) takes roughly 10–15 minutes

## Notes

- The script algorithmically maps IGDB genre IDs to 12 taste dimensions
- All values are normalized to 0–10 scale
- The free IGDB tier has no hard cap on total requests
