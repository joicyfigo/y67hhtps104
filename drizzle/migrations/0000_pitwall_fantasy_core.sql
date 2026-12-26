CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated
  USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    left(coalesce(nullif(trim(NEW.raw_user_meta_data->>'display_name'), ''), split_part(coalesce(NEW.email, 'pilota'), '@', 1)), 40)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.series (
  id text PRIMARY KEY,
  name text NOT NULL,
  short_name text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);
CREATE TABLE public.drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id text NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  external_id text NOT NULL,
  full_name text NOT NULL,
  short_code text NOT NULL,
  number int,
  team_name text NOT NULL DEFAULT '',
  team_color text NOT NULL DEFAULT '8A8A8F',
  price numeric(5,1) NOT NULL DEFAULT 10,
  season_points int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (series_id, external_id)
);
CREATE TABLE public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id text NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  external_id text NOT NULL,
  name text NOT NULL,
  circuit text NOT NULL DEFAULT '',
  country_code text NOT NULL DEFAULT '',
  country_name text NOT NULL DEFAULT '',
  season int NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  UNIQUE (series_id, external_id)
);
CREATE INDEX events_series_starts_idx ON public.events (series_id, starts_at);
CREATE INDEX events_starts_idx ON public.events (starts_at);
CREATE TABLE public.sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  series_id text NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  external_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('practice','qualifying','sprint','race')),
  name text NOT NULL,
  starts_at timestamptz NOT NULL,
  scored_at timestamptz,
  has_results boolean NOT NULL DEFAULT false,
  UNIQUE (series_id, external_id)
);
CREATE INDEX sessions_event_idx ON public.sessions (event_id, starts_at);
CREATE INDEX sessions_starts_idx ON public.sessions (starts_at);
CREATE INDEX sessions_pending_idx ON public.sessions (starts_at) WHERE scored_at IS NULL;
CREATE TABLE public.session_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  position int,
  classified boolean NOT NULL DEFAULT true,
  fantasy_points int NOT NULL DEFAULT 0,
  UNIQUE (session_id, driver_id)
);
CREATE INDEX session_results_driver_idx ON public.session_results (driver_id);
CREATE TABLE public.news_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guid text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  url text NOT NULL,
  image_url text,
  source text NOT NULL,
  category text NOT NULL DEFAULT 'altro',
  published_at timestamptz NOT NULL
);
CREATE INDEX news_published_idx ON public.news_items (published_at DESC);
CREATE INDEX news_category_idx ON public.news_items (category, published_at DESC);

GRANT SELECT ON public.series, public.drivers, public.events, public.sessions, public.session_results, public.news_items TO anon, authenticated;
GRANT ALL ON public.series, public.drivers, public.events, public.sessions, public.session_results, public.news_items TO service_role;
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads series" ON public.series FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone reads drivers" ON public.drivers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone reads events" ON public.events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone reads sessions" ON public.sessions FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone reads results" ON public.session_results FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone reads news" ON public.news_items FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.series (id, name, short_name, sort_order) VALUES
  ('f1', 'Formula 1', 'F1', 1),
  ('motogp', 'MotoGP', 'MotoGP', 2);

CREATE TABLE public.sync_state (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.sync_state TO service_role;
ALTER TABLE public.sync_state ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.leagues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.league_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  team_name text NOT NULL,
  team_color text NOT NULL DEFAULT 'FF2D2D',
  captain_driver_id uuid REFERENCES public.drivers(id) ON DELETE SET NULL,
  captain_since timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (league_id, user_id)
);
CREATE INDEX league_members_user_idx ON public.league_members (user_id, league_id);
CREATE INDEX league_members_captain_idx ON public.league_members (captain_driver_id);
CREATE TABLE public.roster_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.league_members(id) ON DELETE CASCADE,
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  bought_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, driver_id)
);
CREATE INDEX roster_entries_driver_idx ON public.roster_entries (driver_id);
CREATE TABLE public.member_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.league_members(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  points int NOT NULL,
  is_captain boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, session_id, driver_id)
);
CREATE INDEX member_scores_session_idx ON public.member_scores (session_id);
CREATE INDEX member_scores_driver_idx ON public.member_scores (driver_id);

GRANT SELECT ON public.leagues, public.league_members, public.roster_entries, public.member_scores TO authenticated;
GRANT ALL ON public.leagues, public.league_members, public.roster_entries, public.member_scores TO service_role;
ALTER TABLE public.leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roster_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_scores ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.user_league_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT league_id FROM public.league_members WHERE user_id = auth.uid();
$$;
REVOKE EXECUTE ON FUNCTION public.user_league_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_league_ids() TO authenticated, service_role;

