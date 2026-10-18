CREATE TABLE public.marketplace_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
GRANT SELECT ON public.marketplace_categories TO anon, authenticated;
GRANT ALL ON public.marketplace_categories TO service_role;
ALTER TABLE public.marketplace_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Categories: public read active" ON public.marketplace_categories FOR SELECT TO anon, authenticated USING (active);
CREATE POLICY "Categories: admin all" ON public.marketplace_categories FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.creator_profiles (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null,
  display_name text not null,
  slug text not null unique,
  bio text,
  interests text,
  avatar_url text,
  status text not null default 'pending',
  moderation_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE ON public.creator_profiles TO anon, authenticated;
GRANT ALL ON public.creator_profiles TO service_role;
ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Creators: public read approved" ON public.creator_profiles FOR SELECT TO anon, authenticated USING (status = 'approved');
CREATE POLICY "Creators: guardian read own" ON public.creator_profiles FOR SELECT TO authenticated USING (guardian_id = auth.uid());
CREATE POLICY "Creators: guardian insert own" ON public.creator_profiles FOR INSERT TO authenticated WITH CHECK (guardian_id = auth.uid());
CREATE POLICY "Creators: guardian update own" ON public.creator_profiles FOR UPDATE TO authenticated USING (guardian_id = auth.uid()) WITH CHECK (guardian_id = auth.uid());
CREATE POLICY "Creators: admin all" ON public.creator_profiles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.consent_records (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null,
  creator_id uuid not null references public.creator_profiles(id) on delete cascade,
  purpose text not null,
  granted boolean not null,
  terms_version text not null default 'v1',
  decided_at timestamptz not null default now()
);
GRANT SELECT, INSERT ON public.consent_records TO authenticated;
GRANT ALL ON public.consent_records TO service_role;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Consent: guardian read own" ON public.consent_records FOR SELECT TO authenticated USING (guardian_id = auth.uid());
CREATE POLICY "Consent: guardian insert own" ON public.consent_records FOR INSERT TO authenticated WITH CHECK (guardian_id = auth.uid());
CREATE POLICY "Consent: admin all" ON public.consent_records FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.marketplace_products (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creator_profiles(id) on delete cascade,
  category_id uuid references public.marketplace_categories(id),
  title text not null,
  slug text not null unique,
  description text,
  story text,
  price_kes integer not null default 0,
  product_type text not null default 'physical',
  stock integer not null default 1,
  cover_url text,
  status text not null default 'draft',
  rejection_reason text,
  submitted_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE ON public.marketplace_products TO anon, authenticated;
GRANT ALL ON public.marketplace_products TO service_role;
ALTER TABLE public.marketplace_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Products: public read approved" ON public.marketplace_products FOR SELECT TO anon, authenticated USING (status = 'approved');
CREATE POLICY "Products: guardian read own" ON public.marketplace_products FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()));
CREATE POLICY "Products: guardian insert own" ON public.marketplace_products FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()));
CREATE POLICY "Products: guardian update own" ON public.marketplace_products FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()));
CREATE POLICY "Products: admin all" ON public.marketplace_products FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.marketplace_orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  product_id uuid references public.marketplace_products(id),
  creator_id uuid references public.creator_profiles(id),
  product_title text not null,
  unit_price_kes integer not null,
  quantity integer not null default 1,
  total_kes integer not null,
  commission_rate numeric not null default 5,
  commission_kes integer not null,
  creator_share_kes integer not null,
  buyer_name text not null,
  buyer_contact text not null,
  delivery_preference text,
  delivery_details text,
  status text not null default 'new_request',
  payment_status text not null default 'unpaid',
  settlement_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE ON public.marketplace_orders TO anon, authenticated;
GRANT ALL ON public.marketplace_orders TO service_role;
ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Orders: public insert" ON public.marketplace_orders FOR INSERT TO anon, authenticated WITH CHECK (buyer_name IS NOT NULL AND length(trim(both from buyer_name)) > 1 AND buyer_contact IS NOT NULL AND length(trim(both from buyer_contact)) >= 5);
CREATE POLICY "Orders: guardian read own" ON public.marketplace_orders FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.creator_profiles c WHERE c.id = creator_id AND c.guardian_id = auth.uid()));
CREATE POLICY "Orders: admin all" ON public.marketplace_orders FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.marketplace_orders(id) on delete cascade,
  status text not null,
  note text,
  changed_by uuid,
  created_at timestamptz not null default now()
);
GRANT SELECT, INSERT ON public.order_status_history TO authenticated;
GRANT ALL ON public.order_status_history TO service_role;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "History: guardian read own" ON public.order_status_history FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.marketplace_orders o JOIN public.creator_profiles c ON c.id = o.creator_id WHERE o.id = order_id AND c.guardian_id = auth.uid()));
CREATE POLICY "History: admin all" ON public.order_status_history FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.marketplace_settings (
  key text primary key,
  value text not null
);
GRANT SELECT ON public.marketplace_settings TO anon, authenticated;
GRANT ALL ON public.marketplace_settings TO service_role;
ALTER TABLE public.marketplace_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Settings: public read" ON public.marketplace_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Settings: admin write" ON public.marketplace_settings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  detail text,
  created_at timestamptz not null default now()
);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Audit: admin read" ON public.audit_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Audit: admin insert" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER set_creator_profiles_updated_at BEFORE UPDATE ON public.creator_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER set_marketplace_products_updated_at BEFORE UPDATE ON public.marketplace_products FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER set_marketplace_orders_updated_at BEFORE UPDATE ON public.marketplace_orders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();