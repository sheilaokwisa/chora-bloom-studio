CREATE TABLE public.shop_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, slug text NOT NULL UNIQUE, description text, image_url text,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','coming_soon')),
  is_active boolean NOT NULL DEFAULT true, display_order int NOT NULL DEFAULT 0,
  coming_soon_message text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.shop_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.shop_categories(id) ON DELETE RESTRICT,
  name text NOT NULL, slug text NOT NULL UNIQUE, description text,
  price numeric(10,2) CHECK (price IS NULL OR price >= 0), image_url text,
  stock_quantity int NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  availability_status text NOT NULL DEFAULT 'available' CHECK (availability_status IN ('available','out_of_stock','coming_soon')),
  is_active boolean NOT NULL DEFAULT true, is_featured boolean NOT NULL DEFAULT false, is_original boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX shop_products_category_idx ON public.shop_products(category_id);
CREATE TABLE public.shop_product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.shop_products(id) ON DELETE CASCADE,
  variant_name text NOT NULL, variant_value text NOT NULL,
  price_adjustment numeric(10,2) NOT NULL DEFAULT 0,
  stock_quantity int NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX shop_variants_product_idx ON public.shop_product_variants(product_id);
CREATE TABLE public.shop_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE, customer_name text NOT NULL, customer_phone text NOT NULL, customer_email text,
  notes text, total_amount numeric(12,2) NOT NULL CHECK (total_amount >= 0),
  payment_method text NOT NULL DEFAULT 'whatsapp', payment_reference text,
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','awaiting_payment','paid','refunded')),
  order_status text NOT NULL DEFAULT 'new' CHECK (order_status IN ('new','awaiting_payment','paid','processing','ready_for_collection','dispatched','completed','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX shop_orders_created_idx ON public.shop_orders(created_at DESC);
CREATE TABLE public.shop_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.shop_orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.shop_products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.shop_product_variants(id) ON DELETE SET NULL,
  product_name text NOT NULL, variant_label text,
  quantity int NOT NULL CHECK (quantity > 0), unit_price numeric(10,2) NOT NULL, subtotal numeric(12,2) NOT NULL);
CREATE INDEX shop_order_items_order_idx ON public.shop_order_items(order_id);

GRANT SELECT ON public.shop_categories, public.shop_products, public.shop_product_variants TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shop_categories, public.shop_products, public.shop_product_variants TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.shop_orders, public.shop_order_items TO authenticated;
GRANT ALL ON public.shop_categories, public.shop_products, public.shop_product_variants, public.shop_orders, public.shop_order_items TO service_role;

ALTER TABLE public.shop_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shop categories public read" ON public.shop_categories FOR SELECT TO anon, authenticated USING (is_active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Shop categories admin write" ON public.shop_categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Shop products public read" ON public.shop_products FOR SELECT TO anon, authenticated USING (is_active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Shop products admin write" ON public.shop_products FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Shop variants public read" ON public.shop_product_variants FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Shop variants admin write" ON public.shop_product_variants FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Shop orders admin" ON public.shop_orders FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Shop order items admin" ON public.shop_order_items FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.shop_touch() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER shop_categories_touch BEFORE UPDATE ON public.shop_categories FOR EACH ROW EXECUTE FUNCTION public.shop_touch();
CREATE TRIGGER shop_products_touch BEFORE UPDATE ON public.shop_products FOR EACH ROW EXECUTE FUNCTION public.shop_touch();
CREATE TRIGGER shop_orders_touch BEFORE UPDATE ON public.shop_orders FOR EACH ROW EXECUTE FUNCTION public.shop_touch();

INSERT INTO public.shop_categories (name, slug, description, status, display_order, coming_soon_message) VALUES
 ('Art & Pottery Supplies','art-pottery','Paints, brushes, drawing books and everyday studio supplies.','available',1,NULL),
 ('Crochet Corner','crochet-corner','Yarn, hooks and everything for your next crochet project.','available',2,NULL),
 ('Fashion Essentials','fashion-essentials',NULL,'coming_soon',3,'Fashion essentials are on their way. Get ready to bring your designs to life!'),
 ('AI for Teens','ai-for-teens',NULL,'coming_soon',4,'Creative learning resources and digital design tools are coming soon!');
INSERT INTO public.shop_products (category_id, name, slug, description, is_original, is_featured)
SELECT c.id, v.name, v.slug, v.descr, v.orig, v.orig FROM (VALUES
 ('art-pottery','Mont Marte Paints','mont-marte-paints','Bright, smooth acrylic paints for canvas, paper and craft projects.',false),
 ('art-pottery','ChoraNami Drawing Books','choranami-drawing-books','Our own drawing books for sketching and practising at home.',true),
 ('art-pottery','Paintbrushes','paintbrushes','Brushes in a range of sizes for detail work and bold strokes.',false),
 ('art-pottery','Glue Sticks','glue-sticks','Clean, easy glue sticks for collage and paper crafts.',false),
 ('crochet-corner','Crochet Threads and Yarn','crochet-threads-yarn','Soft yarns and threads in a choice of colours.',false),
 ('crochet-corner','Crochet Hooks','crochet-hooks','Comfortable hooks in different sizes.',false),
 ('crochet-corner','Stitch Markers','stitch-markers','Keep track of rounds and pattern repeats.',false),
 ('crochet-corner','Yarn Needles','yarn-needles','Blunt needles for weaving in ends and joining pieces.',false),
 ('crochet-corner','Crochet Accessories','crochet-accessories','Handy extras for your crochet bag.',false),
 ('crochet-corner','ChoraNami Crochet Planner Book','choranami-crochet-planner','An original ChoraNami planner to plan projects, track stitches and record your makes.',true)
) AS v(cat,name,slug,descr,orig) JOIN public.shop_categories c ON c.slug = v.cat;