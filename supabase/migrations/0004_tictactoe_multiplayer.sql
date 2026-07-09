-- Up to 4 players on boards that grow with the count (2→3×3, 3→4×4, 4→5×5).
alter table tictactoe.games
  add column if not exists players int not null default 2,
  add column if not exists y_player text,
  add column if not exists z_player text,
  add column if not exists y_score int not null default 0,
  add column if not exists z_score int not null default 0,
  add column if not exists y_cells int[] not null default '{}',
  add column if not exists z_cells int[] not null default '{}';

-- Generalized three-in-a-row detection for any square board (size inferred).
create or replace function public.ttt_winner(b text[])
returns jsonb language plpgsql immutable as $$
declare
  n int := round(sqrt(array_length(b, 1)));
  r int; c int; a text;
begin
  for r in 0..n - 1 loop
    for c in 0..n - 3 loop
      a := b[r*n + c + 1];
      if a <> '' and a = b[r*n + c + 2] and a = b[r*n + c + 3] then
        return jsonb_build_object('winner', a, 'line', jsonb_build_array(r*n+c, r*n+c+1, r*n+c+2));
      end if;
    end loop;
  end loop;
  for c in 0..n - 1 loop
    for r in 0..n - 3 loop
      a := b[r*n + c + 1];
      if a <> '' and a = b[(r+1)*n + c + 1] and a = b[(r+2)*n + c + 1] then
        return jsonb_build_object('winner', a, 'line', jsonb_build_array(r*n+c, (r+1)*n+c, (r+2)*n+c));
      end if;
    end loop;
  end loop;
  for r in 0..n - 3 loop
    for c in 0..n - 3 loop
      a := b[r*n + c + 1];
      if a <> '' and a = b[(r+1)*n + c + 2] and a = b[(r+2)*n + c + 3] then
        return jsonb_build_object('winner', a, 'line', jsonb_build_array(r*n+c, (r+1)*n+c+1, (r+2)*n+c+2));
      end if;
    end loop;
  end loop;
  for r in 0..n - 3 loop
    for c in 2..n - 1 loop
      a := b[r*n + c + 1];
      if a <> '' and a = b[(r+1)*n + c] and a = b[(r+2)*n + c - 1] then
        return jsonb_build_object('winner', a, 'line', jsonb_build_array(r*n+c, (r+1)*n+c-1, (r+2)*n+c-2));
      end if;
    end loop;
  end loop;
  return jsonb_build_object('winner', null, 'line', null);
end; $$;

-- create_game now takes a player count and sizes the board.
drop function if exists public.ttt_create_game(text, text);
create or replace function public.ttt_create_game(p_player text, p_variant text default 'classic', p_players int default 2)
returns uuid language plpgsql security definer set search_path = public, tictactoe as $$
declare new_id uuid; n int := p_players + 1;
begin
  insert into tictactoe.games (x_player, status, variant, players, board)
  values (p_player,
          'waiting',
          case when p_variant = 'advanced' then 'advanced' else 'classic' end,
          p_players,
          array_fill(''::text, array[n * n]))
  returning id into new_id;
  return new_id;
end; $$;

-- join_game assigns X→O→Y→Z up to the player count; extras are spectators.
create or replace function public.ttt_join_game(p_game uuid, p_player text)
returns text language plpgsql security definer set search_path = public, tictactoe as $$
declare g tictactoe.games; seat text; filled int;
begin
  select * into g from tictactoe.games where id = p_game for update;
  if not found then raise exception 'game not found'; end if;

  if    g.x_player = p_player then return 'X';
  elsif g.o_player = p_player then return 'O';
  elsif g.y_player = p_player then return 'Y';
  elsif g.z_player = p_player then return 'Z';
  end if;

  if    g.x_player is null then seat := 'X'; g.x_player := p_player;
  elsif g.o_player is null then seat := 'O'; g.o_player := p_player;
  elsif g.players >= 3 and g.y_player is null then seat := 'Y'; g.y_player := p_player;
  elsif g.players >= 4 and g.z_player is null then seat := 'Z'; g.z_player := p_player;
  else return 'spectator';
  end if;

  filled := (g.x_player is not null)::int + (g.o_player is not null)::int
          + (g.y_player is not null)::int + (g.z_player is not null)::int;

  update tictactoe.games set
    x_player = g.x_player, o_player = g.o_player, y_player = g.y_player, z_player = g.z_player,
    status = case when filled >= g.players then 'playing' else 'waiting' end,
    updated_at = now()
  where id = p_game;
  return seat;
end; $$;

