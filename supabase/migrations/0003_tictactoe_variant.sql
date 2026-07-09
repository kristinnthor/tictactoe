-- Vanishing-marks variant: per-player ordered cell arrays + a variant flag.
alter table tictactoe.games
  add column if not exists variant text   not null default 'classic',
  add column if not exists x_cells int[]  not null default '{}',
  add column if not exists o_cells int[]  not null default '{}';

-- create_game now takes a variant (drop the 1-arg version to avoid overload ambiguity)
drop function if exists public.ttt_create_game(text);
create or replace function public.ttt_create_game(p_player text, p_variant text default 'classic')
returns uuid language plpgsql security definer set search_path = public, tictactoe as $$
declare new_id uuid;
begin
  insert into tictactoe.games (x_player, status, variant)
  values (p_player, 'waiting', case when p_variant = 'advanced' then 'advanced' else 'classic' end)
  returning id into new_id;
  return new_id;
end; $$;

-- make_move: validated move, with advanced trimming of the mover's oldest mark
create or replace function public.ttt_make_move(p_game uuid, p_player text, p_cell int)
returns void language plpgsql security definer set search_path = public, tictactoe as $$
declare g tictactoe.games; seat text; res jsonb; w text; removed int;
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
  if seat = 'X' then
    g.x_cells := array_append(g.x_cells, p_cell);
    if g.variant = 'advanced' and coalesce(array_length(g.x_cells, 1), 0) > 3 then
      removed := g.x_cells[1];
      g.x_cells := g.x_cells[2:];
      g.board[removed+1] := '';
    end if;
  else
    g.o_cells := array_append(g.o_cells, p_cell);
    if g.variant = 'advanced' and coalesce(array_length(g.o_cells, 1), 0) > 3 then
      removed := g.o_cells[1];
      g.o_cells := g.o_cells[2:];
      g.board[removed+1] := '';
    end if;
  end if;

  res := public.ttt_winner(g.board);
  w := res->>'winner';
  if w is not null then
    g.status := case when w = 'X' then 'x_won' else 'o_won' end;
    g.winning_line := array(select jsonb_array_elements_text(res->'line'))::int[];
    if w = 'X' then g.x_score := g.x_score + 1; else g.o_score := g.o_score + 1; end if;
  elsif g.variant <> 'advanced' and not exists (select 1 from unnest(g.board) cc where cc = '') then
    g.status := 'draw'; g.draws := g.draws + 1;
  else
    g.turn := case when seat = 'X' then 'O' else 'X' end;
  end if;

  update tictactoe.games set board = g.board, turn = g.turn, status = g.status,
    winning_line = g.winning_line, x_score = g.x_score, o_score = g.o_score,
    draws = g.draws, x_cells = g.x_cells, o_cells = g.o_cells, updated_at = now()
  where id = p_game;
end; $$;

-- rematch also clears the per-player queues, keeps variant + scores
create or replace function public.ttt_rematch(p_game uuid)
returns void language plpgsql security definer set search_path = public, tictactoe as $$
declare g tictactoe.games;
begin
  select * into g from tictactoe.games where id = p_game for update;
  if not found then raise exception 'game not found'; end if;
  update tictactoe.games set
    board = array['','','','','','','','',''],
    winning_line = null,
    x_cells = '{}', o_cells = '{}',
    status = case when x_player is not null and o_player is not null then 'playing' else 'waiting' end,
    turn = case when (round % 2) = 1 then 'O' else 'X' end,
    round = round + 1,
    updated_at = now()
  where id = p_game;
end; $$;

grant execute on function public.ttt_create_game(text, text) to anon, authenticated;
