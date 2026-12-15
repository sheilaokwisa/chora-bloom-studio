DROP POLICY IF EXISTS "Orders: public insert" ON public.marketplace_orders;
DROP POLICY IF EXISTS "Orders: authenticated non-learners public insert" ON public.marketplace_orders;
REVOKE INSERT ON TABLE public.marketplace_orders FROM anon, authenticated;

DROP POLICY IF EXISTS "Consent: guardian read own" ON public.consent_records;
DROP POLICY IF EXISTS "Consent: guardian insert own" ON public.consent_records;
DROP POLICY IF EXISTS "Consent: admin all" ON public.consent_records;
CREATE POLICY "Consent: owner and admin access"
ON public.consent_records
FOR ALL
TO authenticated
USING (
  public.learning_is_admin()
  OR (
    guardian_id = (SELECT auth.uid())
    AND NOT (SELECT public.learning_has_role('learner'))
    AND EXISTS (
      SELECT 1
      FROM public.creator_profiles c
      WHERE c.id = consent_records.creator_id
        AND c.guardian_id = (SELECT auth.uid())
    )
  )
)
WITH CHECK (
  public.learning_is_admin()
  OR (
    guardian_id = (SELECT auth.uid())
    AND NOT (SELECT public.learning_has_role('learner'))
    AND EXISTS (
      SELECT 1
      FROM public.creator_profiles c
      WHERE c.id = consent_records.creator_id
        AND c.guardian_id = (SELECT auth.uid())
    )
  )
);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT coalesce(_user_id = (SELECT auth.uid()), false)
     AND EXISTS (
       SELECT 1
       FROM public.user_roles
       WHERE user_id = _user_id
         AND role = _role
     );
$function$;