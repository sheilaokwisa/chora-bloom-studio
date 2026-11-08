import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const editableProgramSchema = z.object({
  slug: z.enum(['textile-bead-art', 'textile-beading', 'textile-embroidery', 'textile-beaded-embroidery']),
  title: z.string().trim().min(1).max(150), short: z.string().trim().min(1).max(500),
  description: z.string().trim().min(1).max(5000), features: z.array(z.string().trim().min(1).max(300)).max(30),
  cta: z.string().trim().min(1).max(100), published: z.boolean(),
});

export const adminTextilePrograms = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: allowed, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (roleError || !allowed) throw new Error('Admin access required');
  const { data, error } = await context.supabase.from('programs').select('*').in('slug', editableProgramSchema.shape.slug.options).order('sort_order');
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const saveTextileProgram = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => editableProgramSchema.parse(input)).handler(async ({ context, data }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    if (roleError || !allowed) throw new Error('Admin access required');
    const { slug, ...values } = data;
    const { data: saved, error } = await context.supabase.from('programs').update(values).eq('slug', slug).select('slug').single();
    if (error || !saved) throw new Error('Programme could not be saved');
    return { ok: true };
  });