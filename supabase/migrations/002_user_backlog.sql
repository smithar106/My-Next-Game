create table if not exists user_backlog (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  game_id text references games_catalog(id) on delete cascade,
  shelf text not null check (shelf in ('want_to_play', 'playing', 'completed')),
  user_rating integer check (user_rating between 1 and 5),
  hours_played integer,
  completed_at timestamptz,
  added_at timestamptz default now(),
  unique(user_id, game_id)
);

alter table user_backlog enable row level security;

create policy "users manage own backlog"
  on user_backlog for all to authenticated
  using (auth.uid() = user_id);
