# My Next Game

An AI-powered video game discovery app that learns your exact taste through swipes.
Every interaction updates a 12-dimensional taste vector to personalize your feed.

## Features

- Swipe-to-learn taste engine (12 dimensions: pace, difficulty, story, social, etc.)
- Mood-based search ("quick session", "scary night", "challenge me")
- Game backlog with Want to Play / Playing / Completed shelves
- Gamer DNA profile (archetype + dimension bars)
- IGDB data pipeline for 500K+ games
- Supabase backend with RLS

## Setup

```bash
git clone https://github.com/smithar106/My-Next-Game.git
cd My-Next-Game
npm install --legacy-peer-deps
cp .env .env.local   # fill in Supabase + IGDB credentials
npm start
```

## IGDB API

Get credentials at [dev.twitch.tv](https://dev.twitch.tv/console) — register an app,
copy Client ID + Client Secret, add to `.env`.

To ingest games:
```bash
cd scripts
pip install requests
python ingest-igdb.py
```

## Build

```bash
npm install -g eas-cli
eas build --platform ios --profile production
eas submit --platform ios
```

## Environment Variables

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `EXPO_PUBLIC_REVENUECAT_APPLE_KEY` | RevenueCat iOS key |
| `EXPO_PUBLIC_IGDB_CLIENT_ID` | Twitch/IGDB Client ID |
| `EXPO_PUBLIC_IGDB_CLIENT_SECRET` | Twitch/IGDB Client Secret |

## Stack

- Expo SDK 54 + React Native 0.81
- TypeScript (strict)
- Zustand + AsyncStorage (state)
- Supabase (database + auth)
- RevenueCat (subscriptions)
- IGDB (game catalog)
