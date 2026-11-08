import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { adminTextilePrograms, saveTextileProgram, editableProgramSchema } from '@/lib/program-management.functions';
import type { z } from 'zod';

export const Route = createFileRoute('/_authenticated/admin/programs')({
  head: () => ({ meta: [{ title: 'Programme management | ChoraNami Admin' }, { name: 'description', content: 'Manage Textile & Bead Art programme information.' }, { property: 'og:title', content: 'Programme management | ChoraNami' }, { property: 'og:description', content: 'ChoraNami programme administration.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: ProgramAdmin,
});
function ProgramAdmin() {
  const list = useServerFn(adminTextilePrograms);
  const q = useQuery({ queryKey: ['admin-textile-programs'], queryFn: () => list() });
  return <main className="mx-auto max-w-5xl px-4 py-8"><Link to="/admin" className="text-brand-blue">Back to Admin</Link><h1 className="my-6 font-display text-3xl text-brand-brown">Programmes · Textile & Bead Art</h1>{q.isPending ? <p>Loading…</p> : q.error ? <p role="alert">{q.error.message}</p> : q.data?.map(r => <ProgramEditor key={`${r.id}-${r.updated_at}`} row={editableProgramSchema.parse(r)} />)}</main>;
}
function ProgramEditor({ row }: { row: z.infer<typeof editableProgramSchema> }) {
  const [form, setForm] = useState(row);
  const [features, setFeatures] = useState(row.features.join('\n'));
  const [pending, setPending] = useState(false);
  const save = useServerFn(saveTextileProgram);
  const cache = useQueryClient();
  async function submit(e: FormEvent) {
    e.preventDefault(); setPending(true);
    try { await save({ data: { ...form, features: features.split('\n').map(s => s.trim()).filter(Boolean) } }); await cache.invalidateQueries({ queryKey: ['programs'] }); await cache.invalidateQueries({ queryKey: ['admin-textile-programs'] }); toast.success('Programme saved'); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Could not save'); }
    finally { setPending(false); }
  }
  return <form onSubmit={submit} className="mb-8 border-b border-border pb-8"><h2 className="mb-4 font-display text-2xl text-brand-brown">{row.title}</h2><div className="grid gap-4 sm:grid-cols-2">{(['title', 'short', 'description', 'cta'] as const).map(key => <label key={key} className="text-sm capitalize text-brand-brown">{key}<textarea required value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} rows={key === 'description' ? 4 : 2} className="mt-1 block w-full rounded-md border border-border bg-background p-3" /></label>)}<label className="text-sm text-brand-brown">Activities (one per line)<textarea value={features} onChange={e => setFeatures(e.target.value)} rows={5} className="mt-1 block w-full rounded-md border border-border bg-background p-3" /></label></div><label className="my-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })} />Published</label><Button disabled={pending} type="submit">{pending ? 'Saving…' : 'Save programme'}</Button></form>;
}