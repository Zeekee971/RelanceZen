# RelanceZen

Application web qui automatise les relances de factures impayées pour les freelances et petites entreprises françaises.

- Front : React, Vite, Tailwind CSS
- Base de données et connexion : Supabase
- Envoi des emails : Resend
- Hébergement du front : Netlify

## Fonctionnement

Chaque facture suit un scénario en 4 étapes, calculé à partir de l'échéance :

| Étape | Moment | Ton |
| --- | --- | --- |
| 0 | J-3 | rappel amical |
| 1 | J+1 | premier rappel poli |
| 2 | J+10 | relance ferme |
| 3 | J+25 | mise en demeure |

Une tâche planifiée appelle chaque matin la fonction `send-reminders`, qui envoie les relances du jour. Marquer une facture comme payée arrête toutes les relances. Une étape n'est envoyée que le jour prévu (avec un jour de rattrapage) : une facture ajoutée en retard ne déclenche pas d'un coup les anciennes étapes.

Les textes par défaut, y compris la mise en demeure, sont des modèles généraux et ne remplacent pas un conseil juridique.

## Installation

1. Créer un projet Supabase, puis appliquer `supabase/migrations/0001_init.sql` (éditeur SQL ou `supabase db push`).
2. Copier `.env.example` en `.env` et renseigner l'URL du projet et la clé publique.
3. Installer et lancer :

```bash
npm install
npm run dev
```

## Envoi des relances

1. Créer un compte Resend et vérifier un domaine d'envoi.
2. Déployer la fonction : `supabase functions deploy send-reminders --no-verify-jwt`
3. Définir les secrets :

```bash
supabase secrets set RESEND_API_KEY=... RESEND_FROM=relances@votre-domaine.fr CRON_SECRET=une-longue-valeur-aleatoire
```

4. Planifier l'exécution quotidienne avec `supabase/cron.sql` (remplacer `<PROJECT_REF>` et `<CRON_SECRET>`, sans commiter le vrai secret).

## Déploiement sur Netlify

Le fichier `netlify.toml` configure la compilation (`npm run build`, dossier `dist`) et la redirection nécessaire à l'application. Ajouter dans Netlify les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`.

## Prochaines étapes

- Paiement des abonnements avec Stripe (le plan Pro est prévu à 19 € par mois, le bouton est désactivé pour l'instant).
- Relances par SMS.
