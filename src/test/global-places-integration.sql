-- Run against separate founder/member identities; update the member fixture ID.
-- All simulated evidence, claims, places, ratings and transactions roll back.
DO $$ DECLARE f uuid:='dfaa6ff1-7f38-4aed-808f-ccf7280dcdd6';m uuid:='5b8ecfb6-4843-4821-a7a3-f9a75c28da23';p uuid;cat uuid;v jsonb;res jsonb;r uuid;c uuid;baseline int;BEGIN
SELECT id INTO cat FROM public.place_categories WHERE slug='food';SELECT count(*) INTO baseline FROM public.places;
BEGIN
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','service_role')::text,true);
v:=jsonb_build_object('name','Task12A rollback business','name_vi','Task12A rollback business','category_id',cat,'city','Toronto','province','Ontario','locality','Centre','country_code','CA','address','Task12A rollback exact address','latitude',43.6718771,'longitude',-79.3866663,'coordinate_source','manual','currency_code','CAD','is_business',true,'description','Rollback test description','vegetarian',true,'serves_beer',true,'business_status','operating','status_as_of',current_date,'season_months',jsonb_build_array(11,12),'gallery_paths',jsonb_build_array(),'payment_methods',jsonb_build_array('cash','visa'));
res:=public.save_connect_place(m,v);p:=(res->>'id')::uuid;
IF (SELECT verified FROM public.places WHERE id=p) OR (SELECT owner_id FROM public.places WHERE id=p) IS NOT NULL THEN RAISE EXCEPTION 'Listing conferred verification';END IF;
IF NOT public.finalize_connect_place(p,m,1,'approve','Rollback-only service safe classification') THEN RAISE EXCEPTION 'Safe finalization failed';END IF;
res:=public.save_connect_place(m,v);IF (res->>'id')::uuid<>p OR NOT(res->>'matched')::boolean THEN RAISE EXCEPTION 'Duplicate matching failed';END IF;
IF NOT EXISTS(SELECT 1 FROM public.explore_global_places(jsonb_build_object('country','CA','taste','vegetarian')) WHERE id=p) THEN RAISE EXCEPTION 'Taste/global discovery failed';END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
IF public.save_quick_rating(p,5,current_date)<>'review' THEN RAISE EXCEPTION 'Unchecked rating entered public score';END IF;
SELECT id INTO r FROM public.place_ratings WHERE place_id=p AND user_id=m;
IF (SELECT reliable_rating_count FROM public.places WHERE id=p)<>0 THEN RAISE EXCEPTION 'Unverified score leaked';END IF;
BEGIN PERFORM public.review_quick_rating(r,0,true,'receipt','Unauthorized test evidence');RAISE EXCEPTION USING ERRCODE='ZX999';EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE;WHEN OTHERS THEN NULL;END;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
BEGIN PERFORM public.review_quick_rating(r,0,true,'none','Missing evidence should be rejected');RAISE EXCEPTION USING ERRCODE='ZX999';EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE;WHEN OTHERS THEN NULL;END;
PERFORM public.review_quick_rating(r,0,true,'receipt','Simulated independent evidence, rollback-only');
IF (SELECT reliable_rating FROM public.places WHERE id=p)<>5 OR (SELECT reliable_rating_count FROM public.places WHERE id=p)<>1 THEN RAISE EXCEPTION 'Verified aggregate failed';END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
PERFORM public.save_quick_rating(p,1,current_date);IF (SELECT reliable_rating_count FROM public.places WHERE id=p)<>0 OR (SELECT count(*) FROM public.place_ratings WHERE place_id=p AND user_id=m)<>1 THEN RAISE EXCEPTION 'Repeated rating bypassed evidence or duplicated';END IF;
INSERT INTO public.business_claims(place_id,user_id,evidence,contact) VALUES(p,m,'Simulated ownership evidence for transaction rollback test only','Rollback contact') RETURNING id INTO c;
BEGIN PERFORM public.review_business_claim(c,true,'Unauthorized owner approval','official_record');RAISE EXCEPTION USING ERRCODE='ZX999';EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE;WHEN OTHERS THEN NULL;END;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','authenticated')::text,true);
BEGIN PERFORM public.review_business_claim(c,true,'No independent evidence classification','unclassified');RAISE EXCEPTION USING ERRCODE='ZX999';EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE;WHEN OTHERS THEN NULL;END;
PERFORM public.review_business_claim(c,true,'Simulated reliable evidence in rollback test only','official_record');
IF (SELECT owner_id FROM public.places WHERE id=p)<>m OR NOT(SELECT verified FROM public.places WHERE id=p) THEN RAISE EXCEPTION 'Evidence reviewed claim failed';END IF;
IF (SELECT count(*) FROM public.place_ratings WHERE place_id=p)<>1 THEN RAISE EXCEPTION 'Claim removed ratings';END IF;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',m,'role','authenticated')::text,true);
BEGIN PERFORM public.save_quick_rating(p,5,current_date);RAISE EXCEPTION USING ERRCODE='ZX999';EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE;WHEN OTHERS THEN NULL;END;
PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',f,'role','service_role')::text,true);
PERFORM public.owner_catalog_change(m,'save',jsonb_build_object('place_id',p,'kind','menu','name','Test original item','currency_code','CAD','price_amount',12.5,'active',true,'sort_order',0));
IF NOT EXISTS(SELECT 1 FROM public.place_items WHERE place_id=p AND price_amount=12.5 AND currency_code='CAD') THEN RAISE EXCEPTION 'Owner catalog failed';END IF;
BEGIN PERFORM public.owner_catalog_change(f,'save',jsonb_build_object('place_id',p,'kind','menu','name','Unauthorized','currency_code','CAD','active',true,'sort_order',0));RAISE EXCEPTION USING ERRCODE='ZX999';EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE;WHEN OTHERS THEN NULL;END;
INSERT INTO public.account_controls(user_id,suspended,reason) VALUES(m,true,'Rollback suspension test') ON CONFLICT(user_id) DO UPDATE SET suspended=true;
BEGIN PERFORM public.save_connect_place(m,v);RAISE EXCEPTION USING ERRCODE='ZX999';EXCEPTION WHEN SQLSTATE 'ZX999' THEN RAISE;WHEN OTHERS THEN NULL;END;
RAISE EXCEPTION USING ERRCODE='ZX012',MESSAGE='rollback verified task12a';
EXCEPTION WHEN SQLSTATE 'ZX012' THEN RAISE NOTICE 'Task12A safe listing, matching, Taste, private/verified ratings, duplicates, owner evidence/catalog and suspension PASSED; fixtures rolled back';END;
IF (SELECT count(*) FROM public.places)<>baseline THEN RAISE EXCEPTION 'Test fixtures remained';END IF;
END $$;
