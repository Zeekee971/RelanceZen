-- Fonctions réservées aux déclencheurs : pas d'appel direct via l'API.
revoke execute on function public.enforce_free_plan_limit() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
