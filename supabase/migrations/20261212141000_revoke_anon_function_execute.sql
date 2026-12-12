-- Medware Escala: revoke anonymous EXECUTE on SECURITY DEFINER functions.
-- Applied to production on 2026-12-12 with the owner's authorization and
-- recorded here afterwards for versioning. Advisors no longer report
-- functions executable without sign-in; administrator sign-in was tested
-- in production after the change.
--
-- escala_role() is called by the app only after sign-in, so authenticated
-- keeps EXECUTE. escala_log() is a trigger function for the history table
-- and never needs direct EXECUTE grants.
--
-- Rollback (only if a regression is proven):
--   grant execute on function public.escala_role() to anon;
--   grant execute on function public.escala_log() to public, anon, authenticated;
begin;
revoke execute on function public.escala_role() from anon;
revoke execute on function public.escala_log() from public, anon, authenticated;
commit;
