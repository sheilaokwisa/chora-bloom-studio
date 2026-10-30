// Database authorization tests for the marketplace security fixes.
// Each case runs inside a transaction that is always rolled back, so no data is kept.
import { test } from 'node:test';
import { strictEqual } from 'node:assert';
import { spawnSync } from 'node:child_process';

const hasDb = Boolean(process.env.PGHOST || process.env.SUPABASE_DB_URL);
const guardian = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';

function asUser(uid: string | null, sql: string) {
  const who = uid
    ? `SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"${uid}","role":"authenticated"}',true);`
    : `SET LOCAL ROLE anon;`;
  const r = spawnSync('psql', ['-v', 'ON_ERROR_STOP=1', '-Atq', '-c', `BEGIN; ${who} ${sql}; ROLLBACK;`], { encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: r.stderr ?? '' };
}

const creator = (status: string, gid = guardian) =>
  `INSERT INTO public.creator_profiles (id, guardian_id, display_name, slug, status) VALUES ('33333333-3333-4333-8333-333333333333','${gid}','Test child','test-child-auth','${status}')`;
const seedCreator = `RESET ROLE; INSERT INTO public.creator_profiles (id, guardian_id, display_name, slug, status) VALUES ('33333333-3333-4333-8333-333333333333','${guardian}','Test child','test-child-auth','approved'); SET LOCAL ROLE authenticated`;
const product = (status: string) =>
  `INSERT INTO public.marketplace_products (id, creator_id, title, slug, price, status) VALUES ('44444444-4444-4444-8444-444444444444','33333333-3333-4333-8333-333333333333','Test painting','test-painting-auth',1000,'${status}')`;
const seedProduct = (status: string) => `RESET ROLE; ${product(status)}; SET LOCAL ROLE authenticated`;

test('Signed-in users cannot make themselves admin', { skip: !hasDb }, () => {
  strictEqual(asUser(guardian, `INSERT INTO public.user_roles (user_id, role) VALUES ('${guardian}','admin')`).ok, false);
});

test('Visitors cannot read marketplace settings', { skip: !hasDb }, () => {
  const r = asUser(null, 'SELECT count(*) FROM public.marketplace_settings');
  strictEqual(r.ok && r.out !== '0', false);
});

test('Guardians can add a pending child profile', { skip: !hasDb }, () => {
  strictEqual(asUser(guardian, creator('pending')).ok, true);
});

test('Guardians cannot add an already-approved child profile', { skip: !hasDb }, () => {
  strictEqual(asUser(guardian, creator('approved')).ok, false);
});

test("Guardians cannot add a profile under another guardian", { skip: !hasDb }, () => {
  strictEqual(asUser(guardian, creator('pending', other)).ok, false);
});

test('Guardians cannot submit an already-approved creation', { skip: !hasDb }, () => {
  strictEqual(asUser(guardian, `${seedCreator}; ${product('approved')}`).ok, false);
});

test('Guardians can submit a pending creation', { skip: !hasDb }, () => {
  strictEqual(asUser(guardian, `${seedCreator}; ${product('pending')}`).ok, true);
});

test("Guardians cannot add creations to another guardian's child", { skip: !hasDb }, () => {
  strictEqual(asUser(other, `${seedCreator.replace(`SET LOCAL ROLE authenticated`, `SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"${other}","role":"authenticated"}',true)`)}; ${product('pending')}`).ok, false);
});

test('Guardians cannot approve their own creation', { skip: !hasDb }, () => {
  const r = asUser(guardian, `${seedCreator}; ${seedProduct('pending')}; UPDATE public.marketplace_products SET status='approved' WHERE id='44444444-4444-4444-8444-444444444444'`);
  strictEqual(r.ok, false);
});

test('Editing an approved creation sends it back for review', { skip: !hasDb }, () => {
  const r = asUser(guardian, `${seedCreator}; ${seedProduct('approved')}; UPDATE public.marketplace_products SET title='Edited' WHERE id='44444444-4444-4444-8444-444444444444'; RESET ROLE; SELECT status FROM public.marketplace_products WHERE id='44444444-4444-4444-8444-444444444444'`);
  strictEqual(r.out.split('\n').pop(), 'pending');
});
