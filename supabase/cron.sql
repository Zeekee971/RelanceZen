-- Planification quotidienne des relances (à exécuter une fois, dans l'éditeur SQL Supabase).
-- Remplacez <PROJECT_REF> et <CRON_SECRET> avant d'exécuter. Ne commitez jamais le vrai secret.
-- 07:00 UTC = 08:00 ou 09:00 à Paris selon la saison.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'relancezen-quotidien',
  '0 7 * * *',
  $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', '<CRON_SECRET>'
    ),
    body := '{}'::jsonb
  );
  $$
);
