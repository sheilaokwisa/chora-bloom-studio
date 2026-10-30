DROP POLICY IF EXISTS "Settings: public read" ON public.marketplace_settings;
REVOKE SELECT ON public.marketplace_settings FROM anon;

DROP POLICY IF EXISTS "Creators: guardian insert own" ON public.creator_profiles;
CREATE POLICY "Creators: guardian insert own" ON public.creator_profiles FOR INSERT TO authenticated
WITH CHECK (guardian_id = auth.uid() AND status = 'pending' AND moderation_note IS NULL);

DROP POLICY IF EXISTS "Products: guardian insert own" ON public.marketplace_products;
CREATE POLICY "Products: guardian insert own" ON public.marketplace_products FOR INSERT TO authenticated
WITH CHECK (status IN ('draft','pending') AND approved_at IS NULL AND rejection_reason IS NULL
  AND EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.protect_product_moderation_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF NEW.creator_id IS DISTINCT FROM OLD.creator_id
       OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
       OR (NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason AND NEW.rejection_reason IS NOT NULL) THEN
      RAISE EXCEPTION 'Only administrators can change moderation fields';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status NOT IN ('draft','pending','archived') THEN
      RAISE EXCEPTION 'Only administrators can approve listings';
    END IF;
    IF OLD.status IN ('approved','sold_out') AND NEW.status = OLD.status THEN
      NEW.status := 'pending';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_product_moderation_fields ON public.marketplace_products;
CREATE TRIGGER protect_product_moderation_fields BEFORE UPDATE ON public.marketplace_products
FOR EACH ROW EXECUTE FUNCTION public.protect_product_moderation_fields();