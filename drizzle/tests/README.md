# Learning Hub database checks

These checks run the Learning Hub migrations on a disposable Postgres database
with minimal stand-ins for Supabase's `auth`, `storage`, `has_role` and
`programs` objects, then exercise the access rules as real roles.

**Run only against a disposable database.** The RLS test inserts `auth.users`
rows and switches roles.

```bash
createdb lh_check
psql lh_check -v ON_ERROR_STOP=1 -f drizzle/tests/00-supabase-stubs.sql
for f in 0007_create_learning_hub_foundation 0010_ensure_learning_hub_storage_bucket \
         0011_add_learning_modules_and_lessons 0012_learning_hub_stage2_super_admin; do
  psql lh_check -v ON_ERROR_STOP=1 -f drizzle/migrations/$f.sql
done
psql lh_check -f drizzle/tests/learning_hub_stage2_rls.sql 2>&1 | grep -E "NOTICE:  (PASS|FAIL)"
```

Expected: 36 `PASS` lines and no `FAIL`. Migration 0008 is excluded: it is a Stage 1
verification migration that inserts fixtures and requires a real admin session.

Unit rules: `node --test src/lib/learning-hub-stage2.test.ts`

Each RLS file uses fixed fixture IDs, so run every test file on its own fresh
database (create it, apply the stubs and migrations, then run one test file).
The portal test (`learning_hub_portals_rls.sql`) expects 15 `PASS` lines.
