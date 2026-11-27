import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { configured, supabase } from '../lib/supabase.js'
import { useAuth } from '../lib/auth.jsx'
import { btnPrimary, ErrorBox, Field, inputCls, Notice } from '../components/ui.jsx'

const checks = [
  'Scénario en 4 étapes : J-3, J+1, J+10, J+25',
  'Emails en français, modifiables',
  "Gratuit jusqu'à 5 factures",
]

export default function Login() {
  const { session, loading } = useAuth()
  const [mode, setMode] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && session) return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    if (mode === 'signup') {
      const { data, error: err } = await supabase.auth.signUp({ email, password })
      if (err) setError(err.message)
      else if (!data.session) setNotice('Compte créé. Vérifiez votre boîte mail pour confirmer votre adresse, puis connectez-vous.')
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) setError(err.message === 'Invalid login credentials' ? 'Email ou mot de passe incorrect.' : err.message)
    }
    setBusy(false)
  }

  return (
    <div className="flex min-h-screen flex-wrap">
      <section className="flex min-w-0 flex-[1_1_420px] flex-col justify-between gap-10 bg-brand p-8 text-white sm:p-16">
        <div className="flex items-center gap-2.5 text-[22px] font-extrabold">
          <svg width="32" height="32" viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" rx="8" fill="#fff" />
            <path d="M7 9.5h14M7 14h14M7 18.5h8" stroke="#12327A" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
          RelanceZen
        </div>
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-[44px]">
            Récupérez vos impayés sans y penser.
          </h1>
          <p className="mt-5 max-w-[440px] text-lg text-[#d6e0f8]">
            RelanceZen envoie à votre place les rappels, relances et mises en demeure de vos factures en retard.
          </p>
        </div>
        <ul className="flex flex-col gap-2.5 text-[#d6e0f8]">
          {checks.map((c) => (
            <li key={c} className="flex items-center gap-2.5">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M4 9.5l3.2 3L14 5.5" stroke="#8fe0ae" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {c}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex min-w-0 flex-[1_1_420px] items-center justify-center p-4 py-12 sm:p-8">
        <form onSubmit={submit} className="flex w-full max-w-[380px] flex-col gap-[18px] rounded-2xl border border-line bg-white p-8">
          <div>
            <h2 className="text-2xl font-extrabold">{mode === 'signin' ? 'Connexion' : 'Créer un compte'}</h2>
            <p className="mt-1 text-sm text-mute">
              {mode === 'signin' ? 'Content de vous revoir.' : 'Gratuit jusqu’à 5 factures, sans carte bancaire.'}
            </p>
          </div>
          {!configured && (
            <ErrorBox message="Supabase n’est pas configuré : renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY." />
          )}
          <Field label="Adresse email">
            <input className={inputCls} type="email" required autoComplete="email" placeholder="vous@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Mot de passe">
            <input className={inputCls} type="password" required minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} placeholder="8 caractères minimum" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <ErrorBox message={error} />
          <Notice message={notice} />
          <button className={btnPrimary} disabled={busy || !configured}>
            {busy ? 'Un instant…' : mode === 'signin' ? 'Se connecter' : 'Créer mon compte'}
          </button>
          <button
            type="button"
            className="cursor-pointer text-sm font-semibold text-brand"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin')
              setError('')
              setNotice('')
            }}
          >
            {mode === 'signin' ? 'Pas encore de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}
          </button>
        </form>
      </section>
    </div>
  )
}
