-- Droits d'accès aux tables (la sécurité par ligne reste appliquée en plus).
-- On repart de zéro pour les rôles de l'API, puis on accorde le strict nécessaire.
revoke all on public.profiles, public.invoices, public.templates, public.reminders from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (company, sender_email, signature) on public.profiles to authenticated;

grant select, insert, update, delete on public.invoices to authenticated;

grant select, update on public.templates to authenticated;

grant select on public.reminders to authenticated;

-- La fonction d'envoi des relances utilise la clé service_role.
grant select, insert, update, delete on public.profiles, public.invoices, public.templates, public.reminders to service_role;
