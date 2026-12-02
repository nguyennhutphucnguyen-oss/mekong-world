ALTER TABLE public.places ADD COLUMN IF NOT EXISTS business_templates text[] NOT NULL DEFAULT '{}';
UPDATE public.places SET business_templates = ARRAY[business_template] WHERE business_template IS NOT NULL AND cardinality(business_templates) = 0;
ALTER TABLE public.places ADD CONSTRAINT places_business_templates_max5 CHECK (cardinality(business_templates) <= 5);