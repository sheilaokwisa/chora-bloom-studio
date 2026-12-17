-- Ensure the private Learning Hub storage bucket exists so the RLS policies
-- created in 0007 have a bucket to protect. Does nothing if the bucket already
-- exists, preserving any manual configuration.
INSERT INTO storage.buckets (id, name, public)
VALUES ('learning-hub', 'learning-hub', false)
ON CONFLICT (id) DO NOTHING;
