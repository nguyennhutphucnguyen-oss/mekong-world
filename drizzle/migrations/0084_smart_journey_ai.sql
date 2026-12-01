ALTER TABLE public.journeys ADD COLUMN IF NOT EXISTS ai_plan jsonb;
CREATE TABLE public.journey_ai_cache (input_hash text PRIMARY KEY CHECK (input_hash ~ '^[0-9a-f]{64}$'), plan jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL);
GRANT ALL ON public.journey_ai_cache TO service_role;
ALTER TABLE public.journey_ai_cache ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.journey_ai_usage (user_id uuid NOT NULL, day date NOT NULL, designs integer NOT NULL DEFAULT 0 CHECK (designs >= 0), PRIMARY KEY (user_id, day));
GRANT ALL ON public.journey_ai_usage TO service_role;
ALTER TABLE public.journey_ai_usage ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.reserve_journey_ai_design(_user uuid, _limit integer) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE n integer; BEGIN
INSERT INTO public.journey_ai_usage(user_id, day, designs) VALUES (_user, current_date, 1)
ON CONFLICT (user_id, day) DO UPDATE SET designs = journey_ai_usage.designs + 1 WHERE _limit IS NULL OR journey_ai_usage.designs < _limit
RETURNING designs INTO n; RETURN n IS NOT NULL; END $f$;
CREATE OR REPLACE FUNCTION public.release_journey_ai_design(_user uuid) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $f$
UPDATE public.journey_ai_usage SET designs = greatest(designs - 1, 0) WHERE user_id = _user AND day = current_date; $f$;
REVOKE EXECUTE ON FUNCTION public.reserve_journey_ai_design(uuid, integer) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.release_journey_ai_design(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_journey_ai_design(uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_journey_ai_design(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.save_journey(_values jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE j public.journeys;old public.journeys;s jsonb;p uuid;seen uuid[]:='{}';a jsonb;BEGIN
IF NOT public.account_is_active() THEN RAISE EXCEPTION 'Active account required';END IF;j:=jsonb_populate_record(NULL::public.journeys,_values);
IF j.id IS NOT NULL THEN SELECT * INTO old FROM public.journeys WHERE id=j.id AND user_id=auth.uid() FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Your trip required';END IF;IF old.revision IS DISTINCT FROM j.revision THEN RAISE EXCEPTION 'Trip changed; reload before saving';END IF;ELSE j.id:=gen_random_uuid();END IF;
IF j.stops IS NULL OR jsonb_typeof(j.stops)<>'array' OR jsonb_array_length(j.stops)>50 THEN RAISE EXCEPTION 'Invalid stops';END IF;
j.activities:=coalesce(j.activities,'[]'::jsonb);j.interests:=coalesce(j.interests,'{}');
IF jsonb_typeof(j.activities)<>'array' OR jsonb_array_length(j.activities)>150 THEN RAISE EXCEPTION 'Invalid activities';END IF;
FOR s IN SELECT jsonb_array_elements(j.stops) LOOP p:=(s->>'place_id')::uuid;IF p IS NULL OR p=ANY(seen) THEN RAISE EXCEPTION 'Unique real destinations required';END IF;seen:=array_append(seen,p);
IF NOT EXISTS(SELECT 1 FROM public.places WHERE id=p AND is_published AND deleted_at IS NULL) AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(coalesce(old.stops,'[]')) x WHERE x->>'place_id'=p::text) THEN RAISE EXCEPTION 'Published destination required';END IF;
IF (s->>'date')::date IS NULL OR (s->>'date')::date NOT BETWEEN j.start_date AND j.end_date OR (s->>'duration_hours')::numeric IS NULL OR (s->>'duration_hours')::numeric NOT BETWEEN 0.25 AND 720 OR coalesce(s->>'transport','') NOT IN('walk','bike','drive','transit','rail','flight','boat','ride') OR coalesce(s->>'currency_code','') !~ '^[A-Z]{3}$' OR (s->>'estimated_cost')::numeric<0 OR (s->>'estimated_cost')::numeric>1000000000 OR length(coalesce(s->>'note',''))>1000 THEN RAISE EXCEPTION 'Invalid trip stop';END IF;
IF coalesce(s->>'cost_source','') NOT IN('personal_estimate','official_quote') OR (s->>'cost_source'='official_quote' AND (coalesce(s->>'source_url','') !~ '^https://[^/@ ]+\.[^/ ]+' OR (s->>'quoted_at')::date IS NULL OR (s->>'quoted_at')::date>current_date)) THEN RAISE EXCEPTION 'Cost source required';END IF;END LOOP;
FOR a IN SELECT jsonb_array_elements(j.activities) LOOP
IF coalesce(a->>'ref_id','') !~ '^(Q[0-9]{1,12}|custom-[0-9a-f-]{36})$' OR length(coalesce(a->>'name',''))NOT BETWEEN 1 AND 150 OR (a->>'date')::date IS NULL OR (a->>'date')::date NOT BETWEEN j.start_date AND j.end_date OR coalesce(a->>'currency_code','') !~ '^[A-Z]{3}$' OR (a->>'estimated_cost')::numeric<0 OR (a->>'estimated_cost')::numeric>1000000000 OR length(coalesce(a->>'note',''))>500 OR (a->>'ref_id' LIKE 'Q%' AND coalesce(a->>'source_url','') !~ '^https://www\.wikidata\.org/entity/Q[0-9]+$') THEN RAISE EXCEPTION 'Invalid itinerary activity';END IF;END LOOP;
IF j.ai_plan IS NOT NULL AND (jsonb_typeof(j.ai_plan)<>'object' OR pg_column_size(j.ai_plan)>65536) THEN RAISE EXCEPTION 'Invalid AI plan';END IF;
IF old.id IS NULL THEN INSERT INTO public.journeys(id,user_id,title,start_date,end_date,travelers,budget,currency_code,stops,interests,nationality,destination_country,activities,ai_plan) VALUES(j.id,auth.uid(),trim(j.title),j.start_date,j.end_date,j.travelers,j.budget,j.currency_code,j.stops,j.interests,j.nationality,j.destination_country,j.activities,j.ai_plan);ELSE UPDATE public.journeys SET title=trim(j.title),start_date=j.start_date,end_date=j.end_date,travelers=j.travelers,budget=j.budget,currency_code=j.currency_code,stops=j.stops,interests=j.interests,nationality=j.nationality,destination_country=j.destination_country,activities=j.activities,ai_plan=coalesce(j.ai_plan,old.ai_plan),revision=revision+1,updated_at=now() WHERE id=j.id;END IF;RETURN j.id;END $function$;