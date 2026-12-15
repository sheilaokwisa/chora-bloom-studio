// Live authorization tests for the marketplace security fixes.
// Creates two throwaway guardian accounts, checks what they can and cannot do
// through the real API (row security + triggers), then deletes everything.
import { test, before, after } from 'node:test';
import { strictEqual } from 'node:assert';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL ?? '';
const ANON = process.env.SUPABASE_PUBLISHABLE_KEY ?? '';
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const skip = !(URL && ANON && SERVICE);
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

let admin: SupabaseClient, anon: SupabaseClient, g1: SupabaseClient, g2: SupabaseClient;
const users: string[] = [];
const tag = Math.random().toString(36).slice(2, 8);
let ownCreatorId = '';
let protectedAdminId = '';

async function guardian(n: number) {
  const email = `authz-${tag}-${n}@example.com`, password = `Pw-${tag}-${n}-x9!`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  users.push(data.user.id);
  const c = createClient(URL, ANON, opts);
  const s = await c.auth.signInWithPassword({ email, password });
  if (s.error) throw s.error;
  return { c, id: data.user.id };
}

before(async () => {
  if (skip) return;
  admin = createClient(URL, SERVICE, opts);
  anon = createClient(URL, ANON, opts);
  const a = await guardian(1), b = await guardian(2);
  g1 = a.c; g2 = b.c;
  const { data, error } = await admin.from('creator_profiles').insert({ guardian_id: a.id, display_name: 'Authz child', slug: `authz-${tag}`, status: 'approved' }).select('id').single();
  if (error) throw error;
  ownCreatorId = data.id;
  const { data: adminRows, error: roleError } = await admin.from('user_roles').select('user_id').eq('role', 'admin').limit(1);
  if (roleError) throw roleError;
  protectedAdminId = adminRows?.[0]?.user_id ?? '';
});

after(async () => {
  if (skip) return;
  await admin.from('marketplace_orders').delete().like('order_ref', `AUTHZ-${tag}%`);
  await admin.from('marketplace_products').delete().like('slug', `authz-${tag}%`);
  await admin.from('creator_profiles').delete().in('guardian_id', users);
  for (const id of users) await admin.auth.admin.deleteUser(id);
});

const uid = async (c: SupabaseClient) => (await c.auth.getUser()).data.user!.id;
const product = (status: string, n: string) => ({ creator_id: ownCreatorId, title: 'Authz painting', slug: `authz-${tag}-${n}`, price_kes: 1000, status });

test('Signed-in users cannot make themselves admin', { skip }, async () => {
  const { error } = await g1.from('user_roles').insert({ user_id: await uid(g1), role: 'admin' });
  strictEqual(error !== null, true);
});

test('Visitors cannot read marketplace settings', { skip }, async () => {
  const { data } = await anon.from('marketplace_settings').select('*');
  strictEqual((data ?? []).length, 0);
});

test('Public clients cannot insert marketplace ledger rows with paid status', { skip }, async () => {
  const row = {
    order_ref: `AUTHZ-${tag}-paid`, product_title: 'Security test item', unit_price_kes: 1000,
    quantity: 1, total_kes: 1000, commission_rate: 5, commission_kes: 50,
    creator_share_kes: 950, buyer_name: 'Test buyer', buyer_contact: '0700000000', payment_status: 'paid',
  };
  const publicInsert = await anon.from('marketplace_orders').insert(row);
  const signedInInsert = await g1.from('marketplace_orders').insert({ ...row, order_ref: `AUTHZ-${tag}-signed` });
  strictEqual(publicInsert.error !== null, true);
  strictEqual(signedInInsert.error !== null, true);
});

test('Guardians cannot record consent for another guardian\'s creator', { skip }, async () => {
  const { error } = await g2.from('consent_records').insert({
    guardian_id: await uid(g2), creator_id: ownCreatorId, purpose: 'sale', granted: true,
  });
  strictEqual(error !== null, true);
});

test('Guardians cannot inspect another account\'s admin role', { skip }, async () => {
  if (!protectedAdminId) throw new Error('An existing admin account is required for this check.');
  const { data, error } = await g1.rpc('has_role', { _user_id: protectedAdminId, _role: 'admin' });
  strictEqual(error, null);
  strictEqual(data, false);
});

test('Guardians can add a pending child profile', { skip }, async () => {
  const { error } = await g1.from('creator_profiles').insert({ guardian_id: await uid(g1), display_name: 'P', slug: `authz-${tag}-p`, status: 'pending' });
  strictEqual(error, null);
});

test('Guardians cannot add an already-approved child profile', { skip }, async () => {
  const { error } = await g1.from('creator_profiles').insert({ guardian_id: await uid(g1), display_name: 'A', slug: `authz-${tag}-a`, status: 'approved' });
  strictEqual(error !== null, true);
});

test('Guardians cannot add a profile under another guardian', { skip }, async () => {
  const { error } = await g1.from('creator_profiles').insert({ guardian_id: await uid(g2), display_name: 'O', slug: `authz-${tag}-o`, status: 'pending' });
  strictEqual(error !== null, true);
});

test('Guardians can submit a pending creation', { skip }, async () => {
  strictEqual((await g1.from('marketplace_products').insert(product('pending', 'ok'))).error, null);
});

test('Guardians cannot submit an already-approved creation', { skip }, async () => {
  strictEqual((await g1.from('marketplace_products').insert(product('approved', 'ap'))).error !== null, true);
});

test("Guardians cannot add creations to another guardian's child", { skip }, async () => {
  strictEqual((await g2.from('marketplace_products').insert(product('pending', 'x'))).error !== null, true);
});

test('Guardians cannot approve their own creation', { skip }, async () => {
  const { data } = await admin.from('marketplace_products').insert(product('pending', 'up')).select('id').single();
  await g1.from('marketplace_products').update({ status: 'approved' }).eq('id', data!.id);
  const { data: row } = await admin.from('marketplace_products').select('status').eq('id', data!.id).single();
  strictEqual(row!.status, 'pending');
});

test('Editing an approved creation sends it back for review', { skip }, async () => {
  const { data } = await admin.from('marketplace_products').insert(product('approved', 'ed')).select('id').single();
  await g1.from('marketplace_products').update({ title: 'Edited' }).eq('id', data!.id);
  const { data: row } = await admin.from('marketplace_products').select('status').eq('id', data!.id).single();
  strictEqual(row!.status, 'pending');
});
