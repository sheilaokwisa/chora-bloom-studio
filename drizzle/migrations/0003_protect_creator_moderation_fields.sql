CREATE OR REPLACE FUNCTION public.protect_creator_moderation_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF NEW.guardian_id IS DISTINCT FROM OLD.guardian_id OR NEW.moderation_note IS DISTINCT FROM OLD.moderation_note THEN
      RAISE EXCEPTION 'Only administrators can change moderation fields';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'Only administrators can approve or change moderation status';
    END IF;
    IF OLD.status IN ('suspended', 'closed', 'rejected') AND (NEW.display_name IS DISTINCT FROM OLD.display_name OR NEW.bio IS DISTINCT FROM OLD.bio OR NEW.interests IS DISTINCT FROM OLD.interests OR NEW.status IS DISTINCT FROM OLD.status) THEN
      RAISE EXCEPTION 'Administrator review required before editing this profile';
    END IF;
    IF NEW.display_name IS DISTINCT FROM OLD.display_name OR NEW.bio IS DISTINCT FROM OLD.bio OR NEW.interests IS DISTINCT FROM OLD.interests THEN
      NEW.status := 'pending';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_creator_moderation_fields BEFORE UPDATE ON public.creator_profiles FOR EACH ROW EXECUTE FUNCTION public.protect_creator_moderation_fields();