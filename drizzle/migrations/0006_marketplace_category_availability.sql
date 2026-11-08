ALTER TABLE public.marketplace_categories ADD COLUMN status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'coming_soon'));
GRANT INSERT, UPDATE, DELETE ON public.marketplace_categories TO authenticated;
CREATE OR REPLACE FUNCTION public.require_available_marketplace_category() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.marketplace_categories WHERE id = NEW.category_id AND active AND status = 'available') THEN
    RAISE EXCEPTION 'This marketplace category is coming soon and is not accepting creations yet.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER require_available_marketplace_category BEFORE INSERT OR UPDATE OF category_id, status ON public.marketplace_products FOR EACH ROW EXECUTE FUNCTION public.require_available_marketplace_category();
CREATE OR REPLACE FUNCTION public.require_available_marketplace_order_category() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.product_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.marketplace_products p JOIN public.marketplace_categories c ON c.id = p.category_id WHERE p.id = NEW.product_id AND (NOT c.active OR c.status <> 'available')) THEN
    RAISE EXCEPTION 'This marketplace category is not available for purchases yet.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER require_available_marketplace_order_category BEFORE INSERT ON public.marketplace_orders FOR EACH ROW EXECUTE FUNCTION public.require_available_marketplace_order_category();
ALTER POLICY "Products: public read approved" ON public.marketplace_products USING (status = 'approved' AND (category_id IS NULL OR EXISTS (SELECT 1 FROM public.marketplace_categories c WHERE c.id = category_id AND c.active AND c.status = 'available')));