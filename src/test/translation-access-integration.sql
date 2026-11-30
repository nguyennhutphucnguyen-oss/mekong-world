-- Run in a transaction as a database owner; does not create user data.
BEGIN;
DO $$ BEGIN
 IF has_table_privilege('anon','public.content_translation_cache','SELECT') THEN RAISE EXCEPTION 'Anonymous cache access'; END IF;
 IF has_table_privilege('authenticated','public.content_translation_cache','INSERT') THEN RAISE EXCEPTION 'Member cache write access'; END IF;
 IF has_function_privilege('authenticated','public.reserve_content_translation(text,text,text)','EXECUTE') THEN RAISE EXCEPTION 'Member reservation access'; END IF;
 IF has_function_privilege('anon','public.save_language_preferences(text,boolean)','EXECUTE') THEN RAISE EXCEPTION 'Anonymous preference mutation'; END IF;
END $$;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.member_language_preferences) THEN RAISE EXCEPTION 'Unbound preference read'; END IF;
 BEGIN PERFORM public.save_language_preferences('ar',true);RAISE EXCEPTION 'Unauthorized preference write';EXCEPTION WHEN OTHERS THEN IF SQLERRM='Unauthorized preference write' THEN RAISE; END IF; END;
END $$;
ROLLBACK;
