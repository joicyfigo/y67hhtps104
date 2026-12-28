CREATE TABLE public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id text NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '8A8A8F',
  price numeric(5,1) NOT NULL DEFAULT 10,
  season_points int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (series_id, name)
);
GRANT SELECT ON public.teams TO anon, authenticated;
GRANT ALL ON public.teams TO service_role;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads teams" ON public.teams FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE public.leagues ADD COLUMN series_id text REFERENCES public.series(id);
ALTER TABLE public.league_members
  ADD COLUMN constructor_id uuid REFERENCES public.teams(id) ON DELETE SET NULL,
  ADD COLUMN constructor_since timestamptz;
CREATE INDEX league_members_constructor_idx ON public.league_members (constructor_id);

CREATE TABLE public.member_team_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.league_members(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  points int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, session_id)
);
CREATE INDEX member_team_scores_session_idx ON public.member_team_scores (session_id);
CREATE INDEX member_team_scores_team_idx ON public.member_team_scores (team_id);
GRANT SELECT ON public.member_team_scores TO authenticated;
GRANT ALL ON public.member_team_scores TO service_role;
ALTER TABLE public.member_team_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read league team scores" ON public.member_team_scores FOR SELECT TO authenticated
  USING (member_id IN (select id from public.league_members));

-- Prices and season points, for drivers and for the teams they race for.
CREATE OR REPLACE FUNCTION public.recompute_prices(p_series_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_season int;
  v_max int;
BEGIN
  INSERT INTO public.teams (series_id, name, color)
    SELECT p_series_id, d.team_name, (array_agg(d.team_color ORDER BY d.season_points DESC, d.full_name))[1]
    FROM public.drivers d
    WHERE d.series_id = p_series_id AND d.active AND trim(d.team_name) <> ''
    GROUP BY d.team_name
  ON CONFLICT (series_id, name) DO UPDATE SET color = EXCLUDED.color, active = true, updated_at = now();
  UPDATE public.teams t SET active = false, updated_at = now()
  WHERE t.series_id = p_series_id AND t.active
    AND NOT EXISTS (SELECT 1 FROM public.drivers d WHERE d.series_id = p_series_id AND d.team_name = t.name AND d.active);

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

  -- A team scores what its best driver scored in each session.
  WITH best AS (
    SELECT d.team_name, sr.session_id, max(sr.fantasy_points) AS pts
    FROM public.session_results sr
    JOIN public.drivers d ON d.id = sr.driver_id
    JOIN public.sessions s ON s.id = sr.session_id
    JOIN public.events e ON e.id = s.event_id
    WHERE e.series_id = p_series_id AND e.season = v_season AND d.series_id = p_series_id
    GROUP BY d.team_name, sr.session_id
  ), totals AS (
    SELECT team_name, sum(pts)::int AS pts FROM best GROUP BY team_name
  )
  UPDATE public.teams t SET season_points = coalesce(x.pts, 0), updated_at = now()
  FROM (SELECT t2.id, tt.pts FROM public.teams t2 LEFT JOIN totals tt ON tt.team_name = t2.name WHERE t2.series_id = p_series_id) x
  WHERE t.id = x.id;
  SELECT greatest(max(season_points), 1) INTO v_max FROM public.teams WHERE series_id = p_series_id;
  UPDATE public.teams SET price = round((5 + 25 * greatest(season_points, 0)::numeric / v_max) * 2) / 2
  WHERE series_id = p_series_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.recompute_prices(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recompute_prices(text) TO service_role;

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

  INSERT INTO public.member_team_scores (member_id, session_id, team_id, points)
  SELECT m.id, p_session_id, t.id, b.pts
  FROM public.league_members m
  JOIN public.teams t ON t.id = m.constructor_id
  JOIN LATERAL (
    SELECT max(sr.fantasy_points) AS pts
    FROM public.session_results sr
    JOIN public.drivers d ON d.id = sr.driver_id
    WHERE sr.session_id = p_session_id AND d.series_id = t.series_id AND d.team_name = t.name
  ) b ON b.pts IS NOT NULL
  WHERE m.constructor_since < v_start
  ON CONFLICT (member_id, session_id)
    DO UPDATE SET team_id = EXCLUDED.team_id, points = EXCLUDED.points;

  UPDATE public.sessions SET scored_at = now(), has_results = true WHERE id = p_session_id;
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.score_session(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.score_session(uuid) TO service_role;

DROP FUNCTION public.create_league(text, text, text);
CREATE FUNCTION public.create_league(p_name text, p_team_name text, p_team_color text, p_series_id text)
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
  IF p_series_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.series WHERE id = p_series_id) THEN
    RAISE EXCEPTION 'invalid_series';
  END IF;
  IF (SELECT count(*) FROM public.league_members WHERE user_id = v_uid) >= 20 THEN RAISE EXCEPTION 'too_many_leagues'; END IF;
  LOOP
    SELECT string_agg(substr(v_alphabet, 1 + floor(random() * 32)::int, 1), '') INTO v_code FROM generate_series(1, 6);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.leagues WHERE code = v_code);
  END LOOP;
  INSERT INTO public.leagues (name, code, owner_id, series_id) VALUES (trim(p_name), v_code, v_uid, p_series_id) RETURNING id INTO v_league;
  INSERT INTO public.league_members (league_id, user_id, team_name, team_color)
    VALUES (v_league, v_uid, trim(p_team_name), upper(p_team_color));
  RETURN v_league;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_league(text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_league(text, text, text, text) TO authenticated;

DROP FUNCTION public.save_roster(uuid, uuid[], uuid);
-- A line-up is at most 4 drivers and 1 team within 100 credits; in a league for one series, all of that series.
CREATE FUNCTION public.save_lineup(p_member_id uuid, p_driver_ids uuid[], p_captain_id uuid, p_team_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ids uuid[];
  v_total numeric;
  v_team_price numeric := 0;
  v_old_captain uuid;
  v_old_team uuid;
  v_series text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT m.captain_driver_id, m.constructor_id, l.series_id INTO v_old_captain, v_old_team, v_series
    FROM public.league_members m JOIN public.leagues l ON l.id = m.league_id
    WHERE m.id = p_member_id AND m.user_id = v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_your_team'; END IF;
  SELECT coalesce(array_agg(DISTINCT x), '{}') INTO v_ids FROM unnest(coalesce(p_driver_ids, '{}'::uuid[])) AS x;
  IF coalesce(array_length(v_ids, 1), 0) > 4 THEN RAISE EXCEPTION 'roster_too_big'; END IF;
  IF (SELECT count(*) FROM public.drivers WHERE id = ANY(v_ids) AND active) <> coalesce(array_length(v_ids, 1), 0) THEN
    RAISE EXCEPTION 'driver_not_available';
  END IF;
  IF v_series IS NOT NULL AND EXISTS (SELECT 1 FROM public.drivers WHERE id = ANY(v_ids) AND series_id <> v_series) THEN
    RAISE EXCEPTION 'wrong_series';
  END IF;
  IF p_team_id IS NOT NULL THEN
    SELECT price INTO v_team_price FROM public.teams
      WHERE id = p_team_id AND (active OR id = v_old_team) AND (v_series IS NULL OR series_id = v_series);
    IF NOT FOUND THEN RAISE EXCEPTION 'team_not_available'; END IF;
  END IF;
  SELECT coalesce(sum(price), 0) INTO v_total FROM public.drivers WHERE id = ANY(v_ids);
  IF v_total + v_team_price > 100 THEN RAISE EXCEPTION 'over_budget'; END IF;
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
  IF p_team_id IS DISTINCT FROM v_old_team THEN
    UPDATE public.league_members SET constructor_id = p_team_id,
      constructor_since = CASE WHEN p_team_id IS NULL THEN NULL ELSE now() END
    WHERE id = p_member_id;
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.save_lineup(uuid, uuid[], uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.save_lineup(uuid, uuid[], uuid, uuid) TO authenticated;

DROP FUNCTION public.league_standings(uuid);
CREATE FUNCTION public.league_standings(p_league_id uuid)
RETURNS TABLE (member_id uuid, user_id uuid, team_name text, team_color text, display_name text, total_points bigint, last_points bigint, driver_count bigint, has_team boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH scores AS (
    SELECT ms.member_id, ms.session_id, ms.points FROM public.member_scores ms
      JOIN public.league_members m ON m.id = ms.member_id WHERE m.league_id = p_league_id
    UNION ALL
    SELECT ts.member_id, ts.session_id, ts.points FROM public.member_team_scores ts
      JOIN public.league_members m ON m.id = ts.member_id WHERE m.league_id = p_league_id
  ), last_event AS (
    SELECT s.event_id FROM scores sc JOIN public.sessions s ON s.id = sc.session_id
    ORDER BY s.starts_at DESC LIMIT 1
  )
  SELECT m.id, m.user_id, m.team_name, m.team_color, p.display_name,
    coalesce((SELECT sum(sc.points) FROM scores sc WHERE sc.member_id = m.id), 0)::bigint,
    coalesce((SELECT sum(sc.points) FROM scores sc JOIN public.sessions s ON s.id = sc.session_id
      WHERE sc.member_id = m.id AND s.event_id = (SELECT event_id FROM last_event)), 0)::bigint,
    (SELECT count(*) FROM public.roster_entries r WHERE r.member_id = m.id)::bigint,
    (m.constructor_id IS NOT NULL)
  FROM public.league_members m
  JOIN public.profiles p ON p.id = m.user_id
  WHERE m.league_id = p_league_id
  ORDER BY 6 DESC, m.created_at ASC;
$$;
REVOKE EXECUTE ON FUNCTION public.league_standings(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.league_standings(uuid) TO authenticated, service_role;

SELECT public.recompute_prices(id) FROM public.series;