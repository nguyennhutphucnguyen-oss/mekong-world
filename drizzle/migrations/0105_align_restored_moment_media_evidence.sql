UPDATE public.media_occurrences o SET revision=p.revision FROM public.posts p
WHERE o.entity_type='post' AND o.entity_id=p.id AND o.revision=p.revision-1 AND p.moderation_reason='Restored after privacy settings update.'
AND NOT EXISTS(SELECT 1 FROM public.media_occurrences x WHERE x.entity_type='post' AND x.entity_id=p.id AND x.revision=p.revision);