-- Isolated schema so the game never collides with the live public app.
create schema if not exists tictactoe;

create table if not exists tictactoe.games (
  id            uuid primary key default gen_random_uuid(),
  board         text[] not null default array['','','','','','','','',''],
  turn          text   not null default 'X',       -- 'X' | 'O'
  status        text   not null default 'waiting', -- waiting | playing | x_won | o_won | draw
  winning_line  int[],                             -- 0-indexed winning cells
  x_player      text,                              -- client-generated capability id
  o_player      text,
  x_score       int not null default 0,
  o_score       int not null default 0,
  draws         int not null default 0,
  round         int not null default 1,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---- win detection (0-indexed lines) ----
create or replace function public.ttt_winner(b text[])
returns jsonb language plpgsql immutable as $$
declare
  lines int[] := array[0,1,2, 3,4,5, 6,7,8, 0,3,6, 1,4,7, 2,5,8, 0,4,8, 2,4,6];
  i int; a text; bb text; c text;
begin
  i := 1;
  while i <= array_length(lines,1) loop
    a := b[lines[i]+1]; bb := b[lines[i+1]+1]; c := b[lines[i+2]+1];
    if a <> '' and a = bb and bb = c then
      return jsonb_build_object('winner', a,
        'line', jsonb_build_array(lines[i], lines[i+1], lines[i+2]));
    end if;
    i := i + 3;
  end loop;
  return jsonb_build_object('winner', null, 'line', null);
end; $$;

-- ---- create a session (creator takes seat X) ----
create or replace function public.ttt_create_game(p_player text)
returns uuid language plpgsql security definer set search_path = public, tictactoe as $$
declare new_id uuid;
begin
  insert into tictactoe.games (x_player, status) values (p_player, 'waiting') returning id into new_id;
  return new_id;
end; $$;

-- ---- join a session; returns seat: X | O | spectator ----
create or replace function public.ttt_join_game(p_game uuid, p_player text)
returns text language plpgsql security definer set search_path = public, tictactoe as $$
declare g tictactoe.games; seat text;
begin
  select * into g from tictactoe.games where id = p_game for update;
  if not found then raise exception 'game not found'; end if;
  if g.x_player = p_player then seat := 'X';
  elsif g.o_player = p_player then seat := 'O';
  elsif g.x_player is null then
    update tictactoe.games set x_player = p_player,
      status = case when o_player is not null then 'playing' else 'waiting' end,
      updated_at = now() where id = p_game; seat := 'X';
  elsif g.o_player is null then
    update tictactoe.games set o_player = p_player, status = 'playing',
      updated_at = now() where id = p_game; seat := 'O';
  else seat := 'spectator';
  end if;
  return seat;
end; $$;

-- ---- make a validated move ----
create or replace function public.ttt_make_move(p_game uuid, p_player text, p_cell int)
returns void language plpgsql security definer set search_path = public, tictactoe as $$
declare g tictactoe.games; seat text; res jsonb; w text;
begin
  select * into g from tictactoe.games where id = p_game for update;
  if not found then raise exception 'game not found'; end if;
  if    g.x_player = p_player then seat := 'X';
  elsif g.o_player = p_player then seat := 'O';
  else  raise exception 'not a player in this game'; end if;
  if g.status <> 'playing' then raise exception 'game not active'; end if;
  if g.turn <> seat then raise exception 'not your turn'; end if;
  if p_cell < 0 or p_cell > 8 then raise exception 'bad cell'; end if;
  if g.board[p_cell+1] <> '' then raise exception 'cell taken'; end if;

  g.board[p_cell+1] := seat;
  res := public.ttt_winner(g.board);
  w := res->>'winner';
  if w is not null then
    g.status := case when w = 'X' then 'x_won' else 'o_won' end;
    g.winning_line := array(select jsonb_array_elements_text(res->'line'))::int[];
    if w = 'X' then g.x_score := g.x_score + 1; else g.o_score := g.o_score + 1; end if;
  elsif not exists (select 1 from unnest(g.board) cc where cc = '') then
    g.status := 'draw'; g.draws := g.draws + 1;
  else
    g.turn := case when seat = 'X' then 'O' else 'X' end;
  end if;

  update tictactoe.games set board = g.board, turn = g.turn, status = g.status,
    winning_line = g.winning_line, x_score = g.x_score, o_score = g.o_score,
    draws = g.draws, updated_at = now() where id = p_game;
end; $$;

-- ---- rematch: clear board, keep scores, alternate who starts ----
create or replace function public.ttt_rematch(p_game uuid)
returns void language plpgsql security definer set search_path = public, tictactoe as $$
declare g tictactoe.games;
begin
  select * into g from tictactoe.games where id = p_game for update;
  if not found then raise exception 'game not found'; end if;
  update tictactoe.games set
    board = array['','','','','','','','',''],
    winning_line = null,
    status = case when x_player is not null and o_player is not null then 'playing' else 'waiting' end,
    turn = case when (round % 2) = 1 then 'O' else 'X' end,
    round = round + 1,
    updated_at = now()
  where id = p_game;
end; $$;

-- ---- access: read-only for anon (capability via unguessable id); writes only via RPC ----
alter table tictactoe.games enable row level security;
drop policy if exists "read games" on tictactoe.games;
create policy "read games" on tictactoe.games for select using (true);

grant usage on schema tictactoe to anon, authenticated;
grant select on tictactoe.games to anon, authenticated;
grant execute on function public.ttt_create_game(text)          to anon, authenticated;
grant execute on function public.ttt_join_game(uuid, text)      to anon, authenticated;
grant execute on function public.ttt_make_move(uuid, text, int) to anon, authenticated;
grant execute on function public.ttt_rematch(uuid)              to anon, authenticated;

-- ---- realtime ----
alter table tictactoe.games replica identity full;
alter publication supabase_realtime add table tictactoe.games;