CREATE POLICY "Members read their leagues" ON public.leagues FOR SELECT TO authenticated
  USING (id IN (select public.user_league_ids()));
CREATE POLICY "Members read league teams" ON public.league_members FOR SELECT TO authenticated
  USING (league_id IN (select public.user_league_ids()));
CREATE POLICY "Members read league rosters" ON public.roster_entries FOR SELECT TO authenticated
  USING (member_id IN (select id from public.league_members));
CREATE POLICY "Members read league scores" ON public.member_scores FOR SELECT TO authenticated
  USING (member_id IN (select id from public.league_members));

CREATE OR REPLACE FUNCTION public.create_league(p_name text, p_team_name text, p_team_color text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_code text;
  v_league uuid;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF length(trim(p_name)) < 2 OR length(trim(p_name)) > 40 THEN RAISE EXCEPTION 'invalid_league_name'; END IF;
  IF length(trim(p_team_name)) < 2 OR length(trim(p_team_name)) > 30 THEN RAISE EXCEPTION 'invalid_team_name'; END IF;
  IF p_team_color !~ '^[0-9A-Fa-f]{6}$' THEN RAISE EXCEPTION 'invalid_color'; END IF;
  IF (SELECT count(*) FROM public.league_members WHERE user_id = v_uid) >= 20 THEN RAISE EXCEPTION 'too_many_leagues'; END IF;
  LOOP
    SELECT string_agg(substr(v_alphabet, 1 + floor(random() * 32)::int, 1), '') INTO v_code FROM generate_series(1, 6);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.leagues WHERE code = v_code);
  END LOOP;
  INSERT INTO public.leagues (name, code, owner_id) VALUES (trim(p_name), v_code, v_uid) RETURNING id INTO v_league;
  INSERT INTO public.league_members (league_id, user_id, team_name, team_color)
    VALUES (v_league, v_uid, trim(p_team_name), upper(p_team_color));
  RETURN v_league;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_league(p_code text, p_team_name text, p_team_color text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_league uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF length(trim(p_team_name)) < 2 OR length(trim(p_team_name)) > 30 THEN RAISE EXCEPTION 'invalid_team_name'; END IF;
  IF p_team_color !~ '^[0-9A-Fa-f]{6}$' THEN RAISE EXCEPTION 'invalid_color'; END IF;
  SELECT id INTO v_league FROM public.leagues WHERE code = upper(trim(p_code));
  IF v_league IS NULL THEN RAISE EXCEPTION 'league_not_found'; END IF;
  IF EXISTS (SELECT 1 FROM public.league_members WHERE league_id = v_league AND user_id = v_uid) THEN
    RAISE EXCEPTION 'already_member';
  END IF;
  IF (SELECT count(*) FROM public.league_members WHERE league_id = v_league) >= 50 THEN RAISE EXCEPTION 'league_full'; END IF;
  IF (SELECT count(*) FROM public.league_members WHERE user_id = v_uid) >= 20 THEN RAISE EXCEPTION 'too_many_leagues'; END IF;
  INSERT INTO public.league_members (league_id, user_id, team_name, team_color)
    VALUES (v_league, v_uid, trim(p_team_name), upper(p_team_color));
  RETURN v_league;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_roster(p_member_id uuid, p_driver_ids uuid[], p_captain_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ids uuid[];
  v_total numeric;
  v_old_captain uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT captain_driver_id INTO v_old_captain FROM public.league_members WHERE id = p_member_id AND user_id = v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_your_team'; END IF;
  SELECT coalesce(array_agg(DISTINCT x), '{}') INTO v_ids FROM unnest(coalesce(p_driver_ids, '{}'::uuid[])) AS x;
  IF coalesce(array_length(v_ids, 1), 0) > 6 THEN RAISE EXCEPTION 'roster_too_big'; END IF;
  IF (SELECT count(*) FROM public.drivers WHERE id = ANY(v_ids) AND active) <> coalesce(array_length(v_ids, 1), 0) THEN
    RAISE EXCEPTION 'driver_not_available';
  END IF;
  SELECT coalesce(sum(price), 0) INTO v_total FROM public.drivers WHERE id = ANY(v_ids);
  IF v_total > 100 THEN RAISE EXCEPTION 'over_budget'; END IF;
  IF p_captain_id IS NOT NULL AND NOT (p_captain_id = ANY(v_ids)) THEN RAISE EXCEPTION 'captain_not_in_roster'; END IF;
  DELETE FROM public.roster_entries WHERE member_id = p_member_id AND NOT (driver_id = ANY(v_ids));
  INSERT INTO public.roster_entries (member_id, driver_id)
    SELECT p_member_id, x FROM unnest(v_ids) AS x
    ON CONFLICT (member_id, driver_id) DO NOTHING;
  IF p_captain_id IS DISTINCT FROM v_old_captain THEN
    UPDATE public.league_members SET captain_driver_id = p_captain_id,
      captain_since = CASE WHEN p_captain_id IS NULL THEN NULL ELSE now() END
    WHERE id = p_member_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_league(p_league_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  DELETE FROM public.league_members WHERE league_id = p_league_id AND user_id = v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_a_member'; END IF;
  DELETE FROM public.leagues l WHERE l.id = p_league_id
    AND NOT EXISTS (SELECT 1 FROM public.league_members m WHERE m.league_id = l.id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_league(text, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.join_league(text, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.save_roster(uuid, uuid[], uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.leave_league(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_league(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_league(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_roster(uuid, uuid[], uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_league(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.league_standings(p_league_id uuid)
RETURNS TABLE (member_id uuid, user_id uuid, team_name text, team_color text, display_name text, total_points bigint, last_points bigint, driver_count bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH last_event AS (
    SELECT s.event_id FROM public.member_scores ms
    JOIN public.sessions s ON s.id = ms.session_id
    JOIN public.league_members m ON m.id = ms.member_id
    WHERE m.league_id = p_league_id
    ORDER BY s.starts_at DESC LIMIT 1
  )
  SELECT m.id, m.user_id, m.team_name, m.team_color, p.display_name,
    coalesce((SELECT sum(ms.points) FROM public.member_scores ms WHERE ms.member_id = m.id), 0)::bigint,
    coalesce((SELECT sum(ms.points) FROM public.member_scores ms JOIN public.sessions s ON s.id = ms.session_id
      WHERE ms.member_id = m.id AND s.event_id = (SELECT event_id FROM last_event)), 0)::bigint,
    (SELECT count(*) FROM public.roster_entries r WHERE r.member_id = m.id)::bigint
  FROM public.league_members m
  JOIN public.profiles p ON p.id = m.user_id
  WHERE m.league_id = p_league_id
  ORDER BY 6 DESC, m.created_at ASC;
$$;
REVOKE EXECUTE ON FUNCTION public.league_standings(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.league_standings(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.score_session(p_session_id uuid)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_start timestamptz;
  v_count int;
BEGIN
  SELECT starts_at INTO v_start FROM public.sessions WHERE id = p_session_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'session_not_found'; END IF;
  INSERT INTO public.member_scores (member_id, session_id, driver_id, points, is_captain)
  SELECT r.member_id, p_session_id, r.driver_id,
    sr.fantasy_points * CASE WHEN m.captain_driver_id = r.driver_id AND m.captain_since < v_start THEN 2 ELSE 1 END,
    (m.captain_driver_id = r.driver_id AND m.captain_since < v_start)
  FROM public.roster_entries r
  JOIN public.league_members m ON m.id = r.member_id
  JOIN public.session_results sr ON sr.session_id = p_session_id AND sr.driver_id = r.driver_id
  WHERE r.bought_at < v_start
  ON CONFLICT (member_id, session_id, driver_id)
    DO UPDATE SET points = EXCLUDED.points, is_captain = EXCLUDED.is_captain;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  UPDATE public.sessions SET scored_at = now(), has_results = true WHERE id = p_session_id;
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.score_session(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.score_session(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.recompute_prices(p_series_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_season int;
  v_max int;
BEGIN
  SELECT max(e.season) INTO v_season FROM public.events e
    JOIN public.sessions s ON s.event_id = e.id
    WHERE e.series_id = p_series_id AND s.has_results;
  IF v_season IS NULL THEN RETURN; END IF;
  WITH totals AS (
    SELECT sr.driver_id, sum(sr.fantasy_points)::int AS pts
    FROM public.session_results sr
    JOIN public.sessions s ON s.id = sr.session_id
    JOIN public.events e ON e.id = s.event_id
    WHERE e.series_id = p_series_id AND e.season = v_season
    GROUP BY sr.driver_id
  )
  UPDATE public.drivers d SET season_points = coalesce(t.pts, 0), updated_at = now()
  FROM (SELECT d2.id, t2.pts FROM public.drivers d2 LEFT JOIN totals t2 ON t2.driver_id = d2.id WHERE d2.series_id = p_series_id) t
  WHERE d.id = t.id;
  SELECT greatest(max(season_points), 1) INTO v_max FROM public.drivers WHERE series_id = p_series_id;
  UPDATE public.drivers SET price = round((5 + 25 * greatest(season_points, 0)::numeric / v_max) * 2) / 2
  WHERE series_id = p_series_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.recompute_prices(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recompute_prices(text) TO service_role;
