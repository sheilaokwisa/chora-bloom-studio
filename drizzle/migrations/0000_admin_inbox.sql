ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS inbox_status text NOT NULL DEFAULT 'new';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS read_at timestamptz;
ALTER TABLE public.contact_messages ADD COLUMN IF NOT EXISTS read_at timestamptz;
ALTER TABLE public.newsletter_subscribers ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new';
ALTER TABLE public.newsletter_subscribers ADD COLUMN IF NOT EXISTS read_at timestamptz;

CREATE OR REPLACE VIEW public.admin_inbox WITH (security_invoker = true) AS
SELECT 'booking'::text AS type, b.id AS source_id, b.parent_name AS sender_name, b.email AS sender_email, b.phone AS sender_phone,
       COALESCE(b.program_slug, 'Booking') AS summary, b.created_at, b.inbox_status AS status
FROM public.bookings b
UNION ALL
SELECT 'contact', c.id, c.name, c.email, c.phone, COALESCE(NULLIF(c.subject,''), left(c.message, 80)), c.created_at, c.status
FROM public.contact_messages c
UNION ALL
SELECT 'newsletter', n.id, NULL, n.email, NULL, 'Newsletter sign-up', n.subscribed_at, n.status
FROM public.newsletter_subscribers n;

REVOKE ALL ON public.admin_inbox FROM anon, public;
GRANT SELECT ON public.admin_inbox TO authenticated;
GRANT ALL ON public.admin_inbox TO service_role;