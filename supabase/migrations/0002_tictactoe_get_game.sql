-- Initial-state fetch via a public RPC (the tictactoe schema is intentionally
-- not exposed to PostgREST; realtime subscriptions read it directly).
create or replace function public.ttt_get_game(p_game uuid)
returns jsonb language sql security definer set search_path = public, tictactoe as $$
  select to_jsonb(g) from tictactoe.games g where g.id = p_game;
$$;

grant execute on function public.ttt_get_game(uuid) to anon, authenticated;
