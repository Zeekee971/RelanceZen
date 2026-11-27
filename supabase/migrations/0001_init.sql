-- RelanceZen : schéma initial

-- ---------------------------------------------------------------- profils
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  company text not null default '',
  sender_email text not null default '',
  signature text not null default '',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- factures
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  client_name text not null,
  client_email text not null,
  client_phone text,
  number text not null,
  amount numeric(12, 2) not null check (amount > 0),
  issued_on date not null default current_date,
  due_on date not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index invoices_user_due_idx on public.invoices (user_id, due_on);
create index invoices_unpaid_idx on public.invoices (due_on) where paid_at is null;

-- ---------------------------------------------------------------- modèles
-- step : 0 = J-3, 1 = J+1, 2 = J+10, 3 = J+25
create table public.templates (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  step smallint not null check (step between 0 and 3),
  subject text not null,
  body text not null,
  primary key (user_id, step)
);

-- ---------------------------------------------------------------- relances
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  step smallint not null check (step between 0 and 3),
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'pending' check (status in ('pending', 'sent')),
  sent_at timestamptz not null default now(),
  unique (invoice_id, step)
);
create index reminders_user_idx on public.reminders (user_id, sent_at desc);

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.invoices enable row level security;
alter table public.templates enable row level security;
alter table public.reminders enable row level security;

create policy "profil : lecture" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profil : mise à jour" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "factures : tout" on public.invoices
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "modèles : tout" on public.templates
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Les relances sont écrites uniquement par la fonction d'envoi (clé service_role).
create policy "relances : lecture" on public.reminders
  for select to authenticated using (user_id = (select auth.uid()));

-- L'utilisateur ne peut jamais modifier son plan : seules ces colonnes sont éditables.
revoke update on public.profiles from authenticated;
grant update (company, sender_email, signature) on public.profiles to authenticated;

-- ---------------------------------------------------------------- limite du plan gratuit
create or replace function public.enforce_free_plan_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  user_plan text;
  invoice_count integer;
begin
  select plan into user_plan from public.profiles where id = new.user_id;
  if coalesce(user_plan, 'free') = 'free' then
    select count(*) into invoice_count from public.invoices where user_id = new.user_id;
    if invoice_count >= 5 then
      raise exception 'Limite du plan gratuit atteinte (5 factures)';
    end if;
  end if;
  return new;
end;
$$;

create trigger invoices_free_limit
  before insert on public.invoices
  for each row execute function public.enforce_free_plan_limit();

-- ---------------------------------------------------------------- création de compte
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, sender_email) values (new.id, coalesce(new.email, ''));

  insert into public.templates (user_id, step, subject, body) values
  (new.id, 0,
   'Rappel : facture {numero_facture} bientôt à échéance',
   E'Bonjour {client},\n\nPetit rappel amical : la facture {numero_facture} de {montant} arrive à échéance le {echeance}.\n\nMerci d''avance,\n{signature}'),
  (new.id, 1,
   'Facture {numero_facture} : échéance dépassée',
   E'Bonjour {client},\n\nSauf erreur de notre part, la facture {numero_facture} de {montant}, due le {echeance}, n''a pas encore été réglée. Pourriez-vous vérifier de votre côté ?\n\nCordialement,\n{signature}'),
  (new.id, 2,
   'Relance : facture {numero_facture} impayée',
   E'Bonjour {client},\n\nMalgré notre précédent message, la facture {numero_facture} de {montant} (échéance {echeance}) reste impayée. Merci de procéder au règlement sous 5 jours.\n\nCordialement,\n{signature}'),
  (new.id, 3,
   'MISE EN DEMEURE : facture {numero_facture}',
   E'Madame, Monsieur {client},\n\nLa facture {numero_facture} d''un montant de {montant}, échue le {echeance}, demeure impayée. Nous vous mettons en demeure de la régler sous 8 jours. À défaut, des pénalités de retard au taux légal ainsi que l''indemnité forfaitaire de 40 € pour frais de recouvrement seront exigibles, sans préjudice de toute action en recouvrement.\n\nVeuillez agréer nos salutations distinguées.\n{signature}');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