-- make_move: validated move, per-mark trimming (advanced), N×N win, turn cycles.
create or replace function public.ttt_make_move(p_game uuid, p_player text, p_cell int)
returns void language plpgsql security definer set search_path = public, tictactoe as $$
declare
  g tictactoe.games; seat text; res jsonb; w text; removed int;
  marks text[]; nxt text;
begin
  select * into g from tictactoe.games where id = p_game for update;
  if not found then raise exception 'game not found'; end if;
  if    g.x_player = p_player then seat := 'X';
  elsif g.o_player = p_player then seat := 'O';
  elsif g.y_player = p_player then seat := 'Y';
  elsif g.z_player = p_player then seat := 'Z';
  else  raise exception 'not a player in this game'; end if;
  if g.status <> 'playing' then raise exception 'game not active'; end if;
  if g.turn <> seat then raise exception 'not your turn'; end if;
  if p_cell < 0 or p_cell >= array_length(g.board, 1) then raise exception 'bad cell'; end if;
  if g.board[p_cell + 1] <> '' then raise exception 'cell taken'; end if;

  g.board[p_cell + 1] := seat;

  if seat = 'X' then
    g.x_cells := array_append(g.x_cells, p_cell);
    if g.variant = 'advanced' and coalesce(array_length(g.x_cells, 1), 0) > 3 then
      removed := g.x_cells[1]; g.x_cells := g.x_cells[2:]; g.board[removed + 1] := '';
    end if;
  elsif seat = 'O' then
    g.o_cells := array_append(g.o_cells, p_cell);
    if g.variant = 'advanced' and coalesce(array_length(g.o_cells, 1), 0) > 3 then
      removed := g.o_cells[1]; g.o_cells := g.o_cells[2:]; g.board[removed + 1] := '';
    end if;
  elsif seat = 'Y' then
    g.y_cells := array_append(g.y_cells, p_cell);
    if g.variant = 'advanced' and coalesce(array_length(g.y_cells, 1), 0) > 3 then
      removed := g.y_cells[1]; g.y_cells := g.y_cells[2:]; g.board[removed + 1] := '';
    end if;
  else
    g.z_cells := array_append(g.z_cells, p_cell);
    if g.variant = 'advanced' and coalesce(array_length(g.z_cells, 1), 0) > 3 then
      removed := g.z_cells[1]; g.z_cells := g.z_cells[2:]; g.board[removed + 1] := '';
    end if;
  end if;

  res := public.ttt_winner(g.board);
  w := res->>'winner';
  if w is not null then
    g.status := lower(w) || '_won';
    g.winning_line := array(select jsonb_array_elements_text(res->'line'))::int[];
    if    w = 'X' then g.x_score := g.x_score + 1;
    elsif w = 'O' then g.o_score := g.o_score + 1;
    elsif w = 'Y' then g.y_score := g.y_score + 1;
    else               g.z_score := g.z_score + 1;
    end if;
  elsif g.variant <> 'advanced' and not exists (select 1 from unnest(g.board) cc where cc = '') then
    g.status := 'draw'; g.draws := g.draws + 1;
  else
    marks := (array['X','O','Y','Z'])[1:g.players];
    nxt := marks[(array_position(marks, seat) % g.players) + 1];
    g.turn := nxt;
  end if;

  update tictactoe.games set board = g.board, turn = g.turn, status = g.status,
    winning_line = g.winning_line, x_score = g.x_score, o_score = g.o_score,
    y_score = g.y_score, z_score = g.z_score, draws = g.draws,
    x_cells = g.x_cells, o_cells = g.o_cells, y_cells = g.y_cells, z_cells = g.z_cells,
    updated_at = now()
  where id = p_game;
end; $$;

-- rematch: clear the board + all queues, size preserved, rotate who starts.
create or replace function public.ttt_rematch(p_game uuid)
returns void language plpgsql security definer set search_path = public, tictactoe as $$
declare g tictactoe.games; n int; marks text[]; all_filled boolean;
begin
  select * into g from tictactoe.games where id = p_game for update;
  if not found then raise exception 'game not found'; end if;
  n := g.players + 1;
  marks := (array['X','O','Y','Z'])[1:g.players];
  all_filled := (g.x_player is not null)::int + (g.o_player is not null)::int
              + (g.y_player is not null)::int + (g.z_player is not null)::int >= g.players;
  update tictactoe.games set
    board = array_fill(''::text, array[n * n]),
    winning_line = null,
    x_cells = '{}', o_cells = '{}', y_cells = '{}', z_cells = '{}',
    status = case when all_filled then 'playing' else 'waiting' end,
    turn = marks[(g.round % g.players) + 1],
    round = round + 1,
    updated_at = now()
  where id = p_game;
end; $$;

grant execute on function public.ttt_create_game(text, text, int) to anon, authenticated;
