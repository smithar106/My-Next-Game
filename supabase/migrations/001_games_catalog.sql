create table if not exists games_catalog (
  id text primary key,
  igdb_id integer not null,
  title text not null,
  cover_url text,
  genres text[],
  summary text,
  platforms text[],
  popularity_score real default 0,
  release_year integer,
  rating real,
  rating_count integer,
  dim_pace real default 5,
  dim_difficulty real default 5,
  dim_story real default 5,
  dim_social real default 5,
  dim_open_world real default 5,
  dim_violence real default 5,
  dim_complexity real default 5,
  dim_length real default 5,
  dim_horror real default 5,
  dim_creativity real default 5,
  dim_retro real default 5,
  dim_competitive real default 5,
  created_at timestamptz default now()
);

create index if not exists idx_games_popularity on games_catalog(popularity_score desc);

alter table games_catalog enable row level security;

create policy "public read games_catalog"
  on games_catalog for select to anon using (true);
