import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { frError } from '../lib/errors.js'
import { useAuth } from '../lib/auth.jsx'
import { btnPrimary, Card, ErrorBox, Field, inputCls, Notice } from '../components/ui.jsx'

export default function Settings() {
  const { session, profile, refreshProfile } = useAuth()
  const [form, setForm] = useState({ company: '', sender_email: '', signature: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (profile) setForm({ company: profile.company, sender_email: profile.sender_email, signature: profile.signature })
  }, [profile])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const isPro = profile?.plan === 'pro'

  async function save(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    const { error: err } = await supabase.from('profiles').update(form).eq('id', session.user.id)
    setBusy(false)
    if (err) return setError(frError(err))
    setNotice('Paramètres enregistrés.')
    refreshProfile()
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Paramètres</h1>
      <ErrorBox message={error} />
      <Notice message={notice} />

      <div className="flex flex-wrap items-start gap-5">
        <Card className="min-w-0 flex-[1_1_420px]">
          <form onSubmit={save} className="flex flex-col gap-4">
            <h2 className="text-lg font-bold">Votre entreprise</h2>
            <Field label="Nom de l’entreprise">
              <input className={inputCls} value={form.company} onChange={set('company')} />
            </Field>
            <Field label="Email d’expéditeur (réponses de vos clients)">
              <input className={inputCls} type="email" value={form.sender_email} onChange={set('sender_email')} />
            </Field>
            <Field label="Signature">
              <textarea className={`${inputCls} resize-y`} rows={4} value={form.signature} onChange={set('signature')} />
            </Field>
            <div>
              <button className={btnPrimary} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
            </div>
          </form>
        </Card>

        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-4">
          <h2 className="text-lg font-bold">Abonnement</h2>
          <Card className={!isPro ? '' : 'opacity-80'}>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-xl font-extrabold">Gratuit</div>
              <div className="font-bold">0 €</div>
            </div>
            <p className="mt-2 text-mute">Jusqu’à 5 factures, relances automatiques en 4 étapes.</p>
            {!isPro && <span className="mt-2 inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand">Votre plan actuel</span>}
          </Card>
          <Card className="border-2 !border-brand">
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-xl font-extrabold text-brand">Pro</div>
              <div className="font-bold">19 € / mois</div>
            </div>
            <p className="mt-2 text-mute">Factures illimitées, tous les modèles modifiables, historique complet.</p>
            {isPro ? (
              <span className="mt-2 inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-bold text-brand">Votre plan actuel</span>
            ) : (
              <>
                <button className={`${btnPrimary} mt-3`} disabled>Passer au plan Pro (bientôt)</button>
                <p className="mt-2 text-[13px] text-mute">Le paiement par Stripe sera activé dans une prochaine version.</p>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
