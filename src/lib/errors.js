// Traduit les erreurs techniques (Supabase, Postgres, réseau) en messages français lisibles.
const RULES = [
  [/Limite du plan gratuit/i, 'Limite du plan gratuit atteinte (5 factures). Passez au plan Pro pour en ajouter davantage.'],
  [/permission denied|violates row-level security/i, 'Accès refusé : vous n’avez pas le droit d’effectuer cette action.'],
  [/duplicate key|already exists/i, 'Cet élément existe déjà.'],
  [/null value in column|not-null constraint/i, 'Un champ obligatoire est vide.'],
  [/violates check constraint/i, 'Une valeur saisie n’est pas acceptée. Vérifiez les champs.'],
  [/invalid input syntax|invalid input value|out of range/i, 'Une valeur saisie n’est pas valide. Vérifiez les champs.'],
  [/Invalid login credentials/i, 'Email ou mot de passe incorrect.'],
  [/Email not confirmed/i, 'Adresse email non confirmée. Vérifiez votre boîte mail.'],
  [/User already registered/i, 'Un compte existe déjà avec cette adresse email.'],
  [/Password should be at least|weak password/i, 'Le mot de passe est trop court ou trop faible (8 caractères minimum).'],
  [/Unable to validate email|invalid format|email address .* is invalid/i, 'L’adresse email n’est pas valide.'],
  [/rate limit|too many requests|security purposes/i, 'Trop de tentatives. Patientez quelques minutes puis réessayez.'],
  [/signups? (are )?(not allowed|disabled)/i, 'Les inscriptions sont désactivées pour le moment.'],
  [/JWT expired|invalid JWT|session.*(missing|expired)/i, 'Votre session a expiré. Reconnectez-vous.'],
  [/failed to fetch|networkerror|fetch failed|load failed/i, 'Connexion impossible. Vérifiez votre connexion internet puis réessayez.'],
]

export function frError(err) {
  const raw = typeof err === 'string' ? err : err?.message || ''
  if (!raw) return ''
  for (const [pattern, message] of RULES) {
    if (pattern.test(raw)) return message
  }
  console.error('[RelanceZen]', raw)
  return 'Une erreur est survenue. Réessayez dans un instant.'
}
